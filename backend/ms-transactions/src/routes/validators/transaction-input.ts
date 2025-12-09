import { body, validationResult, checkExact, check } from 'express-validator';

export const validateTransactionInput = [
    body('itemId').notEmpty().withMessage('itemId is required'),
    body('qty').isInt({ gt: 0 }).withMessage('qty must be a positive integer'), 
    checkExact([]), // No extra fields allowed

    (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ 
                errorCode: 'BAD_REQUEST',
                errors: errors.array() 
            });
        }
        next();
    }
];