import { ERRORS } from "../../const/errors";

export const authMiddleware = (context) => {
    return async (req, res, next) => {
        try {
            const token = req.headers.authorization?.replace('Bearer ', '');

            if (!token) {
                return res.status(ERRORS.UNAUTHORIZED.statusCode).json({
                    errorCode: ERRORS.UNAUTHORIZED.errorCode,
                    errorMessage: ERRORS.UNAUTHORIZED.errorMessage
                });
            }

            const decoded = await context.repositories.authRepository.verifyToken(token);
            
            if (!decoded) {
                return res.status(ERRORS.INVALID_TOKEN.statusCode).json({
                    errorCode: ERRORS.INVALID_TOKEN.errorCode,
                    errorMessage: ERRORS.INVALID_TOKEN.errorMessage
                });
            }

            // Attach userId to request for use in route handlers
            req.user = {
                id: decoded.userId,
                email: decoded.email
            };

            next();
        } catch (error) {
            console.error('Auth middleware error:', error);
            res.status(ERRORS.AUTHENTICATION_FAILED.statusCode).json({
                errorCode: ERRORS.AUTHENTICATION_FAILED.errorCode,
                errorMessage: ERRORS.AUTHENTICATION_FAILED.errorMessage
            });
        }
    };
};