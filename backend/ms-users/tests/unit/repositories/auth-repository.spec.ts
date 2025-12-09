import jwt from 'jsonwebtoken';
import { AuthRepository, JwtPayload } from '../../../src/repositories/auth';
import { DataRepository } from '../../../src/repositories/data';
import { COLLECTION_TOKEN_USED } from '../../../src/const/users';

jest.mock('jsonwebtoken');
jest.mock('../../../src/repositories/data');

describe('AuthRepository', () => {
  let authRepository: AuthRepository;
  let mockDataRepository: jest.Mocked<DataRepository>;
  let mockContext: any;

  const JWT_SECRET = 'test-secret';
  const JWT_REFRESH_SECRET = 'test-refresh-secret';
  const JWT_EXPIRES_IN = '15m';
  const JWT_REFRESH_EXPIRES_IN = '7d';

  beforeEach(() => {
    mockDataRepository = {
      setCollection: jest.fn(),
      create: jest.fn(),
      findOne: jest.fn(),
      findAll: jest.fn(),
      findById: jest.fn(),
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      abortTransaction: jest.fn(),
    } as any;

    mockContext = {
      config: {
        JWT_SECRET,
        JWT_REFRESH_SECRET,
        JWT_EXPIRES_IN,
        JWT_REFRESH_EXPIRES_IN,
      },
      dataRepository: mockDataRepository,
    };

    authRepository = new AuthRepository(mockContext);
    jest.clearAllMocks();
  });

  describe('generateToken', () => {
    it('should generate access token with correct payload', async () => {
      const payload: JwtPayload = {
        userId: 'user-123',
        email: 'test@example.com',
        createdAt: '2023-01-01T00:00:00.000Z',
      };

      const mockToken = 'generated-access-token';
      (jwt.sign as jest.Mock).mockReturnValue(mockToken);

      const result = await authRepository.generateToken(payload);

      expect(result).toBe(mockToken);
      expect(jwt.sign).toHaveBeenCalledWith(payload, JWT_SECRET, {
        expiresIn: JWT_EXPIRES_IN,
      });
    });

    it('should generate token with all payload fields', async () => {
      const payload: JwtPayload = {
        userId: 'user-456',
        email: 'another@example.com',
        createdAt: '2023-06-15T12:30:00.000Z',
      };

      (jwt.sign as jest.Mock).mockReturnValue('token');

      await authRepository.generateToken(payload);

      expect(jwt.sign).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'user-456',
          email: 'another@example.com',
          createdAt: '2023-06-15T12:30:00.000Z',
        }),
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
      );
    });

    it('should use JWT_SECRET from config', async () => {
      const payload: JwtPayload = {
        userId: 'user-1',
        email: 'user@test.com',
        createdAt: new Date().toISOString(),
      };

      (jwt.sign as jest.Mock).mockReturnValue('token');

      await authRepository.generateToken(payload);

      expect(jwt.sign).toHaveBeenCalledWith(
        expect.any(Object),
        JWT_SECRET,
        expect.any(Object)
      );
    });

    it('should use JWT_EXPIRES_IN from config', async () => {
      const payload: JwtPayload = {
        userId: 'user-1',
        email: 'user@test.com',
        createdAt: new Date().toISOString(),
      };

      (jwt.sign as jest.Mock).mockReturnValue('token');

      await authRepository.generateToken(payload);

      expect(jwt.sign).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(String),
        { expiresIn: JWT_EXPIRES_IN }
      );
    });

    it('should return string token', async () => {
      const payload: JwtPayload = {
        userId: 'user-1',
        email: 'user@test.com',
        createdAt: new Date().toISOString(),
      };

      const mockToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test';
      (jwt.sign as jest.Mock).mockReturnValue(mockToken);

      const result = await authRepository.generateToken(payload);

      expect(typeof result).toBe('string');
      expect(result).toBe(mockToken);
    });
  });

  describe('verifyToken', () => {
    it('should verify valid token and return payload', () => {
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

    it('should return null for invalid token', () => {
      (jwt.verify as jest.Mock).mockImplementation(() => {
        throw new Error('invalid token');
      });

      const result = authRepository.verifyToken('invalid-token');

      expect(result).toBeNull();
    });

    it('should return null for expired token', () => {
      (jwt.verify as jest.Mock).mockImplementation(() => {
        const error: any = new Error('jwt expired');
        error.name = 'TokenExpiredError';
        throw error;
      });

      const result = authRepository.verifyToken('expired-token');

      expect(result).toBeNull();
    });

    it('should return null for malformed token', () => {
      (jwt.verify as jest.Mock).mockImplementation(() => {
        const error: any = new Error('jwt malformed');
        error.name = 'JsonWebTokenError';
        throw error;
      });

      const result = authRepository.verifyToken('malformed-token');

      expect(result).toBeNull();
    });

    it('should use JWT_SECRET for verification', () => {
      (jwt.verify as jest.Mock).mockReturnValue({});

      authRepository.verifyToken('token');

      expect(jwt.verify).toHaveBeenCalledWith('token', JWT_SECRET);
    });

    it('should handle verification errors gracefully', () => {
      (jwt.verify as jest.Mock).mockImplementation(() => {
        throw new Error('Network error');
      });

      const result = authRepository.verifyToken('error-token');

      expect(result).toBeNull();
    });
  });

  describe('generateRefreshToken', () => {
    it('should generate refresh token with correct payload', async () => {
      const payload: JwtPayload = {
        userId: 'user-123',
        email: 'test@example.com',
        createdAt: '2023-01-01T00:00:00.000Z',
      };

      const mockRefreshToken = 'generated-refresh-token';
      (jwt.sign as jest.Mock).mockReturnValue(mockRefreshToken);

      const result = await authRepository.generateRefreshToken(payload);

      expect(result).toBe(mockRefreshToken);
      expect(jwt.sign).toHaveBeenCalledWith(payload, JWT_REFRESH_SECRET, {
        expiresIn: JWT_REFRESH_EXPIRES_IN,
      });
    });

    it('should use JWT_REFRESH_SECRET from config', async () => {
      const payload: JwtPayload = {
        userId: 'user-1',
        email: 'user@test.com',
        createdAt: new Date().toISOString(),
      };

      (jwt.sign as jest.Mock).mockReturnValue('refresh-token');

      await authRepository.generateRefreshToken(payload);

      expect(jwt.sign).toHaveBeenCalledWith(
        expect.any(Object),
        JWT_REFRESH_SECRET,
        expect.any(Object)
      );
    });

    it('should use JWT_REFRESH_EXPIRES_IN from config', async () => {
      const payload: JwtPayload = {
        userId: 'user-1',
        email: 'user@test.com',
        createdAt: new Date().toISOString(),
      };

      (jwt.sign as jest.Mock).mockReturnValue('refresh-token');

      await authRepository.generateRefreshToken(payload);

      expect(jwt.sign).toHaveBeenCalledWith(
        expect.any(Object),
        expect.any(String),
        { expiresIn: JWT_REFRESH_EXPIRES_IN }
      );
    });

    it('should return string refresh token', async () => {
      const payload: JwtPayload = {
        userId: 'user-1',
        email: 'user@test.com',
        createdAt: new Date().toISOString(),
      };

      const mockToken = 'refresh-token-string';
      (jwt.sign as jest.Mock).mockReturnValue(mockToken);

      const result = await authRepository.generateRefreshToken(payload);

      expect(typeof result).toBe('string');
      expect(result).toBe(mockToken);
    });
  });

  describe('verifyRefreshToken', () => {
    it('should verify valid refresh token and return payload', () => {
      const mockPayload = {
        userId: 'user-123',
        email: 'test@example.com',
        createdAt: '2023-01-01T00:00:00.000Z',
      };

      (jwt.verify as jest.Mock).mockReturnValue(mockPayload);

      const result = authRepository.verifyRefreshToken('valid-refresh-token');

      expect(result).toEqual(mockPayload);
      expect(jwt.verify).toHaveBeenCalledWith('valid-refresh-token', JWT_REFRESH_SECRET);
    });

    it('should return null for invalid refresh token', () => {
      (jwt.verify as jest.Mock).mockImplementation(() => {
        throw new Error('invalid token');
      });

      const result = authRepository.verifyRefreshToken('invalid-refresh-token');

      expect(result).toBeNull();
    });

    it('should return null for expired refresh token', () => {
      (jwt.verify as jest.Mock).mockImplementation(() => {
        const error: any = new Error('jwt expired');
        error.name = 'TokenExpiredError';
        throw error;
      });

      const result = authRepository.verifyRefreshToken('expired-refresh-token');

      expect(result).toBeNull();
    });

    it('should use JWT_REFRESH_SECRET for verification', () => {
      (jwt.verify as jest.Mock).mockReturnValue({});

      authRepository.verifyRefreshToken('token');

      expect(jwt.verify).toHaveBeenCalledWith('token', JWT_REFRESH_SECRET);
    });
  });

  describe('refreshAccessToken', () => {
    const validRefreshToken = 'valid-refresh-token';
    const mockDecodedToken = {
      userId: 'user-123',
      email: 'test@example.com',
      exp: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60, // 7 days from now
    };

    beforeEach(() => {
      (jwt.decode as jest.Mock).mockReturnValue(mockDecodedToken);
    });

    it('should return null if refresh token has already been used', async () => {
      mockDataRepository.findOne.mockResolvedValue({ token: validRefreshToken });

      const result = await authRepository.refreshAccessToken(validRefreshToken);

      expect(result).toBeNull();
      expect(mockDataRepository.setCollection).toHaveBeenCalledWith(COLLECTION_TOKEN_USED);
      expect(mockDataRepository.findOne).toHaveBeenCalledWith({ token: validRefreshToken });
    });

    it('should return null if refresh token is invalid', async () => {
      mockDataRepository.findOne.mockResolvedValue(null);
      (jwt.verify as jest.Mock).mockImplementation(() => {
        throw new Error('invalid token');
      });

      const result = await authRepository.refreshAccessToken('invalid-token');

      expect(result).toBeNull();
    });

    it('should generate new tokens if refresh token is valid and unused', async () => {
      mockDataRepository.findOne.mockResolvedValue(null);
      (jwt.verify as jest.Mock).mockReturnValue({
        userId: 'user-123',
        email: 'test@example.com',
      });
      (jwt.sign as jest.Mock)
        .mockReturnValueOnce('new-access-token')
        .mockReturnValueOnce('new-refresh-token');

      const result = await authRepository.refreshAccessToken(validRefreshToken);

      expect(result).toEqual({
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token',
      });
    });

    it('should save used token to database', async () => {
      mockDataRepository.findOne.mockResolvedValue(null);
      (jwt.verify as jest.Mock).mockReturnValue({
        userId: 'user-123',
        email: 'test@example.com',
      });
      (jwt.sign as jest.Mock)
        .mockReturnValueOnce('new-access-token')
        .mockReturnValueOnce('new-refresh-token');

      await authRepository.refreshAccessToken(validRefreshToken);

      expect(mockDataRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          token: validRefreshToken,
          usedAt: expect.any(String),
          expiresAt: expect.any(String),
        })
      );
    });

    it('should decode token to get expiration time', async () => {
      mockDataRepository.findOne.mockResolvedValue(null);
      (jwt.verify as jest.Mock).mockReturnValue({
        userId: 'user-123',
        email: 'test@example.com',
      });
      (jwt.sign as jest.Mock).mockReturnValue('token');

      await authRepository.refreshAccessToken(validRefreshToken);

      expect(jwt.decode).toHaveBeenCalledWith(validRefreshToken);
    });

    it('should generate new tokens with updated timestamp', async () => {
      const now = new Date('2023-01-15T12:00:00.000Z');
      jest.spyOn(global, 'Date').mockImplementation(() => now as any);

      mockDataRepository.findOne.mockResolvedValue(null);
      (jwt.verify as jest.Mock).mockReturnValue({
        userId: 'user-123',
        email: 'test@example.com',
        createdAt: '2023-01-01T00:00:00.000Z',
      });
      (jwt.sign as jest.Mock).mockReturnValue('token');

      await authRepository.refreshAccessToken(validRefreshToken);

      expect(jwt.sign).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'user-123',
          email: 'test@example.com',
          createdAt: now.toISOString(),
        }),
        expect.any(String),
        expect.any(Object)
      );

      jest.restoreAllMocks();
    });

    it('should generate both access and refresh tokens in parallel', async () => {
      mockDataRepository.findOne.mockResolvedValue(null);
      (jwt.verify as jest.Mock).mockReturnValue({
        userId: 'user-123',
        email: 'test@example.com',
      });
      (jwt.sign as jest.Mock)
        .mockReturnValueOnce('access-token')
        .mockReturnValueOnce('refresh-token');

      await authRepository.refreshAccessToken(validRefreshToken);

      expect(jwt.sign).toHaveBeenCalledTimes(2);
    });

    it('should set correct collection before checking token', async () => {
      mockDataRepository.findOne.mockResolvedValue(null);
      (jwt.verify as jest.Mock).mockReturnValue({ userId: 'user-123', email: 'test@example.com' });
      (jwt.sign as jest.Mock).mockReturnValue('token');

      await authRepository.refreshAccessToken(validRefreshToken);

      const setCollectionCalls = mockDataRepository.setCollection.mock.calls;
      const findOneCalls = mockDataRepository.findOne.mock.calls;
      
      expect(setCollectionCalls[0]).toEqual([COLLECTION_TOKEN_USED]);
      expect(mockDataRepository.setCollection).toHaveBeenCalledWith(COLLECTION_TOKEN_USED);
    });

    it('should calculate correct expiration date from decoded token', async () => {
      const expTimestamp = 1704067200; // Some future timestamp
      (jwt.decode as jest.Mock).mockReturnValue({
        userId: 'user-123',
        email: 'test@example.com',
        exp: expTimestamp,
      });

      mockDataRepository.findOne.mockResolvedValue(null);
      (jwt.verify as jest.Mock).mockReturnValue({ userId: 'user-123', email: 'test@example.com' });
      (jwt.sign as jest.Mock).mockReturnValue('token');

      await authRepository.refreshAccessToken(validRefreshToken);

      const expectedExpiresAt = new Date(expTimestamp * 1000).toISOString();
      expect(mockDataRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          expiresAt: expectedExpiresAt,
        })
      );
    });

    it('should preserve userId and email in new tokens', async () => {
      mockDataRepository.findOne.mockResolvedValue(null);
      (jwt.verify as jest.Mock).mockReturnValue({
        userId: 'user-456',
        email: 'another@example.com',
      });
      (jwt.sign as jest.Mock).mockReturnValue('token');

      await authRepository.refreshAccessToken(validRefreshToken);

      expect(jwt.sign).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'user-456',
          email: 'another@example.com',
        }),
        expect.any(String),
        expect.any(Object)
      );
    });

    it('should handle token rotation correctly', async () => {
      // First use - should succeed
      mockDataRepository.findOne.mockResolvedValueOnce(null);
      (jwt.verify as jest.Mock).mockReturnValue({ userId: 'user-123', email: 'test@example.com' });
      (jwt.sign as jest.Mock).mockReturnValue('new-token');

      const firstResult = await authRepository.refreshAccessToken(validRefreshToken);
      expect(firstResult).not.toBeNull();

      // Second use - should fail (token already used)
      mockDataRepository.findOne.mockResolvedValueOnce({ token: validRefreshToken });

      const secondResult = await authRepository.refreshAccessToken(validRefreshToken);
      expect(secondResult).toBeNull();
    });
  });

  describe('Constructor', () => {
    it('should initialize with config and data repository', () => {
      const repo = new AuthRepository(mockContext);

      expect((repo as any)._config).toBe(mockContext.config);
      expect((repo as any)._dataRepository).toBe(mockContext.dataRepository);
    });

    it('should store config reference', () => {
      expect((authRepository as any)._config).toBe(mockContext.config);
    });

    it('should store data repository reference', () => {
      expect((authRepository as any)._dataRepository).toBe(mockDataRepository);
    });
  });

  describe('Integration scenarios', () => {
    it('should handle complete token lifecycle', async () => {
      const payload: JwtPayload = {
        userId: 'user-123',
        email: 'test@example.com',
        createdAt: new Date().toISOString(),
      };

      // Generate tokens
      (jwt.sign as jest.Mock)
        .mockReturnValueOnce('access-token')
        .mockReturnValueOnce('refresh-token');

      const accessToken = await authRepository.generateToken(payload);
      const refreshToken = await authRepository.generateRefreshToken(payload);

      expect(accessToken).toBe('access-token');
      expect(refreshToken).toBe('refresh-token');

      // Verify tokens
      (jwt.verify as jest.Mock).mockReturnValue(payload);

      const verifiedAccess = authRepository.verifyToken(accessToken);
      const verifiedRefresh = authRepository.verifyRefreshToken(refreshToken);

      expect(verifiedAccess).toEqual(payload);
      expect(verifiedRefresh).toEqual(payload);
    });

    it('should handle token refresh workflow', async () => {
      const originalPayload = {
        userId: 'user-123',
        email: 'test@example.com',
      };

      // Token not used yet
      mockDataRepository.findOne.mockResolvedValue(null);
      (jwt.verify as jest.Mock).mockReturnValue(originalPayload);
      (jwt.sign as jest.Mock)
        .mockReturnValueOnce('new-access')
        .mockReturnValueOnce('new-refresh');

      const result = await authRepository.refreshAccessToken('old-refresh-token');

      expect(result).toEqual({
        accessToken: 'new-access',
        refreshToken: 'new-refresh',
      });

      expect(mockDataRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          token: 'old-refresh-token',
        })
      );
    });
  });
});