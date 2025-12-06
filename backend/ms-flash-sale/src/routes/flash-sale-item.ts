import { FlashSaleItemService } from '../services';

const createFlashSaleItemRoutes = (context) => {
    const { app } = context;

    const flashSaleItemService = new FlashSaleItemService(context);

    app.post('/flash-sale-item', async (req, res) => {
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