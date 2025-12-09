export const ERRORS = {
    ITEM_NOT_FOUND: {
        errorCode: 'ITEM_NOT_FOUND',
        statusCode: 404,
        errorMessage: 'Item not found'
    },
    ITEM_NOT_ACTIVE: {
        errorCode: 'ITEM_NOT_ACTIVE',
        statusCode: 400,
        errorMessage: 'The requested item is not active.'
    },
    INSUFFICIENT_STOCK: {
        errorCode: 'INSUFFICIENT_STOCK',
        statusCode: 409,
        errorMessage: 'Insufficient stock for the requested item.'
    },
    DUPLICATE_TRANSACTION: {
        errorCode: 'DUPLICATE_TRANSACTION',
        statusCode: 409,
        errorMessage: 'Transaction already processed'
    },
    TRANSACTION_FAILED: {
        errorCode: 'TRANSACTION_FAILED',
        statusCode: 500,
        errorMessage: 'The transaction could not be completed.'
    },
    INVALID_QTY: {
        errorCode: 'INVALID_QTY',
        statusCode: 400,
        errorMessage: 'The input provided is invalid.'
    },
    UNAUTHORIZED: {
        errorCode: 'UNAUTHORIZED',
        statusCode: 401,
        errorMessage: 'You are not authorized to perform this action.'
    },
    INVALID_TOKEN: {
        errorCode: 'INVALID_TOKEN',
        statusCode: 401,
        errorMessage: 'Invalid or expired token'
    },
    AUTHENTICATION_FAILED: {
        errorCode: 'AUTHENTICATION_FAILED',
        statusCode: 401,
        errorMessage: 'Authentication failed'
    },
    INTERNAL_SERVER_ERROR: {
        errorCode: 'INTERNAL_SERVER_ERROR',
        statusCode: 500,
        errorMessage: 'Internal server error'
    }
}