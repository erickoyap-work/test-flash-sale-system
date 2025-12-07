import { UserService } from '../services';
import { validateUserInput, validateRefreshTokenInput } from './validators';

const createUserRoutes = (context) => {
    const { app } = context;

    const userService = new UserService(context);

    app.post('/user', validateUserInput, async (req, res) => {
        try {
            const result = await userService.requestUser(req.body);
            res.status(200).json(result);
        } catch (error) {
            console.error('Error fetching user:', error);
            res.status(500).json({ 
                errorCode: 'INTERNAL_SERVER_ERROR',
                errorMessage: 'Internal server error' 
            });
        }
    });

    app.post('/token/refresh', validateRefreshTokenInput, async (req, res) => {
        const { refreshToken } = req.body;

        try {
            const tokens = await userService.refreshAccessToken(refreshToken);

            if (!tokens) {
                res.status(401).json({ 
                    errorCode: 'UNAUTHORIZED',
                    errorMessage: 'Invalid refresh token' 
                });
            }
            else {
                res.status(200).json(tokens);
            }
        }
        catch (error) {
            console.error('Error refreshing token:', error);
            res.status(500).json({ 
                errorCode: 'INTERNAL_SERVER_ERROR',
                errorMessage: 'Internal server error' 
            });
        }
    });
};

export default createUserRoutes;