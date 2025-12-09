import { body, validationResult, checkExact } from 'express-validator';

export const validateFlashSaleItemRegisterInput = [
    body('id')
        .exists().withMessage('id is required')
        .isString().withMessage('id must be a string')
        .notEmpty().withMessage('id cannot be empty'),

    body('image')
        .exists().withMessage('image is required')
        .isString().withMessage('image must be a string')
        .notEmpty().withMessage('image cannot be empty'),

    body('name')
        .exists().withMessage('name is required')
        .isString().withMessage('name must be a string')
        .notEmpty().withMessage('name cannot be empty'),

    body('description')
        .isString().withMessage('description must be a string'),

    body('salePrice')
        .exists().withMessage('salePrice is required')
        .isFloat({ gt: 0 }).withMessage('salePrice must be a number greater than 0'),

    body('price')
        .exists().withMessage('price is required')
        .isFloat({ gt: 0 }).withMessage('price must be a number greater than 0')
        .custom((value, { req }) => {
            if (value <= req.body.salePrice) {
                throw new Error('price must be greater than salePrice');
            }
            return true;
        }),
    
    body ('status')
        .exists().withMessage('status is required')
        .isIn(['UPCOMING', 'ACTIVE', 'ENDED']).withMessage('status must be one of UPCOMING, ACTIVE, ENDED'),

    body('quantity')
        .exists().withMessage('quantity is required')
        .isInt({ gt: -1 }).withMessage('quantity must be a non-negative integer'),

    body('timeStart')
        .exists().withMessage('timeStart is required')
        .isISO8601().withMessage('timeStart must be a valid ISO 8601 date'),

    body('timeEnd')
        .exists().withMessage('timeEnd is required')
        .isISO8601().withMessage('timeEnd must be a valid ISO 8601 date')
        .custom((value, { req }) => {
            if (new Date(value) <= new Date(req.body.timeStart)) {
                throw new Error('timeEnd must be after timeStart');
            }
            return true;
        }),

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