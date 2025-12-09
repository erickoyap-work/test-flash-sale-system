import { FlashSaleItemStatus } from "../const/flash-sale-item";
import { FLASH_SALE_ITEM_CACHE_KEY, PURCHASE_STATUS_USER_CACHE_KEY } from "../const/flash-sale-transactions";
import { PurchaseStatus } from "../const/transactions";
import { CacheRepository, DataRepository, MessageQueueRepository } from "../repositories";
import { FlashSaleItem } from "../schema/flash-sale-item";
import { Transaction, UserTransactionCache } from "../schema/transactions";
import { InsufficientStockError, InvalidQuantityError, ItemNotActiveError, ItemNotFoundError } from "../utils/app-error";

export class FlashSaleTransactionService {
    private _dataRepository: DataRepository;
    private _messageQueueRepository: MessageQueueRepository;
    private _cacheRepository: CacheRepository;
    private _config;

    constructor({ config, repositories }) {
        this._dataRepository = repositories.dataRepository;
        this._messageQueueRepository = repositories.messageQueueRepository;
        this._cacheRepository = repositories.cacheRepository;
        this._config = config;
    }

    async createTransaction(req, userId) {
        try {
            const { itemId, qty } = req.body;

            if (qty > this._config.MAX_ITEM_PER_TRANSACTIONS) {
                throw new InvalidQuantityError(`Quantity exceeds limit of ${this._config.MAX_ITEM_PER_TRANSACTIONS} per transaction`);
            }

            // Check item is active (with await!)
            await this._checkItemActiveStatus(itemId);

            // Generate a unique transaction ID (UUID would be better for production)
            const transactionId = `txn_${Date.now()}_${userId}_${Math.random().toString(36).substring(2, 15)}`;
            const requestDateTime = new Date().toISOString();

            const newTransaction: Transaction = {
                transactionId,
                itemId,
                qty,
                userId,
                requestDateTime,
                status: PurchaseStatus.PENDING
            };

            // Send to Kafka
            await this._messageQueueRepository.publish(
                this._config.KAFKA_TOPIC_CREATE_TRANSACTIONS,
                newTransaction
            );

            // Get item for expiry calculation
            const item: FlashSaleItem = await this._getFlashSaleItem(itemId);
            const expiryInSeconds = await this._getFlashSaleItemTimeLeft(item);

            // Cache purchase request on Redis
            await this._setTransactionCacheStatus({
                itemId,
                userId,
                status: PurchaseStatus.PENDING,
                transactionId,
                expiryInSeconds
            });

            return { transactionId, status: PurchaseStatus.PENDING };
        }
        catch (error) {
            console.error('Error creating transaction:', error);
            throw error;
        }
    }

    async processTransactionMessage(payload) {
        let stockDeducted = false;
        let transactionData: Transaction | null = null;

        try {
            transactionData = JSON.parse(payload.message.value.toString('utf-8'));
            const { transactionId, userId, itemId, qty } = transactionData;

            // 1. IDEMPOTENCY CHECK
            const existingTransaction = await this._dataRepository.findOne({ transactionId });
            if (existingTransaction) {
                console.log('Transaction already processed:', transactionId);
                return true; // Successfully handled (idempotent)
            }

            // Check if user already bought this item (limit 1 per user)
            const purchaseStatus = await this._checkUserPurchaseStatus(itemId, userId);
            if (purchaseStatus === PurchaseStatus.SUCCESS) {
                console.log('User has already purchased this item:', userId, itemId);
                await this._setTransactionSuccessStatus(transactionData);
                return false; // Failed, don't retry
            }

            // 2. ATOMIC STOCK DEDUCTION (check + deduct in ONE operation)
            const remainingStock = await this._deductStockAtomic(itemId, qty);

            if (remainingStock === null) {
                console.log('Insufficient stock for transaction:', transactionId);
                await this._setTransactionFailedStatus(transactionData, 'Insufficient stock');
                return false; // Failed, don't retry
            }

            stockDeducted = true; // Mark for potential rollback

            // 3. GET ITEM DATA
            const item = await this._getFlashSaleItem(itemId);
            const expiryInSeconds = await this._getFlashSaleItemTimeLeft(item);

            // 4. START DATABASE TRANSACTION
            await this._dataRepository.startTransaction();
            
            // 5. SAVE TRANSACTION
            await this._dataRepository.create({
                ...transactionData,
                status: PurchaseStatus.SUCCESS,
                processedAt: new Date().toISOString(),
                remainingStock
            });

            // 6. UPDATE CACHE STATUS
            await this._setTransactionCacheStatus({
                itemId, 
                userId,
                status: PurchaseStatus.SUCCESS,
                transactionId,
                expiryInSeconds
            });

            // 7. COMMIT DATABASE TRANSACTION
            await this._dataRepository.commitTransaction();

            console.log('Transaction processed successfully:', transactionId, 'Remaining stock:', remainingStock);
            return true;
        }
        catch (error) {
            console.error('Error processing transaction:', error);

            // ROLLBACK: Restore stock if it was deducted
            if (stockDeducted && transactionData) {
                console.log('Rolling back stock for:', transactionData.transactionId);
                await this._restoreStockAtomic(transactionData.itemId, transactionData.qty);
            }

            // ROLLBACK: Abort database transaction
            try {
                await this._dataRepository.abortTransaction();
            } catch (abortError) {
                console.error('Error aborting transaction:', abortError);
            }

            // ROLLBACK: Update cache to failed status
            if (transactionData) {
                try {
                    await this._setTransactionFailedStatus(transactionData, error.message);
                } catch (statusError) {
                    console.error('Error setting failed status:', statusError);
                }
            }

            throw error; // Re-throw for DLQ handling
        }
    }

    async getTransactionStatus(itemId: string, userId: string): Promise<PurchaseStatus | null> {
        return await this._checkUserPurchaseStatus(itemId, userId);
    }

    /**
     * ATOMIC stock deduction using Lua script
     * Returns remaining stock if successful, null if insufficient
     */
    async _deductStockAtomic(itemId: string, qty: number): Promise<number | null> {
        const cacheKey = await this._getFlashSaleItemCacheKey(itemId);

        const luaScript = `
            local item = redis.call('GET', KEYS[1])
            if not item then
                return nil
            end
            
            local itemData = cjson.decode(item)
            local currentStock = tonumber(itemData.quantity)
            local deductQty = tonumber(ARGV[1])
            
            if currentStock < deductQty then
                return nil
            end
            
            itemData.quantity = currentStock - deductQty
            redis.call('SET', KEYS[1], cjson.encode(itemData))
            
            return itemData.quantity
        `;

        const result = await this._cacheRepository.eval(luaScript, 1, cacheKey, qty);
        
        if (result === null) {
            throw new InsufficientStockError();
        }
        
        return result;
    }

    /**
     * Restore stock atomically (for rollback)
     */
    async _restoreStockAtomic(itemId: string, qty: number): Promise<void> {
        const cacheKey = this._getFlashSaleItemCacheKey(itemId);

        const luaScript = `
            local item = redis.call('GET', KEYS[1])
            if not item then
                return nil
            end
            
            local itemData = cjson.decode(item)
            itemData.quantity = tonumber(itemData.quantity) + tonumber(ARGV[1])
            redis.call('SET', KEYS[1], cjson.encode(itemData))
            
            return itemData.quantity
        `;

        try {
            await this._cacheRepository.eval(luaScript, 1, cacheKey, qty);
            console.log(`Stock restored for ${itemId}: +${qty}`);
        } catch (error) {
            console.error('CRITICAL: Failed to restore stock:', error);
            // TODO: Alert monitoring system - manual intervention needed
        }
    }

    async _checkUserPurchaseStatus(itemId: string, userId: string): Promise<PurchaseStatus | null> {
        const existingTransaction = await this._dataRepository.findOne({ 
            itemId, 
            userId,
            status: PurchaseStatus.SUCCESS
        });

        if (existingTransaction) {
            return PurchaseStatus.SUCCESS;
        }

        return PurchaseStatus.NONE;
    }

    async _getFlashSaleItem(itemId: string): Promise<FlashSaleItem> {
        const cacheKey = this._getFlashSaleItemCacheKey(itemId);
        const itemData = await this._cacheRepository.get(cacheKey);
        
        if (!itemData) {
            throw new ItemNotFoundError(itemId);
        }

        return JSON.parse(itemData);
    }

    async _getFlashSaleItemTimeLeft(item: FlashSaleItem): Promise<number> {
        const timeLeft = new Date(item.timeEnd).getTime() - new Date().getTime();
        return timeLeft > 0 ? Math.floor(timeLeft / 1000) : 0;
    }

    async _checkItemActiveStatus(itemId: string): Promise<boolean> {
        const item = await this._getFlashSaleItem(itemId); 
        const timeLeft = await this._getFlashSaleItemTimeLeft(item);
        
        if (item && item.status === FlashSaleItemStatus.ACTIVE && timeLeft > 0) {
            return true;
        }

        throw new ItemNotActiveError();
    }

    async _setTransactionFailedStatus(transactionData: Transaction, reason: string): Promise<void> {
        try {
            const item = await this._getFlashSaleItem(transactionData.itemId);
            const expiryInSeconds = await this._getFlashSaleItemTimeLeft(item);

            // Update cache with failed status
            await this._setTransactionCacheStatus({
                itemId: transactionData.itemId,
                userId: transactionData.userId,
                status: PurchaseStatus.FAILED,
                transactionId: transactionData.transactionId,
                expiryInSeconds,
                reason
            });

            // Save failed transaction to DB for audit trail
            await this._dataRepository.create({
                ...transactionData,
                status: PurchaseStatus.FAILED,
                failedReason: reason,
                processedAt: new Date().toISOString()
            });
        } catch (error) {
            console.error('Error setting transaction failed status:', error);
            // Don't throw - this is a best-effort cleanup
        }
    }

    async _setTransactionSuccessStatus(transactionData: Transaction): Promise<void> {
        try {
            const item = await this._getFlashSaleItem(transactionData.itemId);
            const expiryInSeconds = await this._getFlashSaleItemTimeLeft(item);

            // Update cache with success status
            await this._setTransactionCacheStatus({
                itemId: transactionData.itemId,
                userId: transactionData.userId,
                status: PurchaseStatus.SUCCESS,
                transactionId: transactionData.transactionId,
                expiryInSeconds
            });
        } catch (error) {
            console.error('Error setting transaction success status:', error);
        }
    }

    async _setTransactionCacheStatus({
        itemId,
        userId,
        status,
        transactionId,
        expiryInSeconds,
        reason
    }: UserTransactionCache & { reason?: string }): Promise<string | {}> {
        const cacheKey = `${this._getFlashSaleItemCacheKey(itemId)}:${PURCHASE_STATUS_USER_CACHE_KEY}${userId}`;
        const cacheValue = JSON.stringify({
            status,
            transactionId,
            ...(reason && { reason })
        });

        return await this._cacheRepository.set(cacheKey, cacheValue, expiryInSeconds);
    }

    _getFlashSaleItemCacheKey(itemId: string): string {
        return `${FLASH_SALE_ITEM_CACHE_KEY}${itemId}`;
    }
}