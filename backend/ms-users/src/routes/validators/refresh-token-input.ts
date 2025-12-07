import { body, validationResult, checkExact } from 'express-validator';

export const validateRefreshTokenInput = [
    body('refreshToken').notEmpty().withMessage('refreshToken is required'),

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