import UserService from '../../../src/services/users';
import { COLLECTION_USERS } from '../../../src/const/users';
import { AuthRepository } from '../../../src/repositories/auth';
import { DataRepository } from '../../../src/repositories/data';

// Mock crypto
global.crypto = {
  randomUUID: jest.fn(() => 'mocked-uuid-123'),
} as any;

describe('UserService', () => {
  let userService: UserService;
  let mockDataRepository: jest.Mocked<DataRepository>;
  let mockAuthRepository: jest.Mocked<AuthRepository>;
  let mockContext: any;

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

    mockAuthRepository = {
      generateToken: jest.fn(),
      generateRefreshToken: jest.fn(),
      verifyToken: jest.fn(),
      verifyRefreshToken: jest.fn(),
      refreshAccessToken: jest.fn(),
    } as any;

    mockContext = {
      repositories: {
        dataRepository: mockDataRepository,
        authRepository: mockAuthRepository,
      },
    };

    userService = new UserService(mockContext);
    jest.clearAllMocks();
  });

  describe('Constructor', () => {
    it('should initialize with repositories from context', () => {
      expect((userService as any)._dataRepository).toBe(mockDataRepository);
      expect((userService as any)._authRepository).toBe(mockAuthRepository);
    });

    it('should store data repository reference', () => {
      expect((userService as any)._dataRepository).toBeDefined();
    });

    it('should store auth repository reference', () => {
      expect((userService as any)._authRepository).toBeDefined();
    });
  });

  describe('login', () => {
    const mockEmail = 'test@example.com';
    const loginRequest = { email: mockEmail };

    describe('Existing user login', () => {
      it('should login existing user and return tokens', async () => {
        const existingUser = {
          userId: 'existing-user-id',
          email: mockEmail,
          createdAt: new Date('2023-01-01'),
        };

        mockDataRepository.findOne.mockResolvedValue(existingUser);
        mockAuthRepository.generateToken.mockResolvedValue('access-token-123');
        mockAuthRepository.generateRefreshToken.mockResolvedValue('refresh-token-456');

        const result = await userService.login(loginRequest);

        expect(result).toEqual({
          accessToken: 'access-token-123',
          refreshToken: 'refresh-token-456',
        });
      });

      it('should set collection before finding user', async () => {
        mockDataRepository.findOne.mockResolvedValue({
          userId: 'user-1',
          email: mockEmail,
          createdAt: new Date(),
        });
        mockAuthRepository.generateToken.mockResolvedValue('token');
        mockAuthRepository.generateRefreshToken.mockResolvedValue('refresh');

        await userService.login(loginRequest);

        expect(mockDataRepository.setCollection).toHaveBeenCalledWith(COLLECTION_USERS);
        
        // Check that setCollection was called before findOne
        const setCollectionOrder = mockDataRepository.setCollection.mock.invocationCallOrder[0];
        const findOneOrder = mockDataRepository.findOne.mock.invocationCallOrder[0];
        expect(setCollectionOrder).toBeLessThan(findOneOrder);
      });

      it('should call findOne with correct email', async () => {
        mockDataRepository.findOne.mockResolvedValue({
          userId: 'user-1',
          email: mockEmail,
          createdAt: new Date(),
        });
        mockAuthRepository.generateToken.mockResolvedValue('token');
        mockAuthRepository.generateRefreshToken.mockResolvedValue('refresh');

        await userService.login(loginRequest);

        expect(mockDataRepository.findOne).toHaveBeenCalledWith({ email: mockEmail });
      });

      it('should not create new user if user exists', async () => {
        mockDataRepository.findOne.mockResolvedValue({
          userId: 'existing-user',
          email: mockEmail,
          createdAt: new Date(),
        });
        mockAuthRepository.generateToken.mockResolvedValue('token');
        mockAuthRepository.generateRefreshToken.mockResolvedValue('refresh');

        await userService.login(loginRequest);

        expect(mockDataRepository.create).not.toHaveBeenCalled();
      });

      it('should generate tokens with correct payload for existing user', async () => {
        const existingUser = {
          userId: 'user-123',
          email: mockEmail,
          createdAt: new Date('2023-06-15T10:30:00.000Z'),
        };

        mockDataRepository.findOne.mockResolvedValue(existingUser);
        mockAuthRepository.generateToken.mockResolvedValue('access-token');
        mockAuthRepository.generateRefreshToken.mockResolvedValue('refresh-token');

        await userService.login(loginRequest);

        expect(mockAuthRepository.generateToken).toHaveBeenCalledWith({
          userId: 'user-123',
          email: mockEmail,
          createdAt: existingUser.createdAt,
        });

        expect(mockAuthRepository.generateRefreshToken).toHaveBeenCalledWith({
          userId: 'user-123',
          email: mockEmail,
          createdAt: existingUser.createdAt,
        });
      });
    });

    describe('New user registration', () => {
      beforeEach(() => {
        // Mock Date to have consistent timestamps
        jest.useFakeTimers();
        jest.setSystemTime(new Date('2023-12-09T12:00:00.000Z'));
      });

      afterEach(() => {
        jest.useRealTimers();
      });

      it('should create new user if user does not exist', async () => {
        mockDataRepository.findOne.mockResolvedValue(null);
        mockDataRepository.create.mockResolvedValue({
          userId: 'mocked-uuid-123',
          email: mockEmail,
          createdAt: new Date(),
        });
        mockAuthRepository.generateToken.mockResolvedValue('token');
        mockAuthRepository.generateRefreshToken.mockResolvedValue('refresh');

        await userService.login(loginRequest);

        expect(mockDataRepository.create).toHaveBeenCalledWith({
          email: mockEmail,
          userId: 'mocked-uuid-123',
          createdAt: expect.any(Date),
        });
      });

      it('should generate UUID for new user', async () => {
        mockDataRepository.findOne.mockResolvedValue(null);
        mockDataRepository.create.mockResolvedValue({
          userId: 'mocked-uuid-123',
          email: mockEmail,
          createdAt: new Date(),
        });
        mockAuthRepository.generateToken.mockResolvedValue('token');
        mockAuthRepository.generateRefreshToken.mockResolvedValue('refresh');

        await userService.login(loginRequest);

        expect(crypto.randomUUID).toHaveBeenCalled();
        expect(mockDataRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            userId: 'mocked-uuid-123',
          })
        );
      });

      it('should set createdAt timestamp for new user', async () => {
        const now = new Date('2023-12-09T12:00:00.000Z');
        
        mockDataRepository.findOne.mockResolvedValue(null);
        mockDataRepository.create.mockResolvedValue({
          userId: 'mocked-uuid-123',
          email: mockEmail,
          createdAt: now,
        });
        mockAuthRepository.generateToken.mockResolvedValue('token');
        mockAuthRepository.generateRefreshToken.mockResolvedValue('refresh');

        await userService.login(loginRequest);

        expect(mockDataRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            createdAt: expect.any(Date),
          })
        );
      });

      it('should return tokens for newly created user', async () => {
        const newUser = {
          userId: 'mocked-uuid-123',
          email: mockEmail,
          createdAt: new Date(),
        };

        mockDataRepository.findOne.mockResolvedValue(null);
        mockDataRepository.create.mockResolvedValue(newUser);
        mockAuthRepository.generateToken.mockResolvedValue('new-access-token');
        mockAuthRepository.generateRefreshToken.mockResolvedValue('new-refresh-token');

        const result = await userService.login(loginRequest);

        expect(result).toEqual({
          accessToken: 'new-access-token',
          refreshToken: 'new-refresh-token',
        });
      });

      it('should generate tokens with correct payload for new user', async () => {
        const now = new Date();
        const newUser = {
          userId: 'mocked-uuid-123',
          email: mockEmail,
          createdAt: now,
        };

        mockDataRepository.findOne.mockResolvedValue(null);
        mockDataRepository.create.mockResolvedValue(newUser);
        mockAuthRepository.generateToken.mockResolvedValue('token');
        mockAuthRepository.generateRefreshToken.mockResolvedValue('refresh');

        await userService.login(loginRequest);

        expect(mockAuthRepository.generateToken).toHaveBeenCalledWith({
          userId: 'mocked-uuid-123',
          email: mockEmail,
          createdAt: now,
        });
      });
    });

    describe('Different email formats', () => {
      it('should handle email with plus sign', async () => {
        const emailWithPlus = 'user+tag@example.com';
        
        mockDataRepository.findOne.mockResolvedValue(null);
        mockDataRepository.create.mockResolvedValue({
          userId: 'uuid',
          email: emailWithPlus,
          createdAt: new Date(),
        });
        mockAuthRepository.generateToken.mockResolvedValue('token');
        mockAuthRepository.generateRefreshToken.mockResolvedValue('refresh');

        await userService.login({ email: emailWithPlus });

        expect(mockDataRepository.findOne).toHaveBeenCalledWith({ email: emailWithPlus });
      });

      it('should handle email with subdomain', async () => {
        const emailWithSubdomain = 'user@mail.example.com';
        
        mockDataRepository.findOne.mockResolvedValue({
          userId: 'user-1',
          email: emailWithSubdomain,
          createdAt: new Date(),
        });
        mockAuthRepository.generateToken.mockResolvedValue('token');
        mockAuthRepository.generateRefreshToken.mockResolvedValue('refresh');

        await userService.login({ email: emailWithSubdomain });

        expect(mockDataRepository.findOne).toHaveBeenCalledWith({ email: emailWithSubdomain });
      });

      it('should handle long email addresses', async () => {
        const longEmail = 'a'.repeat(50) + '@example.com';
        
        mockDataRepository.findOne.mockResolvedValue(null);
        mockDataRepository.create.mockResolvedValue({
          userId: 'uuid',
          email: longEmail,
          createdAt: new Date(),
        });
        mockAuthRepository.generateToken.mockResolvedValue('token');
        mockAuthRepository.generateRefreshToken.mockResolvedValue('refresh');

        await userService.login({ email: longEmail });

        expect(mockDataRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({ email: longEmail })
        );
      });
    });

    describe('Token generation', () => {
      it('should generate both access and refresh tokens', async () => {
        mockDataRepository.findOne.mockResolvedValue({
          userId: 'user-1',
          email: mockEmail,
          createdAt: new Date(),
        });
        mockAuthRepository.generateToken.mockResolvedValue('access');
        mockAuthRepository.generateRefreshToken.mockResolvedValue('refresh');

        await userService.login(loginRequest);

        expect(mockAuthRepository.generateToken).toHaveBeenCalledTimes(1);
        expect(mockAuthRepository.generateRefreshToken).toHaveBeenCalledTimes(1);
      });

      it('should call token generation in parallel', async () => {
        mockDataRepository.findOne.mockResolvedValue({
          userId: 'user-1',
          email: mockEmail,
          createdAt: new Date(),
        });
        mockAuthRepository.generateToken.mockResolvedValue('access');
        mockAuthRepository.generateRefreshToken.mockResolvedValue('refresh');

        await userService.login(loginRequest);

        // Both should be called with the same payload
        const expectedPayload = expect.objectContaining({
          userId: 'user-1',
          email: mockEmail,
        });

        expect(mockAuthRepository.generateToken).toHaveBeenCalledWith(expectedPayload);
        expect(mockAuthRepository.generateRefreshToken).toHaveBeenCalledWith(expectedPayload);
      });
    });

    describe('Error handling', () => {
      it('should propagate database errors', async () => {
        const dbError = new Error('Database connection failed');
        mockDataRepository.findOne.mockRejectedValue(dbError);

        await expect(userService.login(loginRequest)).rejects.toThrow('Database connection failed');
      });

      it('should propagate user creation errors', async () => {
        const createError = new Error('Failed to create user');
        mockDataRepository.findOne.mockResolvedValue(null);
        mockDataRepository.create.mockRejectedValue(createError);

        await expect(userService.login(loginRequest)).rejects.toThrow('Failed to create user');
      });

      it('should propagate token generation errors', async () => {
        const tokenError = new Error('Token generation failed');
        mockDataRepository.findOne.mockResolvedValue({
          userId: 'user-1',
          email: mockEmail,
          createdAt: new Date(),
        });
        mockAuthRepository.generateToken.mockRejectedValue(tokenError);

        await expect(userService.login(loginRequest)).rejects.toThrow('Token generation failed');
      });

      it('should propagate refresh token generation errors', async () => {
        const refreshError = new Error('Refresh token generation failed');
        mockDataRepository.findOne.mockResolvedValue({
          userId: 'user-1',
          email: mockEmail,
          createdAt: new Date(),
        });
        mockAuthRepository.generateToken.mockResolvedValue('access-token');
        mockAuthRepository.generateRefreshToken.mockRejectedValue(refreshError);

        await expect(userService.login(loginRequest)).rejects.toThrow('Refresh token generation failed');
      });
    });
  });

  describe('refreshAccessToken', () => {
    it('should call authRepository.refreshAccessToken with token', async () => {
      const refreshToken = 'valid-refresh-token';
      const mockTokens = {
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token',
      };

      mockAuthRepository.refreshAccessToken.mockResolvedValue(mockTokens);

      const result = await userService.refreshAccessToken(refreshToken);

      expect(result).toEqual(mockTokens);
      expect(mockAuthRepository.refreshAccessToken).toHaveBeenCalledWith(refreshToken);
    });

    it('should return null if refresh token is invalid', async () => {
      mockAuthRepository.refreshAccessToken.mockResolvedValue(null);

      const result = await userService.refreshAccessToken('invalid-token');

      expect(result).toBeNull();
    });

    it('should return new tokens if refresh is successful', async () => {
      const mockTokens = {
        accessToken: 'access-123',
        refreshToken: 'refresh-456',
      };

      mockAuthRepository.refreshAccessToken.mockResolvedValue(mockTokens);

      const result = await userService.refreshAccessToken('valid-token');

      expect(result.accessToken).toBe('access-123');
      expect(result.refreshToken).toBe('refresh-456');
    });

    it('should handle long refresh tokens', async () => {
      const longToken = 'a'.repeat(1000);
      mockAuthRepository.refreshAccessToken.mockResolvedValue({
        accessToken: 'access',
        refreshToken: 'refresh',
      });

      await userService.refreshAccessToken(longToken);

      expect(mockAuthRepository.refreshAccessToken).toHaveBeenCalledWith(longToken);
    });

    it('should handle JWT format tokens', async () => {
      const jwtToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test.signature';
      mockAuthRepository.refreshAccessToken.mockResolvedValue({
        accessToken: 'new-access',
        refreshToken: 'new-refresh',
      });

      await userService.refreshAccessToken(jwtToken);

      expect(mockAuthRepository.refreshAccessToken).toHaveBeenCalledWith(jwtToken);
    });

    it('should propagate errors from authRepository', async () => {
      const error = new Error('Token refresh failed');
      mockAuthRepository.refreshAccessToken.mockRejectedValue(error);

      await expect(userService.refreshAccessToken('token')).rejects.toThrow('Token refresh failed');
    });
  });

  describe('_generateAccessToken (private method)', () => {
    it('should generate tokens with user data', async () => {
      const user = {
        userId: 'user-123',
        email: 'test@example.com',
        createdAt: new Date('2023-01-01'),
      };

      mockAuthRepository.generateToken.mockResolvedValue('access-token');
      mockAuthRepository.generateRefreshToken.mockResolvedValue('refresh-token');

      const result = await (userService as any)._generateAccessToken(user);

      expect(result).toEqual({
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
      });
    });

    it('should call generateToken with correct payload', async () => {
      const user = {
        userId: 'user-456',
        email: 'another@example.com',
        createdAt: new Date('2023-06-15'),
      };

      mockAuthRepository.generateToken.mockResolvedValue('token');
      mockAuthRepository.generateRefreshToken.mockResolvedValue('refresh');

      await (userService as any)._generateAccessToken(user);

      expect(mockAuthRepository.generateToken).toHaveBeenCalledWith({
        userId: 'user-456',
        email: 'another@example.com',
        createdAt: user.createdAt,
      });
    });

    it('should call generateRefreshToken with same payload', async () => {
      const user = {
        userId: 'user-789',
        email: 'third@example.com',
        createdAt: new Date('2023-12-01'),
      };

      mockAuthRepository.generateToken.mockResolvedValue('token');
      mockAuthRepository.generateRefreshToken.mockResolvedValue('refresh');

      await (userService as any)._generateAccessToken(user);

      expect(mockAuthRepository.generateRefreshToken).toHaveBeenCalledWith({
        userId: 'user-789',
        email: 'third@example.com',
        createdAt: user.createdAt,
      });
    });
  });

  describe('Multiple operations', () => {
    it('should handle multiple login requests', async () => {
      mockDataRepository.findOne.mockResolvedValue({
        userId: 'user-1',
        email: 'test@example.com',
        createdAt: new Date(),
      });
      mockAuthRepository.generateToken.mockResolvedValue('token');
      mockAuthRepository.generateRefreshToken.mockResolvedValue('refresh');

      await userService.login({ email: 'user1@example.com' });
      await userService.login({ email: 'user2@example.com' });

      expect(mockDataRepository.findOne).toHaveBeenCalledTimes(2);
    });

    it('should handle mixed existing and new user logins', async () => {
      // First user exists
      mockDataRepository.findOne.mockResolvedValueOnce({
        userId: 'existing-user',
        email: 'existing@example.com',
        createdAt: new Date(),
      });

      // Second user doesn't exist
      mockDataRepository.findOne.mockResolvedValueOnce(null);
      mockDataRepository.create.mockResolvedValueOnce({
        userId: 'new-user',
        email: 'new@example.com',
        createdAt: new Date(),
      });

      mockAuthRepository.generateToken.mockResolvedValue('token');
      mockAuthRepository.generateRefreshToken.mockResolvedValue('refresh');

      await userService.login({ email: 'existing@example.com' });
      await userService.login({ email: 'new@example.com' });

      expect(mockDataRepository.create).toHaveBeenCalledTimes(1);
    });
  });
});