import { FlashSaleItemService } from '../services';
import { validateFlashSaleInput } from './validators/flash-sale-input';
import { authMiddleware } from './middlewares';

const createFlashSaleItemRoutes = (context) => {
    const { app } = context;

    const flashSaleItemService = new FlashSaleItemService(context);

    app.get('/flash-sale-item/:itemId', 
        authMiddleware(context),
        validateFlashSaleInput, 
        async (req, res) => {
        try {
            const userId = req.user.id;
            const itemId = req.params.itemId;

            const result = await flashSaleItemService.getItemAndPurchaseStatus({ userId, itemId });
            res.status(200).json(result);
        } catch (error) {
            console.error('Error fetching flash sale items:', error);
            res.status(500).json({ 
                errorCode: 'INTERNAL_SERVER_ERROR',
                errorMessage: 'Internal server error' 
            });
        }
    });
};

export default createFlashSaleItemRoutes;