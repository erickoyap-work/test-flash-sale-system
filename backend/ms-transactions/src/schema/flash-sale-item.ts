import { FlashSaleItemStatus } from "../const/flash-sale-item";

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