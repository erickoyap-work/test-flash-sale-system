import jwt from 'jsonwebtoken';
import { DataRepository } from './data';
import { COLLECTION_TOKEN_USED } from '../const/users';

export interface JwtPayload {
    userId: string;
    email: string;
    createdAt: string;
}

export class AuthRepository {
    private _config: any;
    private _dataRepository: DataRepository;

    constructor(context) {
        this._config = context.config;
        this._dataRepository = context.dataRepository;
    }
    /**
     * Generate JWT token
     */
    async generateToken(payload: JwtPayload): Promise<string> {
        const token = jwt.sign(payload, this._config.JWT_SECRET, {
            expiresIn: this._config.JWT_EXPIRES_IN,
        });

        return token;
    }

    /**
     * Verify JWT token
     */
    verifyToken(token: string): any {
        try {
            return jwt.verify(token, this._config.JWT_SECRET);
        } catch (error) {
            return null;
        }
    }

    /**
     * Generate refresh token (longer expiration)
     */
    async generateRefreshToken(payload: JwtPayload): Promise<string> {
        const refreshToken = jwt.sign(payload, this._config.JWT_REFRESH_SECRET, {
            expiresIn: this._config.JWT_REFRESH_EXPIRES_IN,
        });

        return refreshToken;
    }

    /**
     * Verify refresh token
     */
    verifyRefreshToken(token: string): any {
        try {
            return jwt.verify(token, this._config.JWT_REFRESH_SECRET);
        } catch (error) {
            return null;
        }
    }

    /**
     * Refresh access token using refresh token
     */
    async refreshAccessToken(refreshToken: string): Promise<{ accessToken: string; refreshToken: string; }> {
        // Check if refresh token has already been used (exists in DB)
        this._dataRepository.setCollection(COLLECTION_TOKEN_USED);
        const existingToken = await this._dataRepository.findOne({ token: refreshToken });

        if (existingToken) {
            return null; // Token has already been used
        }
        
        const payload = this.verifyRefreshToken(refreshToken);
        
        if (!payload) {
            return null;
        }

        // save used token
        const decoded = jwt.decode(refreshToken) as any;
        const expiresAt = new Date(decoded.exp * 1000);

        await this._dataRepository.create({
            token: refreshToken,
            usedAt: new Date().toISOString(),
            expiresAt: expiresAt.toISOString(),
        });
        
        // Generate new tokens with updated timestamp
        const newPayload: JwtPayload = {
            userId: payload.userId,
            email: payload.email,
            createdAt: new Date().toISOString(),
        };

        const [newAccessToken, newRefreshToken] = await Promise.all([
            this.generateToken(newPayload),
            this.generateRefreshToken(newPayload)
        ]);

        return {
            accessToken: newAccessToken,
            refreshToken: newRefreshToken
        };
    }
}