import { param, validationResult, checkExact } from 'express-validator';

export const validateFlashSaleInput = [
    param('itemId').notEmpty().withMessage('itemId is required'),
    checkExact([param('itemId')], { locations: ['params'] }), 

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