import request from 'supertest';
import express from 'express';
import createFlashSaleItemRoutes from '../../../src/routes/flash-sale-item';
import FlashSaleItemService from '../../../src/services/flash-sale-item';
import { authMiddleware } from '../../../src/routes/middlewares';
import { FlashSaleItemStatus, PurchaseStatus } from '../../../src/const/flash-sale-item';

// Mock the modules BEFORE importing
jest.mock('../../../src/services/flash-sale-item');
jest.mock('../../../src/routes/middlewares');
jest.mock('../../../src/routes/validators', () => ({
  validateFlashSaleItemRegisterInput: jest.fn((req, res, next) => next()),
}));

// Import validator AFTER mocking
import { validateFlashSaleItemRegisterInput } from '../../../src/routes/validators';

describe('Flash Sale Item Routes', () => {
  let app: express.Application;
  let mockService: jest.Mocked<FlashSaleItemService>;
  let context: any;

  beforeEach(() => {
    app = express();
    app.use(express.json());

    // Create mock service instance
    mockService = {
      getItemAndPurchaseStatus: jest.fn(),
      setItem: jest.fn(),
      getCurrentItem: jest.fn(),
      getPurchaseStatus: jest.fn(),
    } as any;

    // Mock the FlashSaleItemService constructor
    (FlashSaleItemService as jest.Mock).mockImplementation(() => mockService);

    context = {
      app,
      services: {
        flashSaleItemService: mockService,
      },
      repositories: {
        cacheRepository: {},
      },
    };

    // Mock authMiddleware to set req.user and call next
    (authMiddleware as jest.Mock).mockImplementation(() => (req, res, next) => {
      req.user = { id: 'user-123', email: 'test@test.com' };
      next();
    });

    // Reset validator mock behavior (already mocked above)
    (validateFlashSaleItemRegisterInput as jest.Mock).mockImplementation((req, res, next) => {
      next();
    });

    // Initialize routes
    createFlashSaleItemRoutes(context);

    jest.clearAllMocks();
  });

  describe('GET /flash-sale-item', () => {
    it('should return item and purchase status for authenticated user', async () => {
      const mockResult = {
        item: {
          id: 'item-1',
          name: 'Test Product',
          description: 'Test Description',
          image: 'test.jpg',
          status: FlashSaleItemStatus.ACTIVE,
          timeStart: new Date().toISOString(),
          timeEnd: new Date(Date.now() + 3600000).toISOString(),
          quantity: 50,
          price: 100,
          salePrice: 50,
          discount: 50,
        },
        purchaseStatus: PurchaseStatus.SUCCESS,
      };

      mockService.getItemAndPurchaseStatus.mockResolvedValue(mockResult);

      const response = await request(app)
        .get('/flash-sale-item')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      expect(response.body).toEqual(mockResult);
      expect(mockService.getItemAndPurchaseStatus).toHaveBeenCalledWith({ userId: 'user-123' });
      expect(mockService.getItemAndPurchaseStatus).toHaveBeenCalledTimes(1);
    });

    it('should return item with NONE status if user has not purchased', async () => {
      const mockResult = {
        item: {
          id: 'item-2',
          name: 'Available Product',
          status: FlashSaleItemStatus.ACTIVE,
          quantity: 100,
          price: 200,
          salePrice: 100,
          discount: 50,
        },
        purchaseStatus: PurchaseStatus.NONE,
      };

      mockService.getItemAndPurchaseStatus.mockResolvedValue(mockResult);

      const response = await request(app)
        .get('/flash-sale-item')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      expect(response.body).toEqual(mockResult);
      expect(response.body.purchaseStatus).toBe(PurchaseStatus.NONE);
    });

    it('should return item with PENDING status', async () => {
      const mockResult = {
        item: { id: 'item-3', name: 'Pending Product' },
        purchaseStatus: PurchaseStatus.PENDING,
      };

      mockService.getItemAndPurchaseStatus.mockResolvedValue(mockResult);

      const response = await request(app)
        .get('/flash-sale-item')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      expect(response.body.purchaseStatus).toBe(PurchaseStatus.PENDING);
    });

    it('should return item with FAILED status', async () => {
      const mockResult = {
        item: { id: 'item-4', name: 'Failed Product' },
        purchaseStatus: PurchaseStatus.FAILED,
      };

      mockService.getItemAndPurchaseStatus.mockResolvedValue(mockResult);

      const response = await request(app)
        .get('/flash-sale-item')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      expect(response.body.purchaseStatus).toBe(PurchaseStatus.FAILED);
    });

    it('should handle service errors and return 500', async () => {
      mockService.getItemAndPurchaseStatus.mockRejectedValue(new Error('Database connection failed'));

      const response = await request(app)
        .get('/flash-sale-item')
        .set('Authorization', 'Bearer valid-token')
        .expect(500);

      expect(response.body).toEqual({
        errorCode: 'INTERNAL_SERVER_ERROR',
        errorMessage: 'Internal server error',
      });
      expect(mockService.getItemAndPurchaseStatus).toHaveBeenCalledTimes(1);
    });

    it('should handle empty item response', async () => {
      mockService.getItemAndPurchaseStatus.mockResolvedValue({
        item: {},
        purchaseStatus: PurchaseStatus.NONE,
      });

      const response = await request(app)
        .get('/flash-sale-item')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      expect(response.body.item).toEqual({});
    });

    // ADD - Test that middleware was applied (indirectly by checking req.user)
    it('should have user in request from authMiddleware', async () => {
      mockService.getItemAndPurchaseStatus.mockResolvedValue({
        item: { id: 'item-1' },
        purchaseStatus: PurchaseStatus.NONE,
      });

      await request(app)
        .get('/flash-sale-item')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      // Verify the middleware set req.user by checking the service was called with userId
      expect(mockService.getItemAndPurchaseStatus).toHaveBeenCalledWith({ userId: 'user-123' });
    });
  });

  describe('POST /flash-sale-item/register', () => {
    it('should register a new flash sale item successfully', async () => {
      const payload = {
        id: 'item-1',
        name: 'New Flash Sale',
        description: 'Limited time offer',
        image: 'product.jpg',
        status: FlashSaleItemStatus.UPCOMING,
        timeStart: new Date(Date.now() + 3600000).toISOString(),
        timeEnd: new Date(Date.now() + 7200000).toISOString(),
        quantity: 100,
        price: 200,
        salePrice: 100,
        discount: 50,
      };

      mockService.setItem.mockResolvedValue('item-1');

      const response = await request(app)
        .post('/flash-sale-item/register')
        .send(payload)
        .expect(200);

      expect(response.body).toBe('Successfully set flash sale item: item-1');
      expect(mockService.setItem).toHaveBeenCalledWith(payload);
      expect(mockService.setItem).toHaveBeenCalledTimes(1);
    });

    it('should register an ACTIVE flash sale item', async () => {
      const payload = {
        id: 'item-2',
        name: 'Active Sale',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date(Date.now() - 1800000).toISOString(),
        timeEnd: new Date(Date.now() + 1800000).toISOString(),
        quantity: 50,
        price: 100,
        salePrice: 50,
        discount: 50,
      };

      mockService.setItem.mockResolvedValue('item-2');

      const response = await request(app)
        .post('/flash-sale-item/register')
        .send(payload)
        .expect(200);

      expect(response.body).toBe('Successfully set flash sale item: item-2');
    });

    it('should call validator middleware', async () => {
      const payload = { name: 'Test' };
      mockService.setItem.mockResolvedValue('item-1');

      await request(app)
        .post('/flash-sale-item/register')
        .send(payload);

      expect(validateFlashSaleItemRegisterInput).toHaveBeenCalled();
    });

    it('should handle service errors and return 500', async () => {
      const payload = {
        id: 'item-3',
        name: 'Error Product',
      };

      mockService.setItem.mockRejectedValue(new Error('Cache write failed'));

      const response = await request(app)
        .post('/flash-sale-item/register')
        .send(payload)
        .expect(500);

      expect(response.body).toEqual({
        errorCode: 'INTERNAL_SERVER_ERROR',
        errorMessage: 'Internal server error',
      });
      expect(mockService.setItem).toHaveBeenCalledTimes(1);
    });

    it('should handle database connection errors', async () => {
      const payload = { id: 'item-4', name: 'DB Error' };
      mockService.setItem.mockRejectedValue(new Error('Database connection timeout'));

      const response = await request(app)
        .post('/flash-sale-item/register')
        .send(payload)
        .expect(500);

      expect(response.body.errorCode).toBe('INTERNAL_SERVER_ERROR');
    });

    it('should accept payload with all fields', async () => {
      const payload = {
        id: 'item-5',
        name: 'Complete Product',
        description: 'Full description',
        image: 'image.jpg',
        status: FlashSaleItemStatus.UPCOMING,
        timeStart: new Date().toISOString(),
        timeEnd: new Date().toISOString(),
        quantity: 200,
        price: 500,
        salePrice: 250,
        discount: 50,
      };

      mockService.setItem.mockResolvedValue('item-5');

      const response = await request(app)
        .post('/flash-sale-item/register')
        .send(payload)
        .expect(200);

      expect(mockService.setItem).toHaveBeenCalledWith(payload);
    });

    it('should pass request body to setItem', async () => {
      const payload = { id: 'item-6', name: 'Body Test' };
      mockService.setItem.mockResolvedValue('item-6');

      await request(app)
        .post('/flash-sale-item/register')
        .send(payload);

      expect(mockService.setItem).toHaveBeenCalledWith(payload);
    });
  });
});