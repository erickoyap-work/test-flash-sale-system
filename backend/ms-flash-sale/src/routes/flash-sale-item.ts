import { FlashSaleItemService } from '../services';
import { authMiddleware } from './middlewares';

const createFlashSaleItemRoutes = (context) => {
    const { app } = context;

    const flashSaleItemService = new FlashSaleItemService(context);

    app.get('/flash-sale-item', 
        authMiddleware(context),
        async (req, res) => {
        try {
            const userId = req.user.id;

            const result = await flashSaleItemService.getItemAndPurchaseStatus({ userId });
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