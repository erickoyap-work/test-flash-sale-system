import { FlashSaleItemService } from '../services';
import { validateFlashSaleInput } from './validators/flash-sale-input';

const createFlashSaleItemRoutes = (context) => {
    const { app } = context;

    const flashSaleItemService = new FlashSaleItemService(context);

    app.post('/flash-sale-item', validateFlashSaleInput, async (req, res) => {
        try {
            const result = await flashSaleItemService.getItemAndPurchaseStatus(req.body);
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