import { CacheRepository } from "../repositories";
import { 
    FlashSaleItem, 
    FlashSaleItemPurchaseStatusRequest,
    FlashSaleItemPurchaseStatusResponse 
} from "../schema/flash-sale-item";
import { 
    PurchaseStatus,
    FLASH_SALE_ITEM_CACHE_KEY,
    PURCHASE_STATUS_USER_CACHE_KEY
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

    async getItem(itemId: string): Promise<FlashSaleItem> {
        // Logic to get a flash sale item
        let item: FlashSaleItem =
            JSON.parse(await this._cacheRepository.get(`${FLASH_SALE_ITEM_CACHE_KEY}${itemId}`));

        if (!item){
            item = {} as FlashSaleItem;
        }

        return item;
    }

    async getItemAndPurchaseStatus(req: FlashSaleItemPurchaseStatusRequest): Promise<FlashSaleItemPurchaseStatusResponse> {
        // Logic to get a flash sale item and its purchase status

        const { itemId, userId } = req;

        const [item, purchaseStatus] = await Promise.all([
            this.getItem(itemId),
            this.getPurchaseStatus(itemId, userId)
        ]);

        return {
            item,
            purchaseStatus,
        };
    }
}

export default FlashSaleItemService