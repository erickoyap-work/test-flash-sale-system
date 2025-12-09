export const FLASH_SALE_ITEM_CURRENT = "flash_sale_item_current";
export const FLASH_SALE_ITEM_CACHE_KEY = "flash_sale_item_";
export const PURCHASE_STATUS_USER_CACHE_KEY = "user_";

export enum PurchaseStatus {
    NONE = "NONE",
    PENDING = "PENDING",
    SUCCESS = "SUCCESS",
    FAILED = "FAILED"
}

export enum FlashSaleItemStatus {
    UPCOMING = "UPCOMING",
    ACTIVE = "ACTIVE",
    ENDED = "ENDED"
}