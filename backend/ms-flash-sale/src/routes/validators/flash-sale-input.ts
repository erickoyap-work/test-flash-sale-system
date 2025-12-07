import { body, validationResult, checkExact } from 'express-validator';

export const validateFlashSaleInput = [
    body('userId').notEmpty().withMessage('userId is required'),
    body('itemId').notEmpty().withMessage('itemId is required'),
    checkExact([], { locations: ['body'] }),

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
