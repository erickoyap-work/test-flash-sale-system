import { ObjectId } from "bson";
import { COLLECTION_USERS } from "../const/users";
import { AuthRepository, DataRepository } from "../repositories";
import { JwtPayload } from "../repositories/auth";
import { 
    UserRequest,
    UserResponse
} from "../schema/users";
const jwt = require('jsonwebtoken');

class UserService {
    private _dataRepository: DataRepository;
    private _authRepository: AuthRepository;

    constructor(context) {
        this._dataRepository = context.repositories.dataRepository;
        this._authRepository = context.repositories.authRepository;

        this._dataRepository.setCollection(COLLECTION_USERS);
    }

    async _generateAccessToken(user: any): Promise<UserResponse> {
        // Generate JWT from email and createdAt
        const payload: JwtPayload = {
            userId: user.userId,
            email: user.email,
            createdAt: user.createdAt
        };
        const accessToken = await this._authRepository.generateToken(payload);
        const refreshToken = await this._authRepository.generateRefreshToken(payload);

        return { accessToken, refreshToken };
    }

    /**
     * Refresh access token using refresh token
     */
    async refreshAccessToken(refreshToken: string): Promise<{ accessToken: string; refreshToken: string; }> {
        return this._authRepository.refreshAccessToken(refreshToken);
    }

    async login(req: UserRequest): Promise<UserResponse> {
        this._dataRepository.setCollection(COLLECTION_USERS);

        // Logic to request user
        const { email } = req;

        // Check if user exists in data repository
        let user = await this._dataRepository.findOne({ email });

        // Create user if doesn't exist
        if (!user) {
            const userId = new ObjectId().toString();
            const newUser = {
                email,
                userId,
                createdAt: new Date(),
            };

            try {
                user = await this._dataRepository.create(newUser);
            } catch (error: any) {
                // Handle duplicate key error (race condition)
                if (error.code === 11000) {
                    // Another request created the user, fetch it
                    user = await this._dataRepository.findOne({ email });
                } else {
                    throw error;
                }
            }
        }

        return this._generateAccessToken(user);
    }

}

export default UserService