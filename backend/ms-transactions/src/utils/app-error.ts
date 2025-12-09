import { ERRORS } from "../const/errors";

export class AppError extends Error {
    statusCode: number;
    errorCode: string;

    constructor(message: string, statusCode: number, errorCode: string) {
        super(message);
        this.statusCode = statusCode;
        this.errorCode = errorCode;
        this.name = this.constructor.name;
        Error.captureStackTrace(this, this.constructor);
    }
}

export class ItemNotFoundError extends AppError {
    constructor(itemId: string) {
        super(
            `${ERRORS.ITEM_NOT_FOUND.errorMessage}: ${itemId}`,
            ERRORS.ITEM_NOT_FOUND.statusCode,
            ERRORS.ITEM_NOT_FOUND.errorCode
        );
    }
}

export class ItemNotActiveError extends AppError {
    constructor(message: string = ERRORS.ITEM_NOT_ACTIVE.errorMessage) {
        super(
            message,
            ERRORS.ITEM_NOT_ACTIVE.statusCode,
            ERRORS.ITEM_NOT_ACTIVE.errorCode
        );
    }
}

export class InsufficientStockError extends AppError {
    constructor(message: string = ERRORS.INSUFFICIENT_STOCK.errorMessage) {
        super(
            message,
            ERRORS.INSUFFICIENT_STOCK.statusCode,
            ERRORS.INSUFFICIENT_STOCK.errorCode
        );
    }
}

export class InvalidQuantityError extends AppError {
    constructor(message: string = ERRORS.INVALID_QTY.errorMessage) {
        super(
            message,
            ERRORS.INVALID_QTY.statusCode,
            ERRORS.INVALID_QTY.errorCode
        );
    }
}

export class DuplicateTransactionError extends AppError {
    constructor(transactionId: string) {
        super(
            `${ERRORS.DUPLICATE_TRANSACTION.errorMessage}: ${transactionId}`,
            ERRORS.DUPLICATE_TRANSACTION.statusCode,
            ERRORS.DUPLICATE_TRANSACTION.errorCode
        );
    }
}