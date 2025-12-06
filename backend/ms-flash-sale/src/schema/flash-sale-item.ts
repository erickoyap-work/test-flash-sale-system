import { PurchaseStatus } from "../const/flash-sale-item";

/**
 * Sample:
 * {"id":"flash-item-001","image":"https://example.com/product.jpg","name":"Premium Wireless Headphones","description":"High-quality noise-canceling headphones with 30-hour battery life","salePrice":99.99,"price":599.99,"quantity":100}
 */

export type FlashSaleItem = {
    id: string;
    image: string;
    name: string;
    description: string;
    salePrice: number;
    price: number;
    quantity: number;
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

