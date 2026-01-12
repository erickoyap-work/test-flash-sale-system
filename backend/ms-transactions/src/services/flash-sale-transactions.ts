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
            this._messageQueueRepository.publish(
                this._config.KAFKA_TOPIC_CREATE_TRANSACTIONS,
                newTransaction
            );

            // Get item for expiry calculation
            const item: FlashSaleItem = await this._getFlashSaleItem(itemId);
            const expiryInSeconds = await this._getFlashSaleItemTimeLeft(item);

            // Cache purchase request on Redis
            this._setTransactionCacheStatus({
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
        let transactionStarted = false;

        try {
            transactionData = JSON.parse(payload.message.value.toString('utf-8'));
            const { transactionId, userId, itemId, qty } = transactionData;

            // 1. IDEMPOTENCY CHECK
            // const existingTransaction = await this._dataRepository.findOne({ transactionId });
            // if (existingTransaction) {
            //     console.log('Transaction already processed:', transactionId);
            //     return true;
            // }

            // 2. ATOMIC STOCK DEDUCTION (do this FIRST before DB transaction)
            const remainingStock = await this._deductStockAtomic(itemId, qty);

            if (remainingStock === null) {
                console.log('Insufficient stock for transaction:', transactionId);
                await this._setTransactionFailedStatus(transactionData, 'Insufficient stock');
                return false;
            }

            stockDeducted = true;

            // 3. Check if user already bought (AFTER stock deduction)
            const purchaseStatus = await this._checkUserPurchaseStatus(itemId, userId);
            if (purchaseStatus === PurchaseStatus.SUCCESS) {
                console.log('User has already purchased this item:', userId, itemId);
                await this._restoreStockAtomic(itemId, qty);
                await this._setTransactionFailedStatus(transactionData, 'User already purchased');
                return false;
            }

            // 4. GET ITEM DATA
            const item = await this._getFlashSaleItem(itemId);
            const expiryInSeconds = await this._getFlashSaleItemTimeLeft(item);

            // 5. START DATABASE TRANSACTION
            // await this._dataRepository.startTransaction();
            // transactionStarted = true;
            
            // 6. SAVE TRANSACTION (unique index will prevent duplicates)
            try {
                await this._dataRepository.create({
                    ...transactionData,
                    status: PurchaseStatus.SUCCESS,
                    processedAt: new Date().toISOString(),
                    remainingStock
                });
            } catch (dbError: any) {
                // Check for duplicate key error (MongoDB error code 11000)
                if (dbError.code === 11000 || dbError.message?.includes('duplicate key')) {
                    console.log('Duplicate purchase prevented by unique index:', userId, itemId);
                    await this._restoreStockAtomic(itemId, qty);
                    if (transactionStarted) {
                        await this._dataRepository.abortTransaction();
                        transactionStarted = false;
                    }
                    await this._setTransactionFailedStatus(transactionData, 'User already purchased');
                    return false;
                }
                throw dbError;
            }

            // 7. UPDATE CACHE STATUS (fire & forget)
            this._setTransactionCacheStatus({
                itemId, 
                userId,
                status: PurchaseStatus.SUCCESS,
                transactionId,
                expiryInSeconds
            });

            // 8. COMMIT DATABASE TRANSACTION
            // await this._dataRepository.commitTransaction();
            // transactionStarted = false;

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

            // ROLLBACK: Abort database transaction (only if started and not already committed/aborted)
            // if (transactionStarted) {
            //     try {
            //         await this._dataRepository.abortTransaction();
            //     } catch (abortError: any) {
            //         // Ignore "already aborted" or "already committed" errors
            //         if (!abortError.message?.includes('after calling') && 
            //             !abortError.message?.includes('twice')) {
            //             console.error('Error aborting transaction:', abortError);
            //         }
            //     }
            // }

            // ROLLBACK: Update cache to failed status
            if (transactionData) {
                try {
                    await this._setTransactionFailedStatus(transactionData, error.message);
                } catch (statusError) {
                    console.error('Error setting failed status:', statusError);
                }
            }

            throw error;
        }
    }

    async getTransactionStatus(itemId: string, userId: string): Promise<PurchaseStatus | null> {
        const cacheKey = `${this._getFlashSaleItemCacheKey(itemId)}:${PURCHASE_STATUS_USER_CACHE_KEY}${userId}`;
        const cacheValue = await this._cacheRepository.get(cacheKey);
        if (cacheValue) {
            const parsed = JSON.parse(cacheValue);
            return parsed.status || PurchaseStatus.NONE;
        }
        else {
            const dbResult = await this._checkUserPurchaseStatus(itemId, userId);
            return dbResult;
        }
    }

    /**
     * ATOMIC stock deduction using Lua script with separate stock counter
     * Returns remaining stock if successful, null if insufficient
     */
    async _deductStockAtomic(itemId: string, qty: number, retryCount: number = 0): Promise<number | null> {
        const MAX_RETRIES = 5;
        const itemKey = this._getFlashSaleItemCacheKey(itemId);
        const stockKey = `${itemId}:stock`;  // Separate counter for stock

        const luaScript = `
            local itemKey = KEYS[1]
            local stockKey = KEYS[2]
            local deductQty = tonumber(ARGV[1])

            -- Check if item exists
            local item = redis.call('GET', itemKey)
            if not item then
                return nil
            end

            -- Check if stock counter exists
            local currentStock = redis.call('GET', stockKey)
            if not currentStock then
                return nil
            end
            
            -- ATOMICALLY decrement first
            local remainingStock = redis.call('DECRBY', stockKey, deductQty)
            
            -- Check if we went negative (insufficient stock)
            if remainingStock < 0 then
                -- Rollback: restore the stock
                redis.call('INCRBY', stockKey, deductQty)
                return nil
            end
            
            -- Update item metadata (non-critical, for reference only)
            local itemData = cjson.decode(item)
            itemData.quantity = remainingStock
            local updatedItem = cjson.encode(itemData)
            redis.call('SET', itemKey, updatedItem)

            return remainingStock
        `;

        try {
            const result = await this._cacheRepository.eval(luaScript, 2, itemKey, stockKey, qty);

            if (result === null) {
                console.log('Insufficient stock - itemId:', itemId, 'requested:', qty);
                return null;
            }
            
            console.log(`Stock deducted: ${itemId}, remaining: ${result}`);
            
            return result;
        } catch (error) {
            console.error('Redis error in _deductStockAtomic:', error);
            
            // Retry on network errors
            if (retryCount < MAX_RETRIES && error.message?.includes('ECONNREFUSED')) {
                const backoffMs = Math.pow(2, retryCount) * 10;
                await new Promise(resolve => setTimeout(resolve, backoffMs));
                return this._deductStockAtomic(itemId, qty, retryCount + 1);
            }
            
            return null;
        }
    }

    async _restoreStockAtomic(itemId: string, qty: number): Promise<void> {
        const itemKey = this._getFlashSaleItemCacheKey(itemId);
        const stockKey = `${itemId}:stock`;  // Separate counter for stock

        const luaScript = `
            local itemKey = KEYS[1]
            local stockKey = KEYS[2]
            local restoreQty = tonumber(ARGV[1])
            
            -- Check if item exists
            local item = redis.call('GET', itemKey)
            if not item then
                return nil
            end
            
            -- Atomically increment stock counter
            local remainingStock = redis.call('INCRBY', stockKey, restoreQty)
            
            -- Update item metadata (non-critical, for reference only)
            local itemData = cjson.decode(item)
            itemData.quantity = remainingStock
            local updatedItem = cjson.encode(itemData)
            redis.call('SET', itemKey, updatedItem)
            
            return remainingStock
        `;

        try {
            const result = await this._cacheRepository.eval(luaScript, 2, itemKey, stockKey, qty);
            if (result !== null) {
                console.log(`Stock restored: ${itemId}, new stock: ${result}`);
            }
        } catch (error) {
            console.error('CRITICAL: Failed to restore stock:', error);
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