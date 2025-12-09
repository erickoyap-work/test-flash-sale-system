import * as dotenv from 'dotenv';

dotenv.config();

const PORT = process.env.PORT || 3000;
const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = process.env.REDIS_PORT || 6379;
const JWT_SECRET = process.env.JWT_SECRET || 'your-default-jwt-secret';

export default {
    PORT,
    REDIS_HOST,
    REDIS_PORT,
    JWT_SECRET
};
