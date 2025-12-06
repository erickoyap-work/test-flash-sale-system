import { FlashSaleItemService } from '../services';
const { body, validationResult } = require('express-validator');

const validateFlashSaleInput = [
    body('userId').notEmpty().withMessage('userId is required'),
    body('itemId').notEmpty().withMessage('itemId is required'),

    (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
        next();
    }
];

const createFlashSaleItemRoutes = (context) => {
    const { app } = context;

    const flashSaleItemService = new FlashSaleItemService(context);

    app.post('/flash-sale-item', validateFlashSaleInput, async (req, res) => {
        try {
            const result = await flashSaleItemService.getItemAndPurchaseStatus(req.body);
            res.status(200).json(result);
        } catch (error) {
            console.error('Error fetching flash sale items:', error);
            res.status(500).json({ error: 'Internal server error' });
        }
    });
};

export default createFlashSaleItemRoutes;