import { AppError } from "../utils/app-error";
import { ERRORS } from "../const/errors";

export const handleError = (res, error) => {
    console.error('Error:', error);

    if (error instanceof AppError) {
        return res.status(error.statusCode).json({
            errorCode: error.errorCode,
            errorMessage: error.message
        });
    }

    res.status(ERRORS.INTERNAL_SERVER_ERROR.statusCode).json({
        errorCode: ERRORS.INTERNAL_SERVER_ERROR.errorCode,
        errorMessage: ERRORS.INTERNAL_SERVER_ERROR.errorMessage
    });
};