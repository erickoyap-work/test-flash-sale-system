import { PurchaseStatus } from "../const/transactions";

export type Transaction = {
    transactionId: string;
    itemId: string;
    qty: number;
    userId: string;
    requestDateTime: string;
    status: PurchaseStatus
}

export type TransactionResponse = {
    transactionId: string;
    status: PurchaseStatus;
}

export type UserTransactionCache = {
    itemId: string;
    userId: string;
    status: PurchaseStatus;
    transactionId: string;
    expiryInSeconds: number;
}