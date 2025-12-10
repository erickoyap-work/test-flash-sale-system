import { FlashSaleTransactionService } from '../../../src/services/flash-sale-transactions';
import { CacheRepository, DataRepository, MessageQueueRepository } from '../../../src/repositories';
import { FlashSaleItemStatus } from '../../../src/const/flash-sale-item';
import { PurchaseStatus } from '../../../src/const/transactions';
import { FLASH_SALE_ITEM_CACHE_KEY, PURCHASE_STATUS_USER_CACHE_KEY } from '../../../src/const/flash-sale-transactions';
import { 
  InsufficientStockError, 
  InvalidQuantityError, 
  ItemNotActiveError, 
  ItemNotFoundError 
} from '../../../src/utils/app-error';

jest.mock('../../../src/repositories');

describe('FlashSaleTransactionService', () => {
  let service: FlashSaleTransactionService;
  let mockDataRepo: jest.Mocked<DataRepository>;
  let mockCacheRepo: jest.Mocked<CacheRepository>;
  let mockMessageQueueRepo: jest.Mocked<MessageQueueRepository>;
  let mockConfig: any;

  beforeEach(() => {
    mockDataRepo = {
      findOne: jest.fn(),
      create: jest.fn(),
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      abortTransaction: jest.fn(),
    } as any;

    mockCacheRepo = {
      get: jest.fn(),
      set: jest.fn(),
      eval: jest.fn(),
    } as any;

    mockMessageQueueRepo = {
      publish: jest.fn(),
    } as any;

    mockConfig = {
      MAX_ITEM_PER_TRANSACTIONS: 5,
      KAFKA_TOPIC_CREATE_TRANSACTIONS: 'create-transactions',
    };

    const context = {
      config: mockConfig,
      repositories: {
        dataRepository: mockDataRepo,
        cacheRepository: mockCacheRepo,
        messageQueueRepository: mockMessageQueueRepo,
      },
    };

    service = new FlashSaleTransactionService(context);

    jest.clearAllMocks();
  });

  describe('createTransaction', () => {
    const mockRequest = {
      body: {
        itemId: 'item-1',
        qty: 2,
      },
    };
    const userId = 'user-123';

    it('should create transaction successfully', async () => {
      const mockItem = {
        id: 'item-1',
        status: FlashSaleItemStatus.ACTIVE,
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
      };

      mockCacheRepo.get.mockResolvedValue(JSON.stringify(mockItem));
      mockMessageQueueRepo.publish.mockResolvedValue(undefined);
      mockCacheRepo.set.mockResolvedValue('OK');

      const result = await service.createTransaction(mockRequest, userId);

      expect(result.status).toBe(PurchaseStatus.PENDING);
      expect(result.transactionId).toBeDefined();
      expect(mockMessageQueueRepo.publish).toHaveBeenCalledWith(
        mockConfig.KAFKA_TOPIC_CREATE_TRANSACTIONS,
        expect.objectContaining({
          itemId: 'item-1',
          qty: 2,
          userId: 'user-123',
          status: PurchaseStatus.PENDING,
        })
      );
      expect(mockCacheRepo.set).toHaveBeenCalled();
    });

    it('should throw InvalidQuantityError if quantity exceeds limit', async () => {
      const invalidRequest = {
        body: {
          itemId: 'item-1',
          qty: 10,
        },
      };

      await expect(service.createTransaction(invalidRequest, userId))
        .rejects
        .toThrow(InvalidQuantityError);

      expect(mockMessageQueueRepo.publish).not.toHaveBeenCalled();
    });

    it('should throw ItemNotActiveError if item is not active', async () => {
      const mockItem = {
        id: 'item-1',
        status: FlashSaleItemStatus.UPCOMING,
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
      };

      mockCacheRepo.get.mockResolvedValue(JSON.stringify(mockItem));

      await expect(service.createTransaction(mockRequest, userId))
        .rejects
        .toThrow(ItemNotActiveError);
    });

    it('should throw ItemNotActiveError if item has ended', async () => {
      const mockItem = {
        id: 'item-1',
        status: FlashSaleItemStatus.ACTIVE,
        timeEnd: new Date(Date.now() - 3600000).toISOString(),
        quantity: 10,
      };

      mockCacheRepo.get.mockResolvedValue(JSON.stringify(mockItem));

      await expect(service.createTransaction(mockRequest, userId))
        .rejects
        .toThrow(ItemNotActiveError);
    });

    it('should throw ItemNotFoundError if item does not exist', async () => {
      mockCacheRepo.get.mockResolvedValue(null);

      await expect(service.createTransaction(mockRequest, userId))
        .rejects
        .toThrow(ItemNotFoundError);
    });

    it('should cache transaction status with correct expiry', async () => {
      const mockItem = {
        id: 'item-1',
        status: FlashSaleItemStatus.ACTIVE,
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
      };

      mockCacheRepo.get.mockResolvedValue(JSON.stringify(mockItem));
      mockMessageQueueRepo.publish.mockResolvedValue(undefined);
      mockCacheRepo.set.mockResolvedValue('OK');

      await service.createTransaction(mockRequest, userId);

      const cacheCall = mockCacheRepo.set.mock.calls[0];
      expect(cacheCall[0]).toContain(`${FLASH_SALE_ITEM_CACHE_KEY}item-1:${PURCHASE_STATUS_USER_CACHE_KEY}user-123`);
      expect(cacheCall[2]).toBeGreaterThan(3500);
      expect(cacheCall[2]).toBeLessThan(3700);
    });
  });

  describe('processTransactionMessage', () => {
    const mockTransactionData = {
      transactionId: 'txn-123',
      itemId: 'item-1',
      userId: 'user-123',
      qty: 2,
      requestDateTime: new Date().toISOString(),
      status: PurchaseStatus.PENDING,
    };

    const mockPayload = {
      message: {
        value: Buffer.from(JSON.stringify(mockTransactionData)),
      },
    };

    const mockItem = {
      id: 'item-1',
      status: FlashSaleItemStatus.ACTIVE,
      timeEnd: new Date(Date.now() + 3600000).toISOString(),
      quantity: 10,
    };

    it('should process transaction successfully', async () => {
      mockDataRepo.findOne.mockResolvedValue(null);
      mockCacheRepo.eval.mockResolvedValue(8);
      mockCacheRepo.get.mockResolvedValue(JSON.stringify(mockItem));
      mockDataRepo.startTransaction.mockResolvedValue(undefined);
      mockDataRepo.create.mockResolvedValue(undefined);
      mockCacheRepo.set.mockResolvedValue('OK');
      mockDataRepo.commitTransaction.mockResolvedValue(undefined);

      const result = await service.processTransactionMessage(mockPayload);

      expect(result).toBe(true);
      expect(mockCacheRepo.eval).toHaveBeenCalled();
      expect(mockDataRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          transactionId: 'txn-123',
          status: PurchaseStatus.SUCCESS,
          remainingStock: 8,
        })
      );
      expect(mockDataRepo.commitTransaction).toHaveBeenCalled();
    });

    it('should handle idempotency - return true if transaction already exists', async () => {
      mockDataRepo.findOne.mockResolvedValue({ transactionId: 'txn-123' });

      const result = await service.processTransactionMessage(mockPayload);

      expect(result).toBe(true);
      expect(mockCacheRepo.eval).not.toHaveBeenCalled();
      expect(mockDataRepo.create).not.toHaveBeenCalled();
    });

    it('should return false if user already purchased item', async () => {
      // Mock idempotency check - no existing transaction
      mockDataRepo.findOne
        .mockResolvedValueOnce(null) // idempotency check passes
        .mockResolvedValueOnce({ status: PurchaseStatus.SUCCESS }); // user already bought
      
      // Mock stock deduction (happens before user check)
      mockCacheRepo.eval
        .mockResolvedValueOnce(8)  // deduct stock successfully
        .mockResolvedValueOnce(10); // restore stock after detecting duplicate
      
      mockCacheRepo.get.mockResolvedValue(JSON.stringify(mockItem));
      mockCacheRepo.set.mockResolvedValue('OK');

      const result = await service.processTransactionMessage(mockPayload);

      expect(result).toBe(false);
      
      // Stock should be deducted first, then restored
      expect(mockCacheRepo.eval).toHaveBeenCalledTimes(2);
      expect(mockCacheRepo.eval).toHaveBeenNthCalledWith(
        1,
        expect.stringContaining('deductQty'),
        1,
        `${FLASH_SALE_ITEM_CACHE_KEY}item-1`,
        2
      );
      expect(mockCacheRepo.eval).toHaveBeenNthCalledWith(
        2,
        expect.stringContaining('restoreQty'),
        1,
        `${FLASH_SALE_ITEM_CACHE_KEY}item-1`,
        2
      );
      
      // Should set FAILED status in cache
      expect(mockCacheRepo.set).toHaveBeenCalled();
      const failedCacheCall = mockCacheRepo.set.mock.calls.find(call => 
        call[1].includes(PurchaseStatus.FAILED)
      );
      expect(failedCacheCall).toBeDefined();
    });

    it('should return false if stock is insufficient', async () => {
        mockDataRepo.findOne.mockResolvedValue(null);
        mockCacheRepo.eval.mockResolvedValue(null);
        mockCacheRepo.get.mockResolvedValue(JSON.stringify(mockItem));
        mockCacheRepo.set.mockResolvedValue('OK');
        mockDataRepo.create.mockResolvedValue(undefined);

        const result = await service.processTransactionMessage(mockPayload);

        expect(result).toBe(false);
        expect(mockDataRepo.commitTransaction).not.toHaveBeenCalled();
        expect(mockCacheRepo.set).toHaveBeenCalled();
        const failedCacheCall = mockCacheRepo.set.mock.calls.find(call => 
          call[1].includes(PurchaseStatus.FAILED)
        );
        expect(failedCacheCall).toBeDefined();
    });

    it('should rollback stock on database error', async () => {
      mockDataRepo.findOne.mockResolvedValue(null);
      mockCacheRepo.eval
        .mockResolvedValueOnce(8)
        .mockResolvedValueOnce(10);
      mockCacheRepo.get.mockResolvedValue(JSON.stringify(mockItem));
      mockDataRepo.startTransaction.mockResolvedValue(undefined);
      mockDataRepo.create.mockRejectedValue(new Error('DB Error'));
      mockDataRepo.abortTransaction.mockResolvedValue(undefined);
      mockCacheRepo.set.mockResolvedValue('OK');

      await expect(service.processTransactionMessage(mockPayload))
        .rejects
        .toThrow('DB Error');

      expect(mockCacheRepo.eval).toHaveBeenCalledTimes(2);
      expect(mockDataRepo.abortTransaction).toHaveBeenCalled();
    });

    it('should update cache to failed status on error', async () => {
      mockDataRepo.findOne.mockResolvedValue(null);
      mockCacheRepo.eval.mockResolvedValue(8);
      mockCacheRepo.get.mockResolvedValue(JSON.stringify(mockItem));
      mockDataRepo.startTransaction.mockResolvedValue(undefined);
      mockDataRepo.create.mockRejectedValueOnce(new Error('DB Error'));
      mockDataRepo.abortTransaction.mockResolvedValue(undefined);
      mockCacheRepo.set.mockResolvedValue('OK');

      await expect(service.processTransactionMessage(mockPayload))
        .rejects
        .toThrow();

      const failedCacheCall = mockCacheRepo.set.mock.calls.find(call => 
        call[1].includes(PurchaseStatus.FAILED)
      );
      expect(failedCacheCall).toBeDefined();
    });
  });

  describe('getTransactionStatus', () => {
    it('should return SUCCESS if user has purchased', async () => {
      mockDataRepo.findOne.mockResolvedValue({
        itemId: 'item-1',
        userId: 'user-123',
        status: PurchaseStatus.SUCCESS,
      });

      const result = await service.getTransactionStatus('item-1', 'user-123');

      expect(result).toBe(PurchaseStatus.SUCCESS);
      expect(mockDataRepo.findOne).toHaveBeenCalledWith({
        itemId: 'item-1',
        userId: 'user-123',
        status: PurchaseStatus.SUCCESS,
      });
    });

    it('should return NONE if user has not purchased', async () => {
      mockDataRepo.findOne.mockResolvedValue(null);

      const result = await service.getTransactionStatus('item-1', 'user-123');

      expect(result).toBe(PurchaseStatus.NONE);
    });
  });

  describe('_deductStockAtomic', () => {
    it('should deduct stock atomically', async () => {
      mockCacheRepo.eval.mockResolvedValue(8);

      const result = await service._deductStockAtomic('item-1', 2);

      expect(result).toBe(8);
      expect(mockCacheRepo.eval).toHaveBeenCalledWith(
        expect.stringContaining('cjson.decode'),
        1,
        `${FLASH_SALE_ITEM_CACHE_KEY}item-1`,
        2
      );
    });

    it('should return null if stock is insufficient', async () => {
      mockCacheRepo.eval.mockResolvedValue(null);

      const result = await service._deductStockAtomic('item-1', 10);

      expect(result).toBeNull();
    });
  });

  describe('_restoreStockAtomic', () => {
    it('should restore stock atomically', async () => {
      mockCacheRepo.eval.mockResolvedValue(10);

      await service._restoreStockAtomic('item-1', 2);

      expect(mockCacheRepo.eval).toHaveBeenCalledWith(
        expect.stringContaining('cjson.decode'),
        1,
        `${FLASH_SALE_ITEM_CACHE_KEY}item-1`,
        2
      );
    });

    it('should handle restore errors gracefully', async () => {
      mockCacheRepo.eval.mockRejectedValue(new Error('Redis error'));

      await expect(service._restoreStockAtomic('item-1', 2))
        .resolves
        .not
        .toThrow();
    });
  });

  describe('_getFlashSaleItem', () => {
    it('should return item from cache', async () => {
      const mockItem = {
        id: 'item-1',
        name: 'Test Item',
        status: FlashSaleItemStatus.ACTIVE,
      };

      mockCacheRepo.get.mockResolvedValue(JSON.stringify(mockItem));

      const result = await service._getFlashSaleItem('item-1');

      expect(result).toEqual(mockItem);
      expect(mockCacheRepo.get).toHaveBeenCalledWith(`${FLASH_SALE_ITEM_CACHE_KEY}item-1`);
    });

    it('should throw ItemNotFoundError if item not in cache', async () => {
      mockCacheRepo.get.mockResolvedValue(null);

      await expect(service._getFlashSaleItem('item-1'))
        .rejects
        .toThrow(ItemNotFoundError);
    });
  });

  describe('_getFlashSaleItemTimeLeft', () => {
    it('should return time left in seconds', async () => {
      const mockItem = {
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
      } as any;

      const result = await service._getFlashSaleItemTimeLeft(mockItem);

      expect(result).toBeGreaterThan(3500);
      expect(result).toBeLessThan(3700);
    });

    it('should return 0 if item has ended', async () => {
      const mockItem = {
        timeEnd: new Date(Date.now() - 3600000).toISOString(),
      } as any;

      const result = await service._getFlashSaleItemTimeLeft(mockItem);

      expect(result).toBe(0);
    });
  });

  describe('_checkItemActiveStatus', () => {
    it('should return true if item is active', async () => {
      const mockItem = {
        id: 'item-1',
        status: FlashSaleItemStatus.ACTIVE,
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
      };

      mockCacheRepo.get.mockResolvedValue(JSON.stringify(mockItem));

      const result = await service._checkItemActiveStatus('item-1');

      expect(result).toBe(true);
    });

    it('should throw ItemNotActiveError if item is not active', async () => {
      const mockItem = {
        id: 'item-1',
        status: FlashSaleItemStatus.UPCOMING,
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
      };

      mockCacheRepo.get.mockResolvedValue(JSON.stringify(mockItem));

      await expect(service._checkItemActiveStatus('item-1'))
        .rejects
        .toThrow(ItemNotActiveError);
    });

    it('should throw ItemNotActiveError if item has ended', async () => {
      const mockItem = {
        id: 'item-1',
        status: FlashSaleItemStatus.ACTIVE,
        timeEnd: new Date(Date.now() - 1000).toISOString(),
      };

      mockCacheRepo.get.mockResolvedValue(JSON.stringify(mockItem));

      await expect(service._checkItemActiveStatus('item-1'))
        .rejects
        .toThrow(ItemNotActiveError);
    });
  });

  describe('_getFlashSaleItemCacheKey', () => {
    it('should return correct cache key', () => {
      const result = service._getFlashSaleItemCacheKey('item-1');

      expect(result).toBe(`${FLASH_SALE_ITEM_CACHE_KEY}item-1`);
    });
  });
});