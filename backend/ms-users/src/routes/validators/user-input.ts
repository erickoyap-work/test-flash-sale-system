import { body, validationResult, checkExact } from 'express-validator';

export const validateUserInput = [
    body('email').notEmpty().withMessage('email is required'),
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