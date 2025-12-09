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
    FLASH_SALE_ITEM_CURRENT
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

    async setItem(item: FlashSaleItem): Promise<void> {
        // Logic to set a flash sale item in cache

        const expiry = item.timeEnd
            ? Math.floor((new Date(item.timeEnd).getTime() - new Date().getTime()) / 1000)
            : undefined;

        await this._cacheRepository.set(
            `${FLASH_SALE_ITEM_CACHE_KEY}${item.id}`,
            JSON.stringify(item),
            expiry
        );
    }

    async getCurrentItem(): Promise<FlashSaleItem> {
        // Logic to get current active flash sale item id from cache
        const activeItem = await this._cacheRepository.get(
            `${FLASH_SALE_ITEM_CURRENT}`
        );

        if (activeItem){
            return JSON.parse(activeItem);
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