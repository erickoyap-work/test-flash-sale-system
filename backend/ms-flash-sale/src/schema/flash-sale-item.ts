import { FlashSaleItemStatus, PurchaseStatus } from "../const/flash-sale-item";

/**
 * Sample:
 * "{\"id\":\"flash-item-001\",\"image\":\"\/headphone4.webp\",\"name\":\"EarFun S1 Kids Wired Headphones\",\"description\":\"High-quality noise-canceling headphones with 30-hour battery life\",\"salePrice\":99.99,\"price\":599.99,\"quantity\":100}"
 */

export type FlashSaleItem = {
    id: string;
    image: string;
    name: string;
    description: string;
    salePrice: number;
    price: number;
    quantity: number;
    status: FlashSaleItemStatus;
    timeStart: string; // ISO string
    timeEnd: string;   // ISO string
};

export type FlashSaleItemPurchaseStatusRequest = {
    itemId: string;
    userId: string;
}

export type FlashSaleItemPurchaseStatusResponse = {
    item: FlashSaleItem;
    userId: string;
    purchaseStatus: PurchaseStatus;
}

