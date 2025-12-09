import request from 'supertest';
import express from 'express';
import createUserRoutes from '../../../src/routes/users';
import { UserService } from '../../../src/services';
import { validateUserInput, validateRefreshTokenInput } from '../../../src/routes/validators';

jest.mock('../../../src/services');
jest.mock('../../../src/routes/validators', () => ({
  validateUserInput: jest.fn((req, res, next) => next()),
  validateRefreshTokenInput: jest.fn((req, res, next) => next()),
}));

describe('User Routes', () => {
  let app: express.Application;
  let mockUserService: jest.Mocked<UserService>;
  let mockContext: any;

  beforeEach(() => {
    app = express();
    app.use(express.json());

    mockUserService = {
      login: jest.fn(),
      refreshAccessToken: jest.fn(),
    } as any;

    (UserService as jest.MockedClass<typeof UserService>).mockImplementation(() => mockUserService);

    mockContext = {
      app,
      config: {},
      repositories: {
        authRepository: {},
        dataRepository: {},
      },
    };

    createUserRoutes(mockContext);
    jest.clearAllMocks();
  });

  describe('POST /login', () => {
    const validLoginPayload = {
      email: 'test@example.com',
    };

    describe('Successful login', () => {
      it('should return 200 and tokens on successful login', async () => {
        const mockResult = {
          accessToken: 'access-token-123',
          refreshToken: 'refresh-token-456',
        };

        mockUserService.login.mockResolvedValue(mockResult);

        const response = await request(app)
          .post('/login')
          .send(validLoginPayload)
          .expect(200);

        expect(response.body).toEqual(mockResult);
        expect(mockUserService.login).toHaveBeenCalledWith(validLoginPayload);
      });

      it('should call UserService.login with correct payload', async () => {
        mockUserService.login.mockResolvedValue({
          accessToken: 'token',
          refreshToken: 'refresh',
        });

        await request(app)
          .post('/login')
          .send(validLoginPayload)
          .expect(200);

        expect(mockUserService.login).toHaveBeenCalledTimes(1);
        expect(mockUserService.login).toHaveBeenCalledWith({
          email: 'test@example.com',
        });
      });

      it('should return access and refresh tokens', async () => {
        const mockTokens = {
          accessToken: 'access-token',
          refreshToken: 'refresh-token',
        };

        mockUserService.login.mockResolvedValue(mockTokens);

        const response = await request(app)
          .post('/login')
          .send(validLoginPayload)
          .expect(200);

        expect(response.body.accessToken).toBe('access-token');
        expect(response.body.refreshToken).toBe('refresh-token');
      });

      it('should call validateUserInput middleware', async () => {
        mockUserService.login.mockResolvedValue({
          accessToken: 'token',
          refreshToken: 'refresh',
        });

        await request(app)
          .post('/login')
          .send(validLoginPayload);

        expect(validateUserInput).toHaveBeenCalled();
      });
    });

    describe('Login failures', () => {
      it('should return 500 on service error', async () => {
        mockUserService.login.mockRejectedValue(new Error('Database error'));

        const response = await request(app)
          .post('/login')
          .send(validLoginPayload)
          .expect(500);

        expect(response.body).toEqual({
          errorCode: 'INTERNAL_SERVER_ERROR',
          errorMessage: 'Internal server error',
        });
      });

      it('should handle authentication failures', async () => {
        mockUserService.login.mockRejectedValue(new Error('Invalid credentials'));

        const response = await request(app)
          .post('/login')
          .send(validLoginPayload)
          .expect(500);

        expect(response.body.errorCode).toBe('INTERNAL_SERVER_ERROR');
      });

      it('should log error when login fails', async () => {
        const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
        const error = new Error('Login failed');

        mockUserService.login.mockRejectedValue(error);

        await request(app)
          .post('/login')
          .send(validLoginPayload)
          .expect(500);

        expect(consoleErrorSpy).toHaveBeenCalledWith('Error fetching user:', error);

        consoleErrorSpy.mockRestore();
      });

      it('should handle network errors', async () => {
        mockUserService.login.mockRejectedValue(new Error('Network timeout'));

        const response = await request(app)
          .post('/login')
          .send(validLoginPayload)
          .expect(500);

        expect(response.body.errorCode).toBe('INTERNAL_SERVER_ERROR');
      });

      it('should handle validation errors from service', async () => {
        mockUserService.login.mockRejectedValue(new Error('Validation failed'));

        await request(app)
          .post('/login')
          .send(validLoginPayload)
          .expect(500);
      });
    });

    describe('Edge cases', () => {
      it('should handle different email formats', async () => {
        mockUserService.login.mockResolvedValue({
          accessToken: 'token',
          refreshToken: 'refresh',
        });

        await request(app)
          .post('/login')
          .send({ email: 'user+tag@example.com' })
          .expect(200);

        expect(mockUserService.login).toHaveBeenCalledWith({
          email: 'user+tag@example.com',
        });
      });

      it('should handle long email addresses', async () => {
        const longEmail = 'a'.repeat(50) + '@example.com';
        mockUserService.login.mockResolvedValue({
          accessToken: 'token',
          refreshToken: 'refresh',
        });

        await request(app)
          .post('/login')
          .send({ email: longEmail })
          .expect(200);
      });

      it('should handle extra fields in payload', async () => {
        mockUserService.login.mockResolvedValue({
          accessToken: 'token',
          refreshToken: 'refresh',
        });

        await request(app)
          .post('/login')
          .send({
            email: 'test@example.com',
            extraField: 'ignored',
          })
          .expect(200);
      });
    });
  });

  describe('POST /token/refresh', () => {
    const validRefreshPayload = {
      refreshToken: 'valid-refresh-token',
    };

    describe('Successful token refresh', () => {
      it('should return 200 and new tokens on successful refresh', async () => {
        const mockTokens = {
          accessToken: 'new-access-token',
          refreshToken: 'new-refresh-token',
        };

        mockUserService.refreshAccessToken.mockResolvedValue(mockTokens);

        const response = await request(app)
          .post('/token/refresh')
          .send(validRefreshPayload)
          .expect(200);

        expect(response.body).toEqual(mockTokens);
        expect(mockUserService.refreshAccessToken).toHaveBeenCalledWith('valid-refresh-token');
      });

      it('should call UserService.refreshAccessToken with correct token', async () => {
        mockUserService.refreshAccessToken.mockResolvedValue({
          accessToken: 'token',
          refreshToken: 'refresh',
        });

        await request(app)
          .post('/token/refresh')
          .send(validRefreshPayload)
          .expect(200);

        expect(mockUserService.refreshAccessToken).toHaveBeenCalledTimes(1);
        expect(mockUserService.refreshAccessToken).toHaveBeenCalledWith('valid-refresh-token');
      });

      it('should return both access and refresh tokens', async () => {
        const mockTokens = {
          accessToken: 'access-123',
          refreshToken: 'refresh-456',
        };

        mockUserService.refreshAccessToken.mockResolvedValue(mockTokens);

        const response = await request(app)
          .post('/token/refresh')
          .send(validRefreshPayload)
          .expect(200);

        expect(response.body.accessToken).toBe('access-123');
        expect(response.body.refreshToken).toBe('refresh-456');
      });

      it('should call validateRefreshTokenInput middleware', async () => {
        mockUserService.refreshAccessToken.mockResolvedValue({
          accessToken: 'token',
          refreshToken: 'refresh',
        });

        await request(app)
          .post('/token/refresh')
          .send(validRefreshPayload);

        expect(validateRefreshTokenInput).toHaveBeenCalled();
      });
    });

    describe('Token refresh failures', () => {
      it('should return 401 if refresh token is invalid', async () => {
        mockUserService.refreshAccessToken.mockResolvedValue(null);

        const response = await request(app)
          .post('/token/refresh')
          .send(validRefreshPayload)
          .expect(401);

        expect(response.body).toEqual({
          errorCode: 'UNAUTHORIZED',
          errorMessage: 'Invalid refresh token',
        });
      });

      it('should return 401 if refresh token has been used', async () => {
        mockUserService.refreshAccessToken.mockResolvedValue(null);

        const response = await request(app)
          .post('/token/refresh')
          .send({ refreshToken: 'used-token' })
          .expect(401);

        expect(response.body.errorCode).toBe('UNAUTHORIZED');
      });

      it('should return 401 if refresh token is expired', async () => {
        mockUserService.refreshAccessToken.mockResolvedValue(null);

        const response = await request(app)
          .post('/token/refresh')
          .send({ refreshToken: 'expired-token' })
          .expect(401);

        expect(response.body.errorMessage).toBe('Invalid refresh token');
      });

      it('should return 500 on service error', async () => {
        mockUserService.refreshAccessToken.mockRejectedValue(new Error('Database error'));

        const response = await request(app)
          .post('/token/refresh')
          .send(validRefreshPayload)
          .expect(500);

        expect(response.body).toEqual({
          errorCode: 'INTERNAL_SERVER_ERROR',
          errorMessage: 'Internal server error',
        });
      });

      it('should log error when refresh fails', async () => {
        const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
        const error = new Error('Refresh failed');

        mockUserService.refreshAccessToken.mockRejectedValue(error);

        await request(app)
          .post('/token/refresh')
          .send(validRefreshPayload)
          .expect(500);

        expect(consoleErrorSpy).toHaveBeenCalledWith('Error refreshing token:', error);

        consoleErrorSpy.mockRestore();
      });

      it('should handle network timeout errors', async () => {
        mockUserService.refreshAccessToken.mockRejectedValue(new Error('Network timeout'));

        const response = await request(app)
          .post('/token/refresh')
          .send(validRefreshPayload)
          .expect(500);

        expect(response.body.errorCode).toBe('INTERNAL_SERVER_ERROR');
      });
    });

    describe('Edge cases', () => {
      it('should handle very long refresh tokens', async () => {
        const longToken = 'a'.repeat(1000);
        mockUserService.refreshAccessToken.mockResolvedValue({
          accessToken: 'token',
          refreshToken: 'refresh',
        });

        await request(app)
          .post('/token/refresh')
          .send({ refreshToken: longToken })
          .expect(200);

        expect(mockUserService.refreshAccessToken).toHaveBeenCalledWith(longToken);
      });

      it('should handle JWT format tokens', async () => {
        const jwtToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test';
        mockUserService.refreshAccessToken.mockResolvedValue({
          accessToken: 'new-access',
          refreshToken: 'new-refresh',
        });

        await request(app)
          .post('/token/refresh')
          .send({ refreshToken: jwtToken })
          .expect(200);
      });

      it('should handle null response correctly', async () => {
        mockUserService.refreshAccessToken.mockResolvedValue(null);

        const response = await request(app)
          .post('/token/refresh')
          .send(validRefreshPayload)
          .expect(401);

        expect(response.body.errorCode).toBe('UNAUTHORIZED');
      });

      it('should handle undefined response correctly', async () => {
        mockUserService.refreshAccessToken.mockResolvedValue(undefined as any);

        const response = await request(app)
          .post('/token/refresh')
          .send(validRefreshPayload)
          .expect(401);

        expect(response.body.errorCode).toBe('UNAUTHORIZED');
      });
    });
  });

  describe('Route initialization', () => {
    it('should create UserService with context', () => {
      // Clear previous calls
      jest.clearAllMocks();
      
      // Create new context and routes
      const newContext = {
        app: express(),
        config: {},
        repositories: {
          authRepository: {},
          dataRepository: {},
        },
      };
      
      createUserRoutes(newContext);
      
      expect(UserService).toHaveBeenCalledWith(newContext);
    });

    it('should register login route', async () => {
      mockUserService.login.mockResolvedValue({
        accessToken: 'token',
        refreshToken: 'refresh',
      });

      await request(app)
        .post('/login')
        .send({ email: 'test@example.com' })
        .expect(200);
    });

    it('should register token refresh route', async () => {
      mockUserService.refreshAccessToken.mockResolvedValue({
        accessToken: 'token',
        refreshToken: 'refresh',
      });

      await request(app)
        .post('/token/refresh')
        .send({ refreshToken: 'token' })
        .expect(200);
    });
  });

  describe('Multiple requests', () => {
    it('should handle multiple login requests', async () => {
      mockUserService.login.mockResolvedValue({
        accessToken: 'token',
        refreshToken: 'refresh',
      });

      await request(app).post('/login').send({ email: 'user1@example.com' });
      await request(app).post('/login').send({ email: 'user2@example.com' });

      expect(mockUserService.login).toHaveBeenCalledTimes(2);
    });

    it('should handle multiple token refresh requests', async () => {
      mockUserService.refreshAccessToken.mockResolvedValue({
        accessToken: 'token',
        refreshToken: 'refresh',
      });

      await request(app).post('/token/refresh').send({ refreshToken: 'token1' });
      await request(app).post('/token/refresh').send({ refreshToken: 'token2' });

      expect(mockUserService.refreshAccessToken).toHaveBeenCalledTimes(2);
    });
  });
});