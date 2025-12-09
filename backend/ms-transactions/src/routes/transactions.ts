import { FlashSaleTransactionService } from "../services/flash-sale-transactions";
import { validateTransactionInput } from "./validators";
import { authMiddleware } from "./middlewares";
import { handleError } from "../utils/error-handler";

const createTransactionsRoutes = (context) => {
    const { app } = context;
    const flashSaleTransactionService = new FlashSaleTransactionService(context);

    app.post('/transaction/create', 
        authMiddleware(context),
        validateTransactionInput, 
        async (req, res) => {
            try {
                const result = await flashSaleTransactionService.createTransaction(
                    req,
                    req.user.id
                );

                res.status(201).json(result);
            } catch (error) {
                handleError(res, error);
            }
        }
    );

    app.get('/transaction/status/:itemId', 
        authMiddleware(context),
        async (req, res) => {
            try {
                const { itemId } = req.params;
                const userId = req.user.id;

                const status = await flashSaleTransactionService.getTransactionStatus(
                    itemId, 
                    userId
                );

                res.status(200).json({ 
                    status
                });
            } catch (error) {
                handleError(res, error);
            }
        }
    );
};

export default createTransactionsRoutes;