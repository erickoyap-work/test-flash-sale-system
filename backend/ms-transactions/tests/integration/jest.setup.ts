process.env.MONGO_URL = process.env.MONGO_URL || 'mongodb://flash-sale-admin:flash-sale-password@localhost:27017/transactions_test';
process.env.MONGO_DB_NAME = 'transactions_test';
process.env.KAFKA_BROKERS = process.env.KAFKA_BROKERS || 'localhost:30092';
process.env.REDIS_HOST = process.env.REDIS_HOST || 'localhost';
process.env.REDIS_PORT = process.env.REDIS_PORT || '6379';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key';

console.log('Integration test environment configured for ms-transactions');