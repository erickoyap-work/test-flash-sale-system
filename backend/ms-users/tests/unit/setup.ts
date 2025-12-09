// Set environment variables for testing
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.JWT_REFRESH_SECRET = 'test-jwt-refresh-secret';
process.env.JWT_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';
process.env.MONGO_URI = 'mongodb://localhost:27017/test-db';

// Global test setup
beforeAll(() => {
  // Suppress console logs during tests
  jest.spyOn(console, 'log').mockImplementation();
  jest.spyOn(console, 'error').mockImplementation();
  jest.spyOn(console, 'warn').mockImplementation();
});

afterAll(() => {
  // Restore console methods
  jest.restoreAllMocks();
});

// Set longer timeout for async operations
jest.setTimeout(10000);