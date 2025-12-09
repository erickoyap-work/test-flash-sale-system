import request from 'supertest';
import express from 'express';
import { authMiddleware } from '../../../src/routes/middlewares/auth';
import { ERRORS } from '../../../src/const/errors';

describe('authMiddleware', () => {
  let app: express.Application;
  let mockAuthRepository: any;
  let context: any;

  beforeEach(() => {
    app = express();
    app.use(express.json());

    mockAuthRepository = {
      verifyToken: jest.fn(),
    };

    context = {
      repositories: {
        authRepository: mockAuthRepository,
      },
    };

    app.use(authMiddleware(context));
    
    app.get('/protected', (req, res) => {
      res.status(200).json({ 
        success: true,
        user: req.user 
      });
    });

    jest.clearAllMocks();
  });

  describe('Successful authentication', () => {
    it('should allow request with valid token', async () => {
      const mockDecoded = {
        userId: 'user-123',
        email: 'test@example.com',
      };

      mockAuthRepository.verifyToken.mockResolvedValue(mockDecoded);

      const response = await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.user).toEqual({
        id: 'user-123',
        email: 'test@example.com',
      });
      expect(mockAuthRepository.verifyToken).toHaveBeenCalledWith('valid-token');
    });

    it('should attach user to request object', async () => {
      const mockDecoded = {
        userId: 'user-456',
        email: 'another@example.com',
      };

      mockAuthRepository.verifyToken.mockResolvedValue(mockDecoded);

      const response = await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer another-token')
        .expect(200);

      expect(response.body.user.id).toBe('user-456');
      expect(response.body.user.email).toBe('another@example.com');
    });

    it('should handle token without Bearer prefix', async () => {
      const mockDecoded = {
        userId: 'user-789',
        email: 'user@example.com',
      };

      mockAuthRepository.verifyToken.mockResolvedValue(mockDecoded);

      const response = await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer token-without-prefix')
        .expect(200);

      expect(mockAuthRepository.verifyToken).toHaveBeenCalledWith('token-without-prefix');
    });
  });

  describe('Missing token', () => {
    it('should return 401 if Authorization header is missing', async () => {
      const response = await request(app)
        .get('/protected')
        .expect(401);

      expect(response.body).toEqual({
        errorCode: ERRORS.UNAUTHORIZED.errorCode,
        errorMessage: ERRORS.UNAUTHORIZED.errorMessage,
      });
      expect(mockAuthRepository.verifyToken).not.toHaveBeenCalled();
    });

    it('should return 401 if Authorization header is empty', async () => {
      const response = await request(app)
        .get('/protected')
        .set('Authorization', '')
        .expect(401);

      expect(response.body.errorCode).toBe(ERRORS.UNAUTHORIZED.errorCode);
      expect(mockAuthRepository.verifyToken).not.toHaveBeenCalled();
    });

    it('should return 401 if only Bearer is provided', async () => {
      const response = await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer ')
        .expect(401);

      expect(response.body.errorCode).toBe(ERRORS.INVALID_TOKEN.errorCode);
    });
  });

  describe('Invalid token', () => {
    it('should return 401 if token verification returns null', async () => {
      mockAuthRepository.verifyToken.mockResolvedValue(null);

      const response = await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body).toEqual({
        errorCode: ERRORS.INVALID_TOKEN.errorCode,
        errorMessage: ERRORS.INVALID_TOKEN.errorMessage,
      });
      expect(mockAuthRepository.verifyToken).toHaveBeenCalledWith('invalid-token');
    });

    it('should return 401 if token verification returns undefined', async () => {
      mockAuthRepository.verifyToken.mockResolvedValue(undefined);

      const response = await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer undefined-token')
        .expect(401);

      expect(response.body.errorCode).toBe(ERRORS.INVALID_TOKEN.errorCode);
    });

    it('should return 401 if token verification returns false', async () => {
      mockAuthRepository.verifyToken.mockResolvedValue(false);

      const response = await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer false-token')
        .expect(401);

      expect(response.body.errorCode).toBe(ERRORS.INVALID_TOKEN.errorCode);
    });
  });

  describe('Token verification errors', () => {
    it('should return 401 if token verification throws an error', async () => {
      mockAuthRepository.verifyToken.mockRejectedValue(new Error('Token expired'));

      const response = await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer expired-token')
        .expect(401);

      expect(response.body).toEqual({
        errorCode: ERRORS.AUTHENTICATION_FAILED.errorCode,
        errorMessage: ERRORS.AUTHENTICATION_FAILED.errorMessage,
      });
    });

    it('should handle JWT verification errors', async () => {
      const jwtError = new Error('jwt malformed');
      mockAuthRepository.verifyToken.mockRejectedValue(jwtError);

      const response = await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer malformed-token')
        .expect(401);

      expect(response.body.errorCode).toBe(ERRORS.AUTHENTICATION_FAILED.errorCode);
    });

    it('should handle network errors', async () => {
      mockAuthRepository.verifyToken.mockRejectedValue(new Error('Network error'));

      const response = await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer token')
        .expect(401);

      expect(response.body.errorCode).toBe(ERRORS.AUTHENTICATION_FAILED.errorCode);
    });
  });

  describe('Different token formats', () => {
    it('should handle token with special characters', async () => {
      const mockDecoded = {
        userId: 'user-special',
        email: 'special@example.com',
      };

      mockAuthRepository.verifyToken.mockResolvedValue(mockDecoded);

      await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test')
        .expect(200);

      expect(mockAuthRepository.verifyToken).toHaveBeenCalledWith('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test');
    });

    it('should handle very long tokens', async () => {
      const longToken = 'a'.repeat(1000);
      const mockDecoded = {
        userId: 'user-long',
        email: 'long@example.com',
      };

      mockAuthRepository.verifyToken.mockResolvedValue(mockDecoded);

      await request(app)
        .get('/protected')
        .set('Authorization', `Bearer ${longToken}`)
        .expect(200);

      expect(mockAuthRepository.verifyToken).toHaveBeenCalledWith(longToken);
    });
  });

  describe('User object structure', () => {
    it('should include both userId and email in user object', async () => {
      const mockDecoded = {
        userId: 'user-complete',
        email: 'complete@example.com',
      };

      mockAuthRepository.verifyToken.mockResolvedValue(mockDecoded);

      const response = await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer complete-token')
        .expect(200);

      expect(response.body.user).toHaveProperty('id');
      expect(response.body.user).toHaveProperty('email');
      expect(Object.keys(response.body.user)).toEqual(['id', 'email']);
    });

    it('should map userId to id in user object', async () => {
      const mockDecoded = {
        userId: 'mapped-user',
        email: 'mapped@example.com',
      };

      mockAuthRepository.verifyToken.mockResolvedValue(mockDecoded);

      const response = await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer mapping-token')
        .expect(200);

      expect(response.body.user.id).toBe('mapped-user');
      expect(response.body.user).not.toHaveProperty('userId');
    });
  });

  describe('Error response structure', () => {
    it('should return correct error structure for unauthorized', async () => {
      const response = await request(app)
        .get('/protected')
        .expect(401);

      expect(response.body).toHaveProperty('errorCode');
      expect(response.body).toHaveProperty('errorMessage');
      expect(Object.keys(response.body).sort()).toEqual(['errorCode', 'errorMessage']);
    });

    it('should return correct error structure for invalid token', async () => {
      mockAuthRepository.verifyToken.mockResolvedValue(null);

      const response = await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer invalid')
        .expect(401);

      expect(response.body).toHaveProperty('errorCode');
      expect(response.body).toHaveProperty('errorMessage');
    });

    it('should return correct error structure for authentication failed', async () => {
      mockAuthRepository.verifyToken.mockRejectedValue(new Error('Error'));

      const response = await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer error-token')
        .expect(401);

      expect(response.body).toHaveProperty('errorCode');
      expect(response.body).toHaveProperty('errorMessage');
    });
  });

  describe('Multiple requests', () => {
    it('should handle multiple valid requests', async () => {
      const mockDecoded1 = { userId: 'user-1', email: 'user1@example.com' };
      const mockDecoded2 = { userId: 'user-2', email: 'user2@example.com' };

      mockAuthRepository.verifyToken
        .mockResolvedValueOnce(mockDecoded1)
        .mockResolvedValueOnce(mockDecoded2);

      await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer token1')
        .expect(200);

      await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer token2')
        .expect(200);

      expect(mockAuthRepository.verifyToken).toHaveBeenCalledTimes(2);
    });

    it('should handle mixed valid and invalid requests', async () => {
      mockAuthRepository.verifyToken
        .mockResolvedValueOnce({ userId: 'user-1', email: 'user1@example.com' })
        .mockResolvedValueOnce(null);

      await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      await request(app)
        .get('/protected')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });
  });
});