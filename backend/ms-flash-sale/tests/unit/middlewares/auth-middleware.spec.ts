import { Request, Response, NextFunction } from 'express';
import { authMiddleware } from '../../../src/routes/middlewares/auth';
import { ERRORS } from '../../../src/const/errors';

describe('Auth Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let nextFunction: NextFunction;
  let mockContext: any;
  let mockAuthRepository: any;

  beforeEach(() => {
    mockRequest = {
      headers: {},
    };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    nextFunction = jest.fn();
    
    // ✅ Mock authRepository with verifyToken method
    mockAuthRepository = {
      verifyToken: jest.fn(),
    };
    
    // ✅ Create mock context
    mockContext = {
      repositories: {
        authRepository: mockAuthRepository,
      },
    };
    
    jest.clearAllMocks();
  });

  it('should call next() if valid token is provided', async () => {
    const mockDecoded = { userId: 'user-123', email: 'test@test.com' };
    mockRequest.headers = { authorization: 'Bearer valid-token' };
    mockAuthRepository.verifyToken.mockResolvedValue(mockDecoded);

    const middleware = authMiddleware(mockContext);
    await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

    expect(mockAuthRepository.verifyToken).toHaveBeenCalledWith('valid-token');
    expect((mockRequest as any).user).toEqual({
      id: mockDecoded.userId,
      email: mockDecoded.email,
    });
    expect(nextFunction).toHaveBeenCalled();
    expect(mockResponse.status).not.toHaveBeenCalled();
  });

  it('should return 401 UNAUTHORIZED if no authorization header', async () => {
    mockRequest.headers = {};

    const middleware = authMiddleware(mockContext);
    await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

    expect(mockResponse.status).toHaveBeenCalledWith(ERRORS.UNAUTHORIZED.statusCode);
    expect(mockResponse.json).toHaveBeenCalledWith({
      errorCode: ERRORS.UNAUTHORIZED.errorCode,
      errorMessage: ERRORS.UNAUTHORIZED.errorMessage,
    });
    expect(nextFunction).not.toHaveBeenCalled();
    expect(mockAuthRepository.verifyToken).not.toHaveBeenCalled();
  });

  it('should return 401 UNAUTHORIZED if token is missing', async () => {
    mockRequest.headers = { authorization: 'Bearer ' }; // Empty token

    const middleware = authMiddleware(mockContext);
    await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

    expect(mockResponse.status).toHaveBeenCalledWith(ERRORS.UNAUTHORIZED.statusCode);
    expect(nextFunction).not.toHaveBeenCalled();
  });

  it('should return 401 INVALID_TOKEN if verifyToken returns null', async () => {
    mockRequest.headers = { authorization: 'Bearer invalid-token' };
    mockAuthRepository.verifyToken.mockResolvedValue(null);

    const middleware = authMiddleware(mockContext);
    await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

    expect(mockAuthRepository.verifyToken).toHaveBeenCalledWith('invalid-token');
    expect(mockResponse.status).toHaveBeenCalledWith(ERRORS.INVALID_TOKEN.statusCode);
    expect(mockResponse.json).toHaveBeenCalledWith({
      errorCode: ERRORS.INVALID_TOKEN.errorCode,
      errorMessage: ERRORS.INVALID_TOKEN.errorMessage,
    });
    expect(nextFunction).not.toHaveBeenCalled();
  });

  it('should return 401 INVALID_TOKEN if verifyToken returns undefined', async () => {
    mockRequest.headers = { authorization: 'Bearer undefined-token' };
    mockAuthRepository.verifyToken.mockResolvedValue(undefined);

    const middleware = authMiddleware(mockContext);
    await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

    expect(mockResponse.status).toHaveBeenCalledWith(ERRORS.INVALID_TOKEN.statusCode);
    expect(nextFunction).not.toHaveBeenCalled();
  });

  it('should return 401 AUTHENTICATION_FAILED if verifyToken throws error', async () => {
    mockRequest.headers = { authorization: 'Bearer error-token' };
    mockAuthRepository.verifyToken.mockRejectedValue(new Error('Token verification failed'));

    const middleware = authMiddleware(mockContext);
    await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

    expect(mockAuthRepository.verifyToken).toHaveBeenCalledWith('error-token');
    expect(mockResponse.status).toHaveBeenCalledWith(ERRORS.AUTHENTICATION_FAILED.statusCode);
    expect(mockResponse.json).toHaveBeenCalledWith({
      errorCode: ERRORS.AUTHENTICATION_FAILED.errorCode,
      errorMessage: ERRORS.AUTHENTICATION_FAILED.errorMessage,
    });
    expect(nextFunction).not.toHaveBeenCalled();
  });

  it('should handle authorization header without Bearer prefix', async () => {
    mockRequest.headers = { authorization: 'InvalidFormat token' };

    const middleware = authMiddleware(mockContext);
    await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

    // Will call verifyToken with "InvalidFormat token" (not valid JWT)
    expect(mockAuthRepository.verifyToken).toHaveBeenCalledWith('InvalidFormat token');
  });

  it('should strip Bearer prefix correctly', async () => {
    const mockDecoded = { userId: 'user-456', email: 'user@test.com' };
    mockRequest.headers = { authorization: 'Bearer my-jwt-token' };
    mockAuthRepository.verifyToken.mockResolvedValue(mockDecoded);

    const middleware = authMiddleware(mockContext);
    await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

    // Should call with token only (Bearer stripped)
    expect(mockAuthRepository.verifyToken).toHaveBeenCalledWith('my-jwt-token');
    expect(nextFunction).toHaveBeenCalled();
  });

  it('should attach correct user data to request', async () => {
    const mockDecoded = { 
      userId: 'user-789', 
      email: 'admin@test.com',
      role: 'admin' // Extra field
    };
    mockRequest.headers = { authorization: 'Bearer admin-token' };
    mockAuthRepository.verifyToken.mockResolvedValue(mockDecoded);

    const middleware = authMiddleware(mockContext);
    await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

    // Should only attach id and email
    expect((mockRequest as any).user).toEqual({
      id: 'user-789',
      email: 'admin@test.com',
    });
    expect((mockRequest as any).user.role).toBeUndefined();
  });

  it('should handle expired token error', async () => {
    mockRequest.headers = { authorization: 'Bearer expired-token' };
    const expiredError = new Error('jwt expired');
    (expiredError as any).name = 'TokenExpiredError';
    mockAuthRepository.verifyToken.mockRejectedValue(expiredError);

    const middleware = authMiddleware(mockContext);
    await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

    expect(mockResponse.status).toHaveBeenCalledWith(ERRORS.AUTHENTICATION_FAILED.statusCode);
    expect(nextFunction).not.toHaveBeenCalled();
  });

  it('should handle malformed token error', async () => {
    mockRequest.headers = { authorization: 'Bearer malformed.token' };
    const malformedError = new Error('jwt malformed');
    (malformedError as any).name = 'JsonWebTokenError';
    mockAuthRepository.verifyToken.mockRejectedValue(malformedError);

    const middleware = authMiddleware(mockContext);
    await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

    expect(mockResponse.status).toHaveBeenCalledWith(ERRORS.AUTHENTICATION_FAILED.statusCode);
    expect(nextFunction).not.toHaveBeenCalled();
  });
});