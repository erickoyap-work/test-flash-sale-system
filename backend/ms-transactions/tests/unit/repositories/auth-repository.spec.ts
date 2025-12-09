import jwt from 'jsonwebtoken';
import { AuthRepository } from '../../../src/repositories/auth';

jest.mock('jsonwebtoken');

describe('AuthRepository', () => {
  let authRepository: AuthRepository;
  let mockContext: any;
  const JWT_SECRET = 'test-secret-key';

  beforeEach(() => {
    mockContext = {
      config: {
        JWT_SECRET,
      },
    };

    authRepository = new AuthRepository(mockContext);
    jest.clearAllMocks();
  });

  describe('verifyToken', () => {
    describe('Successful token verification', () => {
      it('should verify and return decoded token payload', () => {
        const mockPayload = {
          userId: 'user-123',
          email: 'test@example.com',
          createdAt: '2023-01-01T00:00:00.000Z',
        };

        (jwt.verify as jest.Mock).mockReturnValue(mockPayload);

        const result = authRepository.verifyToken('valid-token');

        expect(result).toEqual(mockPayload);
        expect(jwt.verify).toHaveBeenCalledWith('valid-token', JWT_SECRET);
      });

      it('should return payload with all expected fields', () => {
        const mockPayload = {
          userId: 'user-456',
          email: 'another@example.com',
          createdAt: '2023-06-15T12:30:00.000Z',
        };

        (jwt.verify as jest.Mock).mockReturnValue(mockPayload);

        const result = authRepository.verifyToken('another-token');

        expect(result).toHaveProperty('userId');
        expect(result).toHaveProperty('email');
        expect(result).toHaveProperty('createdAt');
      });

      it('should handle token with additional claims', () => {
        const mockPayload = {
          userId: 'user-789',
          email: 'extra@example.com',
          createdAt: '2023-12-01T00:00:00.000Z',
          role: 'admin',
          permissions: ['read', 'write'],
        };

        (jwt.verify as jest.Mock).mockReturnValue(mockPayload);

        const result = authRepository.verifyToken('token-with-extra-claims');

        expect(result).toEqual(mockPayload);
      });

      it('should use JWT_SECRET from config', () => {
        const customSecret = 'custom-secret-key';
        const customContext = {
          config: {
            JWT_SECRET: customSecret,
          },
        };

        const customAuthRepo = new AuthRepository(customContext);
        (jwt.verify as jest.Mock).mockReturnValue({ userId: 'user-1' });

        customAuthRepo.verifyToken('test-token');

        expect(jwt.verify).toHaveBeenCalledWith('test-token', customSecret);
      });
    });

    describe('Token expired error', () => {
      it('should return null when token is expired', () => {
        const expiredError: any = new Error('jwt expired');
        expiredError.name = 'TokenExpiredError';

        (jwt.verify as jest.Mock).mockImplementation(() => {
          throw expiredError;
        });

        const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();

        const result = authRepository.verifyToken('expired-token');

        expect(result).toBeNull();
        expect(consoleLogSpy).toHaveBeenCalledWith('Token expired:', 'jwt expired');

        consoleLogSpy.mockRestore();
      });

      it('should log expired token message', () => {
        const expiredError: any = new Error('Token has expired');
        expiredError.name = 'TokenExpiredError';

        (jwt.verify as jest.Mock).mockImplementation(() => {
          throw expiredError;
        });

        const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();

        authRepository.verifyToken('expired-token');

        expect(consoleLogSpy).toHaveBeenCalledWith('Token expired:', 'Token has expired');

        consoleLogSpy.mockRestore();
      });
    });

    describe('Invalid token error', () => {
      it('should return null when token is invalid', () => {
        const invalidError: any = new Error('invalid token');
        invalidError.name = 'JsonWebTokenError';

        (jwt.verify as jest.Mock).mockImplementation(() => {
          throw invalidError;
        });

        const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();

        const result = authRepository.verifyToken('invalid-token');

        expect(result).toBeNull();
        expect(consoleLogSpy).toHaveBeenCalledWith('Invalid token:', 'invalid token');

        consoleLogSpy.mockRestore();
      });

      it('should log invalid token message', () => {
        const invalidError: any = new Error('jwt malformed');
        invalidError.name = 'JsonWebTokenError';

        (jwt.verify as jest.Mock).mockImplementation(() => {
          throw invalidError;
        });

        const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();

        authRepository.verifyToken('malformed-token');

        expect(consoleLogSpy).toHaveBeenCalledWith('Invalid token:', 'jwt malformed');

        consoleLogSpy.mockRestore();
      });

      it('should handle invalid signature error', () => {
        const invalidError: any = new Error('invalid signature');
        invalidError.name = 'JsonWebTokenError';

        (jwt.verify as jest.Mock).mockImplementation(() => {
          throw invalidError;
        });

        const result = authRepository.verifyToken('wrong-signature-token');

        expect(result).toBeNull();
      });
    });

    describe('Other errors', () => {
      it('should return null for unknown errors', () => {
        const unknownError = new Error('Unknown error');

        (jwt.verify as jest.Mock).mockImplementation(() => {
          throw unknownError;
        });

        const result = authRepository.verifyToken('error-token');

        expect(result).toBeNull();
      });

      it('should not log for unknown errors', () => {
        const unknownError = new Error('Unknown error');

        (jwt.verify as jest.Mock).mockImplementation(() => {
          throw unknownError;
        });

        const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();

        authRepository.verifyToken('error-token');

        expect(consoleLogSpy).not.toHaveBeenCalled();

        consoleLogSpy.mockRestore();
      });
    });

    describe('Edge cases', () => {
      it('should handle empty token string', () => {
        (jwt.verify as jest.Mock).mockReturnValue({ userId: 'user-1' });

        authRepository.verifyToken('');

        expect(jwt.verify).toHaveBeenCalledWith('', JWT_SECRET);
      });

      it('should handle very long token', () => {
        const longToken = 'a'.repeat(10000);
        (jwt.verify as jest.Mock).mockReturnValue({ userId: 'user-1' });

        authRepository.verifyToken(longToken);

        expect(jwt.verify).toHaveBeenCalledWith(longToken, JWT_SECRET);
      });

      it('should handle token with special characters', () => {
        const specialToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test';
        (jwt.verify as jest.Mock).mockReturnValue({ userId: 'user-1' });

        authRepository.verifyToken(specialToken);

        expect(jwt.verify).toHaveBeenCalledWith(specialToken, JWT_SECRET);
      });
    });

    describe('Multiple calls', () => {
      it('should handle multiple valid tokens', () => {
        const payload1 = { userId: 'user-1', email: 'user1@example.com', createdAt: '2023-01-01' };
        const payload2 = { userId: 'user-2', email: 'user2@example.com', createdAt: '2023-01-02' };

        (jwt.verify as jest.Mock)
          .mockReturnValueOnce(payload1)
          .mockReturnValueOnce(payload2);

        const result1 = authRepository.verifyToken('token1');
        const result2 = authRepository.verifyToken('token2');

        expect(result1).toEqual(payload1);
        expect(result2).toEqual(payload2);
        expect(jwt.verify).toHaveBeenCalledTimes(2);
      });

      it('should handle mixed valid and invalid tokens', () => {
        const validPayload = { userId: 'user-1', email: 'user1@example.com', createdAt: '2023-01-01' };
        const invalidError: any = new Error('invalid token');
        invalidError.name = 'JsonWebTokenError';

        (jwt.verify as jest.Mock)
          .mockReturnValueOnce(validPayload)
          .mockImplementationOnce(() => { throw invalidError; });

        const consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();

        const result1 = authRepository.verifyToken('valid-token');
        const result2 = authRepository.verifyToken('invalid-token');

        expect(result1).toEqual(validPayload);
        expect(result2).toBeNull();

        consoleLogSpy.mockRestore();
      });
    });

    describe('Constructor', () => {
      it('should initialize with config', () => {
        const context = {
          config: {
            JWT_SECRET: 'my-secret',
          },
        };

        const repo = new AuthRepository(context);

        (jwt.verify as jest.Mock).mockReturnValue({ userId: 'test' });
        repo.verifyToken('test-token');

        expect(jwt.verify).toHaveBeenCalledWith('test-token', 'my-secret');
      });

      it('should store config reference', () => {
        const context = {
          config: {
            JWT_SECRET: 'stored-secret',
            OTHER_CONFIG: 'value',
          },
        };

        const repo = new AuthRepository(context);

        expect((repo as any)._config).toBe(context.config);
      });
    });
  });
});