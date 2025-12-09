import * as dotenv from 'dotenv';

dotenv.config();

const SERVICE_MODE = process.env.SERVICE_MODE || 'ms'; // 'ms' or 'worker'

const PORT = process.env.PORT || 3001;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://flash-sale-admin:flash-sale-password@localhost:27017/transactions';

const KAFKA_BROKERS = process.env.KAFKA_BROKERS || 'localhost:9092';

const KAFKA_TOPIC_CREATE_TRANSACTIONS = process.env.KAFKA_TOPIC_CREATE_TRANSACTIONS || 'CREATE-TRANSACTIONS';
const KAFKA_CONSUMER_GROUP_ID = process.env.KAFKA_CONSUMER_GROUP_ID || 'worker-transactions-group';
const KAFKA_CLIENT_ID = process.env.KAFKA_CLIENT_ID || 'ms-transactions';

const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = process.env.REDIS_PORT || '6379';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

const MAX_ITEM_PER_TRANSACTIONS = process.env.MAX_ITEM_PER_TRANSACTIONS ? parseInt(process.env.MAX_ITEM_PER_TRANSACTIONS) : 1;

export default {
    SERVICE_MODE,
    PORT,
    MONGODB_URI,
    KAFKA_BROKERS,
    KAFKA_TOPIC_CREATE_TRANSACTIONS,
    KAFKA_CONSUMER_GROUP_ID,
    KAFKA_CLIENT_ID,
    REDIS_HOST,
    REDIS_PORT,
    JWT_SECRET,
    MAX_ITEM_PER_TRANSACTIONS
};