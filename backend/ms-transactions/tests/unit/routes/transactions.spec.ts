import request from 'supertest';
import express from 'express';
import createTransactionsRoutes from '../../../src/routes/transactions';
import { FlashSaleTransactionService } from '../../../src/services/flash-sale-transactions';
import { authMiddleware } from '../../../src/routes/middlewares';
import { PurchaseStatus } from '../../../src/const/transactions';
import { 
  ItemNotFoundError, 
  ItemNotActiveError, 
  InsufficientStockError, 
  InvalidQuantityError 
} from '../../../src/utils/app-error';

jest.mock('../../../src/services/flash-sale-transactions');
jest.mock('../../../src/routes/middlewares');
jest.mock('../../../src/routes/validators', () => ({
  validateTransactionInput: jest.fn((req, res, next) => next()),
}));

import { validateTransactionInput } from '../../../src/routes/validators';

describe('Transactions Routes', () => {
  let app: express.Application;
  let mockService: jest.Mocked<FlashSaleTransactionService>;
  let context: any;

  beforeEach(() => {
    app = express();
    app.use(express.json());

    mockService = {
      createTransaction: jest.fn(),
      getTransactionStatus: jest.fn(),
      processTransactionMessage: jest.fn(),
      _deductStockAtomic: jest.fn(),
      _restoreStockAtomic: jest.fn(),
      _getFlashSaleItem: jest.fn(),
      _getFlashSaleItemTimeLeft: jest.fn(),
      _checkItemActiveStatus: jest.fn(),
      _getFlashSaleItemCacheKey: jest.fn(),
    } as any;

    (FlashSaleTransactionService as jest.Mock).mockImplementation(() => mockService);

    context = {
      app,
      config: {
        MAX_ITEM_PER_TRANSACTIONS: 5,
        KAFKA_TOPIC_CREATE_TRANSACTIONS: 'create-transactions',
      },
      repositories: {
        dataRepository: {},
        cacheRepository: {},
        messageQueueRepository: {},
      },
    };

    (authMiddleware as jest.Mock).mockImplementation(() => (req, res, next) => {
      req.user = { id: 'user-123', email: 'test@test.com' };
      next();
    });

    (validateTransactionInput as jest.Mock).mockImplementation((req, res, next) => {
      next();
    });

    createTransactionsRoutes(context);

    jest.clearAllMocks();
  });

  describe('POST /transaction/create', () => {
    it('should create transaction successfully', async () => {
      const mockResult = {
        status: PurchaseStatus.PENDING,
        transactionId: 'txn-123',
      };

      mockService.createTransaction.mockResolvedValue(mockResult);

      const response = await request(app)
        .post('/transaction/create')
        .set('Authorization', 'Bearer valid-token')
        .send({
          itemId: 'item-1',
          qty: 2,
        })
        .expect(201);

      expect(response.body).toEqual(mockResult);
      expect(mockService.createTransaction).toHaveBeenCalledWith(
        expect.objectContaining({
          body: {
            itemId: 'item-1',
            qty: 2,
          },
        }),
        'user-123'
      );
    });

    it('should return transaction with PENDING status', async () => {
      const mockResult = {
        status: PurchaseStatus.PENDING,
        transactionId: 'txn-456',
      };

      mockService.createTransaction.mockResolvedValue(mockResult);

      const response = await request(app)
        .post('/transaction/create')
        .set('Authorization', 'Bearer valid-token')
        .send({
          itemId: 'item-2',
          qty: 1,
        })
        .expect(201);

      expect(response.body.status).toBe(PurchaseStatus.PENDING);
      expect(response.body.transactionId).toBe('txn-456');
    });

    it('should call validator middleware', async () => {
      mockService.createTransaction.mockResolvedValue({
        status: PurchaseStatus.PENDING,
        transactionId: 'txn-101',
      });

      await request(app)
        .post('/transaction/create')
        .set('Authorization', 'Bearer valid-token')
        .send({
          itemId: 'item-4',
          qty: 1,
        });

      expect(validateTransactionInput).toHaveBeenCalled();
    });

    it('should handle service errors with 400', async () => {
      mockService.createTransaction.mockRejectedValue(new InvalidQuantityError());

      const response = await request(app)
        .post('/transaction/create')
        .set('Authorization', 'Bearer valid-token')
        .send({
          itemId: 'item-5',
          qty: 10,
        })
        .expect(400);

      expect(response.body.errorCode).toBe('INVALID_QTY');
    });

    it('should handle item not found error', async () => {
      mockService.createTransaction.mockRejectedValue(new ItemNotFoundError('invalid-item'));

      const response = await request(app)
        .post('/transaction/create')
        .set('Authorization', 'Bearer valid-token')
        .send({
          itemId: 'invalid-item',
          qty: 1,
        })
        .expect(404);

      expect(response.body.errorCode).toBe('ITEM_NOT_FOUND');
    });

    it('should handle item not active error', async () => {
      mockService.createTransaction.mockRejectedValue(new ItemNotActiveError());

      const response = await request(app)
        .post('/transaction/create')
        .set('Authorization', 'Bearer valid-token')
        .send({
          itemId: 'item-6',
          qty: 1,
        })
        .expect(400);

      expect(response.body.errorCode).toBe('ITEM_NOT_ACTIVE');
    });

    it('should handle insufficient stock error', async () => {
      mockService.createTransaction.mockRejectedValue(new InsufficientStockError());

      const response = await request(app)
        .post('/transaction/create')
        .set('Authorization', 'Bearer valid-token')
        .send({
          itemId: 'item-7',
          qty: 1,
        })
        .expect(409);

      expect(response.body.errorCode).toBe('INSUFFICIENT_STOCK');
    });

    it('should handle internal server errors', async () => {
      mockService.createTransaction.mockRejectedValue(new Error('Database error'));

      const response = await request(app)
        .post('/transaction/create')
        .set('Authorization', 'Bearer valid-token')
        .send({
          itemId: 'item-8',
          qty: 1,
        });

      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('errorCode');
    });

    it('should use user ID from auth middleware', async () => {
      mockService.createTransaction.mockResolvedValue({
        status: PurchaseStatus.PENDING,
        transactionId: 'txn-202',
      });

      await request(app)
        .post('/transaction/create')
        .set('Authorization', 'Bearer valid-token')
        .send({
          itemId: 'item-9',
          qty: 1,
        });

      expect(mockService.createTransaction).toHaveBeenCalledWith(
        expect.any(Object),
        'user-123'
      );
    });

    it('should accept valid transaction payload', async () => {
      mockService.createTransaction.mockResolvedValue({
        status: PurchaseStatus.PENDING,
        transactionId: 'txn-303',
      });

      const payload = {
        itemId: 'item-10',
        qty: 3,
      };

      await request(app)
        .post('/transaction/create')
        .set('Authorization', 'Bearer valid-token')
        .send(payload);

      expect(mockService.createTransaction).toHaveBeenCalledWith(
        expect.objectContaining({
          body: payload,
        }),
        'user-123'
      );
    });
  });

  describe('GET /transaction/status/:itemId', () => {
    it('should return transaction status SUCCESS', async () => {
      mockService.getTransactionStatus.mockResolvedValue(PurchaseStatus.SUCCESS);

      const response = await request(app)
        .get('/transaction/status/item-1')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      expect(response.body).toEqual({
        status: PurchaseStatus.SUCCESS,
      });
      expect(mockService.getTransactionStatus).toHaveBeenCalledWith('item-1', 'user-123');
    });

    it('should return transaction status PENDING', async () => {
      mockService.getTransactionStatus.mockResolvedValue(PurchaseStatus.PENDING);

      const response = await request(app)
        .get('/transaction/status/item-2')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      expect(response.body.status).toBe(PurchaseStatus.PENDING);
    });

    it('should return transaction status FAILED', async () => {
      mockService.getTransactionStatus.mockResolvedValue(PurchaseStatus.FAILED);

      const response = await request(app)
        .get('/transaction/status/item-3')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      expect(response.body.status).toBe(PurchaseStatus.FAILED);
    });

    it('should return transaction status NONE', async () => {
      mockService.getTransactionStatus.mockResolvedValue(PurchaseStatus.NONE);

      const response = await request(app)
        .get('/transaction/status/item-4')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      expect(response.body.status).toBe(PurchaseStatus.NONE);
    });

    it('should use user ID from auth middleware', async () => {
      mockService.getTransactionStatus.mockResolvedValue(PurchaseStatus.SUCCESS);

      await request(app)
        .get('/transaction/status/item-6')
        .set('Authorization', 'Bearer valid-token');

      expect(mockService.getTransactionStatus).toHaveBeenCalledWith('item-6', 'user-123');
    });

    it('should handle service errors', async () => {
      mockService.getTransactionStatus.mockRejectedValue(new Error('Database error'));

      const response = await request(app)
        .get('/transaction/status/item-7')
        .set('Authorization', 'Bearer valid-token');

      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('errorCode');
    });

    it('should extract itemId from URL params', async () => {
      mockService.getTransactionStatus.mockResolvedValue(PurchaseStatus.SUCCESS);

      await request(app)
        .get('/transaction/status/special-item-123')
        .set('Authorization', 'Bearer valid-token');

      expect(mockService.getTransactionStatus).toHaveBeenCalledWith('special-item-123', 'user-123');
    });

    it('should handle different itemId formats', async () => {
      mockService.getTransactionStatus.mockResolvedValue(PurchaseStatus.NONE);

      await request(app)
        .get('/transaction/status/item_with_underscores')
        .set('Authorization', 'Bearer valid-token');

      expect(mockService.getTransactionStatus).toHaveBeenCalledWith('item_with_underscores', 'user-123');
    });

    it('should return correct response structure', async () => {
      mockService.getTransactionStatus.mockResolvedValue(PurchaseStatus.SUCCESS);

      const response = await request(app)
        .get('/transaction/status/item-8')
        .set('Authorization', 'Bearer valid-token')
        .expect(200);

      expect(response.body).toHaveProperty('status');
      expect(typeof response.body.status).toBe('string');
    });
  });
});