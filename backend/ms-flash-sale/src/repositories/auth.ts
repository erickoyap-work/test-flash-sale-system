import jwt from 'jsonwebtoken';

export interface JwtPayload {
    userId: string;
    email: string;
    createdAt: string;
}

export class AuthRepository {
    private _config: any;

    constructor(context) {
        this._config = context.config;
    }

    /**
     * Verify JWT token
     */
    verifyToken(token: string): any {
        try {
            return jwt.verify(token, this._config.JWT_SECRET);
        } catch (error) {
            if (error.name === 'TokenExpiredError') {
                console.log('Token expired:', error.message);
            } else if (error.name === 'JsonWebTokenError') {
                console.log('Invalid token:', error.message);
            }
            return null;
        }
    }
}