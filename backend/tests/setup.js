/**
 * Test Setup Configuration
 * Runs before all tests
 */

// Mock environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-testing-only';
process.env.JWT_EXPIRES_IN = '1h';
process.env.MONGODB_URI = 'mongodb://localhost:27017/videostreaming-test';
process.env.UPLOAD_PATH = './tests/uploads';
process.env.MAX_FILE_SIZE = '104857600'; // 100MB

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

// Setup and teardown hooks
beforeAll(async () => {
  // Setup test database connection if needed
  console.info('Test suite starting...');
});

afterAll(async () => {
  // Cleanup after all tests
  console.info('Test suite completed.');
});
