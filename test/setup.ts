// Test setup file
import { jest } from '@jest/globals';

// Mock environment variables for testing
process.env.GOOGLE_CLIENT_ID = 'test-client-id';
process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret';
process.env.GOOGLE_REDIRECT_URL = 'http://localhost:3000/auth/callback';
process.env.LOG_LEVEL = 'debug'; // Allow all log levels for testing

// Global test timeout
jest.setTimeout(10000);

// Mock console methods to reduce noise in tests
// Note: This is commented out to allow logger tests to work
// global.console = {
//   ...console,
//   log: jest.fn(),
//   debug: jest.fn(),
//   info: jest.fn(),
//   warn: jest.fn(),
//   error: jest.fn(),
// }; 