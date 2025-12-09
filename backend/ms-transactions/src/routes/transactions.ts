import { FlashSaleTransactionService } from "../services/flash-sale-transactions";
import { validateTransactionInput } from "./validators";
import { authMiddleware } from "./middlewares";
import { AppError } from "../utils/app-error";
import { ERRORS } from "../const/errors";

const createTransactionsRoutes = (context) => {
    const { app } = context;
    const flashSaleTransactionService = new FlashSaleTransactionService(context);

    app.post('/transaction/create', 
        authMiddleware(context),
        validateTransactionInput, 
        async (req, res) => {
            try {
                const result = await flashSaleTransactionService.createTransaction(req, req.user.id);

                res.status(200).json(result);
            } catch (error) {
                console.error('Error creating transaction:', error);

               // Handle custom errors
                if (error instanceof AppError) {
                    return res.status(error.statusCode).json({
                        errorCode: error.errorCode,
                        errorMessage: error.message
                    });
                }

                // Handle unexpected errors
                res.status(ERRORS.INTERNAL_SERVER_ERROR.statusCode).json({
                    errorCode: ERRORS.INTERNAL_SERVER_ERROR.errorCode,
                    errorMessage: ERRORS.INTERNAL_SERVER_ERROR.errorMessage
                });
            }
        }
    );
    
};

export default createTransactionsRoutes;