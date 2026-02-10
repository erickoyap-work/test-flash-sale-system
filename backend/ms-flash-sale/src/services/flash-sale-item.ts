import { CacheRepository } from "../repositories";
import { 
    FlashSaleItem, 
    FlashSaleItemPurchaseStatusRequest,
    FlashSaleItemPurchaseStatusResponse 
} from "../schema/flash-sale-item";
import { 
    PurchaseStatus,
    FLASH_SALE_ITEM_CACHE_KEY,
    PURCHASE_STATUS_USER_CACHE_KEY,
    FLASH_SALE_ITEM_CURRENT,
    FlashSaleItemStatus
} from "../const/flash-sale-item";

class FlashSaleItemService {
    private _cacheRepository: CacheRepository;

    constructor(context) {
        this._cacheRepository = context.repositories.cacheRepository;
    }

    async getPurchaseStatus(itemId: string, userId: string): Promise<PurchaseStatus> {
        // Logic to get purchase status from cache
        const cacheKey = 
            `${FLASH_SALE_ITEM_CACHE_KEY}${itemId}:${PURCHASE_STATUS_USER_CACHE_KEY}${userId}`;

        const purchaseStatus = await this._cacheRepository.get(cacheKey);

        if (purchaseStatus){
            const parseStatus = JSON.parse(purchaseStatus);
            return parseStatus.status;
        }

        return PurchaseStatus.NONE;
    }

    async setItem(item: FlashSaleItem): Promise<string> {
        // Logic to set a flash sale item in cache

        let expiry = undefined;
        const currentTime = new Date().getTime();
        if (currentTime > new Date(item.timeStart).getTime() && 
            currentTime > new Date(item.timeEnd).getTime()){
            expiry = undefined;
        }
        else if (item.status === FlashSaleItemStatus.UPCOMING && item.timeStart) {
            expiry = Math.floor((new Date(item.timeStart).getTime() - currentTime) / 1000);
        } 
        else if (item.status === FlashSaleItemStatus.ACTIVE && item.timeEnd) {
            expiry = Math.floor((new Date(item.timeEnd).getTime() - currentTime) / 1000);
        }

        const stringifiedItem = JSON.stringify(item);

        await this._cacheRepository.set(
            `${FLASH_SALE_ITEM_CACHE_KEY}${item.id}`,
            stringifiedItem,
            expiry
        );

        await this._cacheRepository.set(
            `${FLASH_SALE_ITEM_CURRENT}`,
            stringifiedItem,
            expiry
        )

        await this._cacheRepository.set(
            `${item.id}:stock`,
            item.quantity.toString(),
            expiry
        )

        return item.id;
    }

    // Get currently active flash sale item, and return tracked cache item
    async getCurrentItem(): Promise<FlashSaleItem> {
        // Logic to get current active flash sale item id from cache
        const activeItem = await this._cacheRepository.get(FLASH_SALE_ITEM_CURRENT);

        if (activeItem){
            const parsedItem = JSON.parse(activeItem);
            const trackedCachedItem = await this._cacheRepository.get(
                `${FLASH_SALE_ITEM_CACHE_KEY}${parsedItem.id}`
            );

            const currentStock = await this._cacheRepository.get(`${parsedItem.id}:stock`);

            const returnedItem = JSON.parse(trackedCachedItem);

            return {
                ...returnedItem,
                quantity: currentStock
            };
        }

        return {} as FlashSaleItem;
    }

    async getItemAndPurchaseStatus(req: FlashSaleItemPurchaseStatusRequest): Promise<FlashSaleItemPurchaseStatusResponse> {
        // Logic to get a flash sale item and its purchase status

        const { userId } = req;

        const item: FlashSaleItem = await this.getCurrentItem();
        const purchaseStatus: PurchaseStatus = await this.getPurchaseStatus(item.id, userId);

        return {
            item,
            purchaseStatus
        };
    }
}

export default FlashSaleItemService