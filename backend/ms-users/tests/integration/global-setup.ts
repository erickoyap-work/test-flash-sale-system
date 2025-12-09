import { setupTestDB } from './integration-config';

export default async () => {
  console.log('\n🔧 Setting up integration test environment...\n');
  
  // Set environment variables
process.env.MONGO_URL = 'mongodb://flash-sale-admin:flash-sale-password@localhost:27017/users_test';
process.env.MONGO_DB_NAME = 'users_test';
process.env.JWT_SECRET = 'test-jwt-secret-key';
process.env.JWT_REFRESH_SECRET = 'test-jwt-refresh-secret-key';
process.env.JWT_EXPIRES_IN = '1h';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';
  
  // Test MongoDB connection
  try {
    const { client } = await setupTestDB();
    console.log('✅ MongoDB connection successful');
    await client.close();
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error);
    throw error;
  }
};