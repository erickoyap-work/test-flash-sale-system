import FlashSaleItemService from '../../../src/services/flash-sale-item';
import { CacheRepository } from '../../../src/repositories';
import { FlashSaleItem } from '../../../src/schema/flash-sale-item';
import { 
  FlashSaleItemStatus, 
  PurchaseStatus,
  FLASH_SALE_ITEM_CACHE_KEY,
  PURCHASE_STATUS_USER_CACHE_KEY,
  FLASH_SALE_ITEM_CURRENT
} from '../../../src/const/flash-sale-item';

// Mock the CacheRepository
jest.mock('../../../src/repositories');

describe('FlashSaleItemService', () => {
  let service: FlashSaleItemService;
  let mockCacheRepo: jest.Mocked<CacheRepository>;

  beforeEach(() => {
    // Create mock instance
    mockCacheRepo = new CacheRepository({} as any) as jest.Mocked<CacheRepository>;
    
    // Create service with context object
    const context = {
      repositories: {
        cacheRepository: mockCacheRepo
      }
    };
    
    service = new FlashSaleItemService(context);

    jest.clearAllMocks();
  });

  describe('getPurchaseStatus', () => {
    it('should return purchase status from cache if exists', async () => {
      const itemId = 'item-1';
      const userId = 'user-1';
      const expectedStatus = PurchaseStatus.SUCCESS;
      
      const cacheKey = `${FLASH_SALE_ITEM_CACHE_KEY}${itemId}:${PURCHASE_STATUS_USER_CACHE_KEY}${userId}`;
      const cachedData = JSON.stringify({ status: expectedStatus });

      mockCacheRepo.get.mockResolvedValue(cachedData);

      const result = await service.getPurchaseStatus(itemId, userId);

      expect(result).toBe(expectedStatus);
      expect(mockCacheRepo.get).toHaveBeenCalledWith(cacheKey);
    });

    it('should return NONE if no purchase status in cache', async () => {
      const itemId = 'item-1';
      const userId = 'user-1';

      mockCacheRepo.get.mockResolvedValue(null);

      const result = await service.getPurchaseStatus(itemId, userId);

      expect(result).toBe(PurchaseStatus.NONE);
    });

    it('should return PENDING if user has pending purchase', async () => {
      const itemId = 'item-1';
      const userId = 'user-1';
      
      mockCacheRepo.get.mockResolvedValue(JSON.stringify({ status: PurchaseStatus.PENDING }));

      const result = await service.getPurchaseStatus(itemId, userId);

      expect(result).toBe(PurchaseStatus.PENDING);
    });

    it('should return FAILED if user purchase failed', async () => {
      const itemId = 'item-1';
      const userId = 'user-1';
      
      mockCacheRepo.get.mockResolvedValue(JSON.stringify({ status: PurchaseStatus.FAILED }));

      const result = await service.getPurchaseStatus(itemId, userId);

      expect(result).toBe(PurchaseStatus.FAILED);
    });
  });

  describe('setItem', () => {
    it('should set flash sale item with correct expiry for UPCOMING status', async () => {
        const futureStart = new Date(Date.now() + 3600000).toISOString();
        const futureEnd = new Date(Date.now() + 7200000).toISOString();  

        const item: FlashSaleItem = {
            id: 'item-1',
            name: 'Test Product',
            description: 'Test Description',
            image: 'test.jpg',
            status: FlashSaleItemStatus.UPCOMING,
            timeStart: futureStart,
            timeEnd: futureEnd,
            quantity: 100,
            price: 100,
            salePrice: 50,
        };

        mockCacheRepo.set.mockResolvedValue(undefined);

        const result = await service.setItem(item);

        expect(result).toBe('item-1');
        expect(mockCacheRepo.set).toHaveBeenCalledTimes(2);
        
        const firstCall = mockCacheRepo.set.mock.calls[0];
        expect(firstCall[0]).toBe(`${FLASH_SALE_ITEM_CACHE_KEY}${item.id}`);
        expect(firstCall[1]).toBe(JSON.stringify(item));
        expect(firstCall[2]).toBeGreaterThan(3500);
        expect(firstCall[2]).toBeLessThan(3700);

        const secondCall = mockCacheRepo.set.mock.calls[1];
        expect(secondCall[0]).toBe(FLASH_SALE_ITEM_CURRENT);
        expect(secondCall[1]).toBe(JSON.stringify(item));
    });

    it('should set flash sale item with correct expiry for ACTIVE status', async () => {
        const pastStart = new Date(Date.now() - 1800000).toISOString();
        const futureEnd = new Date(Date.now() + 1800000).toISOString();
        
        const item: FlashSaleItem = {
            id: 'item-2',
            name: 'Active Product',
            description: 'Active Description',
            image: 'active.jpg',
            status: FlashSaleItemStatus.ACTIVE,
            timeStart: pastStart,
            timeEnd: futureEnd,
            quantity: 50,
            price: 200,
            salePrice: 100,
        };

        mockCacheRepo.set.mockResolvedValue(undefined);

        await service.setItem(item);

        const firstCall = mockCacheRepo.set.mock.calls[0];
        expect(firstCall[2]).toBeGreaterThan(1700);
        expect(firstCall[2]).toBeLessThan(1900);
    });

    it('should set undefined expiry for ended flash sale', async () => {
        const pastStart = new Date(Date.now() - 7200000).toISOString();  // ✅ toISOString()
        const pastEnd = new Date(Date.now() - 3600000).toISOString();    // ✅ toISOString()
        
        const item: FlashSaleItem = {
            id: 'item-3',
            name: 'Expired Product',
            description: 'Expired Description',
            image: 'expired.jpg',
            status: FlashSaleItemStatus.EXPIRED,
            timeStart: pastStart,
            timeEnd: pastEnd,
            quantity: 0,
            price: 150,
            salePrice: 75,
        };

        mockCacheRepo.set.mockResolvedValue(undefined);

        await service.setItem(item);

        const firstCall = mockCacheRepo.set.mock.calls[0];
        expect(firstCall[2]).toBeUndefined();
    });
});

describe('getCurrentItem', () => {
    it('should return current flash sale item from cache', async () => {
        const currentItem: FlashSaleItem = {
            id: 'current-1',
            name: 'Current Sale',
            description: 'Current active sale',
            image: 'current.jpg',
            status: FlashSaleItemStatus.ACTIVE,
            timeStart: new Date(Date.now() - 1800000).toISOString(),
            timeEnd: new Date(Date.now() + 1800000).toISOString(), 
            quantity: 50,
            price: 100,
            salePrice: 50,
        };

        // Mock both cache calls
        mockCacheRepo.get
        .mockResolvedValueOnce(JSON.stringify(currentItem)) // First call: FLASH_SALE_ITEM_CURRENT
        .mockResolvedValueOnce(JSON.stringify(currentItem)); // Second call: specific item cache

        const result = await service.getCurrentItem();

        expect(result).toEqual(currentItem);
        expect(mockCacheRepo.get).toHaveBeenCalledWith(FLASH_SALE_ITEM_CURRENT);
        expect(mockCacheRepo.get).toHaveBeenCalledWith(`${FLASH_SALE_ITEM_CACHE_KEY}current-1`);
    });

    it('should return empty object if no current flash sale', async () => {
        mockCacheRepo.get.mockResolvedValue(null);

        const result = await service.getCurrentItem();

        expect(result).toEqual({});
    });
});

    describe('getItemAndPurchaseStatus', () => {
        it('should return item and purchase status', async () => {
            const currentItem: FlashSaleItem = {
                id: 'item-1',
                name: 'Current Sale',
                description: 'Active sale',
                image: 'current.jpg',
                status: FlashSaleItemStatus.ACTIVE,
                timeStart: new Date(Date.now() - 1800000).toISOString(),
                timeEnd: new Date(Date.now() + 1800000).toISOString(),
                quantity: 50,
                price: 100,
                salePrice: 50
            };

            const userId = 'user-123';
            const purchaseStatus = PurchaseStatus.SUCCESS;

            // Mock getCurrentItem calls
            mockCacheRepo.get
                .mockResolvedValueOnce(JSON.stringify(currentItem)) // FLASH_SALE_ITEM_CURRENT
                .mockResolvedValueOnce(JSON.stringify(currentItem)) // Specific item
                .mockResolvedValueOnce(JSON.stringify({ status: purchaseStatus })); // Purchase status

            const result = await service.getItemAndPurchaseStatus({ userId });

            expect(result).toEqual({
                item: currentItem,
                purchaseStatus: purchaseStatus,
            });
        });

        it('should return NONE purchase status if not found', async () => {
            const currentItem: FlashSaleItem = {
                id: 'item-1',
                name: 'Current Sale',
                description: 'Active sale',
                image: 'current.jpg',
                status: FlashSaleItemStatus.ACTIVE,
                timeStart: new Date(Date.now() - 1800000).toISOString(),
                timeEnd: new Date(Date.now() + 1800000).toISOString(),
                quantity: 50,
                price: 100,
                salePrice: 50
            };

            const userId = 'user-123';

            // Mock getCurrentItem calls + no purchase status
            mockCacheRepo.get
                .mockResolvedValueOnce(JSON.stringify(currentItem)) // FLASH_SALE_ITEM_CURRENT
                .mockResolvedValueOnce(JSON.stringify(currentItem)) // Specific item
                .mockResolvedValueOnce(null); // No purchase status

            const result = await service.getItemAndPurchaseStatus({ userId });

            expect(result).toEqual({
                item: currentItem,
                purchaseStatus: PurchaseStatus.NONE,
            });
        });
    });
});