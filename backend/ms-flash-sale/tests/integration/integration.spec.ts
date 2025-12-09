import request from 'supertest';
import express from 'express';
import jwt from 'jsonwebtoken';
import { RedisRepository } from '../../src/repositories/redis';
import { CacheRepository } from '../../src/repositories/cache';
import { AuthRepository } from '../../src/repositories/auth';
import createFlashSaleItemRoutes from '../../src/routes/flash-sale-item';
import { FlashSaleItem } from '../../src/schema/flash-sale-item';
import { FLASH_SALE_ITEM_CACHE_KEY, FlashSaleItemStatus, PURCHASE_STATUS_USER_CACHE_KEY, PurchaseStatus } from '../../src/const/flash-sale-item';

describe('Flash Sale Item Integration Tests', () => {
  let app: express.Application;
  let redisRepository: RedisRepository;
  let cacheRepository: CacheRepository;
  let authRepository: AuthRepository;
  let redisClient: any;

  const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
  const REDIS_PORT = process.env.REDIS_PORT || '6379';
  const JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-key';
  
  const TEST_USER_ID = 'test-user-123';
  const TEST_USER_EMAIL = 'test@example.com';

  // Helper function to create a valid JWT token
  const createTestToken = (userId: string = TEST_USER_ID, email: string = TEST_USER_EMAIL) => {
    return jwt.sign(
      { userId, email },
      JWT_SECRET,
      { expiresIn: '1h' }
    );
  };

  // Helper function to create a flash sale item
  const createTestFlashSaleItem = (overrides: Partial<FlashSaleItem> = {}): FlashSaleItem => {
    const now = new Date();
    const futureStart = new Date(now.getTime() + 60 * 60 * 1000); // 1 hour from now
    const futureEnd = new Date(now.getTime() + 2 * 60 * 60 * 1000); // 2 hours from now

    return {
      id: 'flash-item-001',
      image: '/headphone4.webp',
      name: 'EarFun S1 Kids Wired Headphones',
      description: 'High-quality noise-canceling headphones with 30-hour battery life',
      salePrice: 99.99,
      price: 599.99,
      quantity: 100,
      status: FlashSaleItemStatus.UPCOMING,
      timeStart: futureStart.toISOString(),
      timeEnd: futureEnd.toISOString(),
      ...overrides,
    };
  };

  beforeAll(async () => {
    // Initialize repositories
    console.log(REDIS_HOST, REDIS_PORT);
    redisRepository = new RedisRepository({ REDIS_HOST, REDIS_PORT });
    await redisRepository.connect();
    
    cacheRepository = new CacheRepository(redisRepository);
    authRepository = new AuthRepository({ config: { JWT_SECRET } });

    redisClient = redisRepository.getClient();

    // Setup Express app
    app = express();
    app.use(express.json());

    const context = {
      app,
      repositories: {
        cacheRepository,
        authRepository,
      },
    };

    createFlashSaleItemRoutes(context);
  });

  afterAll(async () => {
    // Cleanup and close connection
    if (redisClient) {
      await redisClient.flushDb();
      await redisRepository.disconnect();
    }
  });

  beforeEach(async () => {
    // Clean Redis before each test
    if (redisClient) {
      await redisClient.flushDb();
    }
  });

  describe('POST /flash-sale-item/register', () => {
    it('should register a new flash sale item in Redis', async () => {
      const flashSaleItem = createTestFlashSaleItem();

      const response = await request(app)
        .post('/flash-sale-item/register')
        .send(flashSaleItem)
        .expect(200);

      expect(response.text).toContain('Successfully set flash sale item');
      expect(response.text).toContain(flashSaleItem.id);
    });

    it('should store flash sale item in Redis with correct key', async () => {
      const flashSaleItem = createTestFlashSaleItem();

      await request(app)
        .post('/flash-sale-item/register')
        .send(flashSaleItem)
        .expect(200);

      // Verify item exists in Redis
      const storedItem = await redisClient.get(`${FLASH_SALE_ITEM_CACHE_KEY}${flashSaleItem.id}`);
      expect(storedItem).toBeDefined();
      
      const parsedItem = JSON.parse(storedItem);
      expect(parsedItem.id).toBe(flashSaleItem.id);
      expect(parsedItem.name).toBe(flashSaleItem.name);
      expect(parsedItem.salePrice).toBe(flashSaleItem.salePrice);
    });

    it('should set current flash sale item key', async () => {
      const flashSaleItem = createTestFlashSaleItem();

      await request(app)
        .post('/flash-sale-item/register')
        .send(flashSaleItem)
        .expect(200);

      // Verify current item key exists
      const currentItem = await redisClient.get('flash_sale_item_current');
      expect(currentItem).toBeDefined();
      
      const parsedItem = JSON.parse(currentItem);
      expect(parsedItem.id).toBe(flashSaleItem.id);
    });

    it('should set TTL for UPCOMING flash sale item', async () => {
      const flashSaleItem = createTestFlashSaleItem({
        status: FlashSaleItemStatus.UPCOMING,
      });

      await request(app)
        .post('/flash-sale-item/register')
        .send(flashSaleItem)
        .expect(200);

      // Verify TTL is set
      const ttl = await redisClient.ttl(`${FLASH_SALE_ITEM_CACHE_KEY}${flashSaleItem.id}`);
      expect(ttl).toBeGreaterThan(0);
    });

    it('should set TTL for ACTIVE flash sale item', async () => {
      const now = new Date();
      const pastStart = new Date(now.getTime() - 60 * 60 * 1000); // 1 hour ago
      const futureEnd = new Date(now.getTime() + 60 * 60 * 1000); // 1 hour from now

      const flashSaleItem = createTestFlashSaleItem({
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: pastStart.toISOString(),
        timeEnd: futureEnd.toISOString(),
      });

      await request(app)
        .post('/flash-sale-item/register')
        .send(flashSaleItem)
        .expect(200);

      // Verify TTL is set
      const ttl = await redisClient.ttl(`${FLASH_SALE_ITEM_CACHE_KEY}${flashSaleItem.id}`);
      expect(ttl).toBeGreaterThan(0);
    });

    it('should handle multiple flash sale items', async () => {
      const item1 = createTestFlashSaleItem({ id: 'item-001' });
      const item2 = createTestFlashSaleItem({ id: 'item-002' });

      await request(app)
        .post('/flash-sale-item/register')
        .send(item1)
        .expect(200);

      await request(app)
        .post('/flash-sale-item/register')
        .send(item2)
        .expect(200);

      // Verify both items exist
      const stored1 = await redisClient.get('${FLASH_SALE_ITEM_CACHE_KEY}item-001');
      const stored2 = await redisClient.get('${FLASH_SALE_ITEM_CACHE_KEY}item-002');

      expect(stored1).toBeDefined();
      expect(stored2).toBeDefined();
    });

    it('should overwrite existing flash sale item', async () => {
      const item = createTestFlashSaleItem();

      // Register first time
      await request(app)
        .post('/flash-sale-item/register')
        .send(item)
        .expect(200);

      // Update and register again
      const updatedItem = { ...item, salePrice: 79.99 };
      await request(app)
        .post('/flash-sale-item/register')
        .send(updatedItem)
        .expect(200);

      // Verify updated price
      const storedItem = await redisClient.get(`${FLASH_SALE_ITEM_CACHE_KEY}${item.id}`);
      const parsedItem = JSON.parse(storedItem);
      expect(parsedItem.salePrice).toBe(79.99);
    });
  });

  describe('GET /flash-sale-item - Authentication Required', () => {
    it('should require authentication token', async () => {
      const response = await request(app)
        .get('/flash-sale-item')
        .expect(401);

      expect(response.body.errorCode).toBe('UNAUTHORIZED');
    });

    it('should reject invalid token', async () => {
      const response = await request(app)
        .get('/flash-sale-item')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body.errorCode).toBe('INVALID_TOKEN');
    });

    it('should accept valid JWT token', async () => {
      // First, register a flash sale item
      const flashSaleItem = createTestFlashSaleItem();
      await request(app)
        .post('/flash-sale-item/register')
        .send(flashSaleItem)
        .expect(200);

      const token = createTestToken();

      const response = await request(app)
        .get('/flash-sale-item')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.item).toBeDefined();
    });
  });

  describe('GET /flash-sale-item - Get Current Item', () => {
    it('should return current flash sale item', async () => {
      const flashSaleItem = createTestFlashSaleItem();
      
      await request(app)
        .post('/flash-sale-item/register')
        .send(flashSaleItem)
        .expect(200);

      const token = createTestToken();

      const response = await request(app)
        .get('/flash-sale-item')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.item).toBeDefined();
      expect(response.body.item.id).toBe(flashSaleItem.id);
      expect(response.body.item.name).toBe(flashSaleItem.name);
    });

    it('should return purchase status NONE when no purchase exists', async () => {
      const flashSaleItem = createTestFlashSaleItem();
      
      await request(app)
        .post('/flash-sale-item/register')
        .send(flashSaleItem)
        .expect(200);

      const token = createTestToken();

      const response = await request(app)
        .get('/flash-sale-item')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.purchaseStatus).toBe(PurchaseStatus.NONE);
    });

    it('should return empty object when no current item exists', async () => {
      const token = createTestToken();

      const response = await request(app)
        .get('/flash-sale-item')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.item).toEqual({});
    });
  });

  describe('Purchase Status Tracking', () => {
    it('should track purchase status in Redis', async () => {
      const flashSaleItem = createTestFlashSaleItem();
      
      await request(app)
        .post('/flash-sale-item/register')
        .send(flashSaleItem)
        .expect(200);

      // Manually set purchase status
      const purchaseStatusKey = `${FLASH_SALE_ITEM_CACHE_KEY}${flashSaleItem.id}:${PURCHASE_STATUS_USER_CACHE_KEY}${TEST_USER_ID}`;
      await redisClient.set(
        purchaseStatusKey,
        JSON.stringify({ status: PurchaseStatus.PENDING })
      );

      const token = createTestToken();

      const response = await request(app)
        .get('/flash-sale-item')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.purchaseStatus).toBe(PurchaseStatus.PENDING);
    });

    it('should return different purchase status for different users', async () => {
      const flashSaleItem = createTestFlashSaleItem();
      
      await request(app)
        .post('/flash-sale-item/register')
        .send(flashSaleItem)
        .expect(200);

      // Set purchase status for user1
      const user1Id = 'user-001';
      const purchaseStatusKey1 = `${FLASH_SALE_ITEM_CACHE_KEY}${flashSaleItem.id}:${PURCHASE_STATUS_USER_CACHE_KEY}${user1Id}`;
      await redisClient.set(
        purchaseStatusKey1,
        JSON.stringify({ status: PurchaseStatus.SUCCESS })
      );

      // Set purchase status for user2
      const user2Id = 'user-002';
      const purchaseStatusKey2 = `${FLASH_SALE_ITEM_CACHE_KEY}${flashSaleItem.id}:${PURCHASE_STATUS_USER_CACHE_KEY}${user2Id}`;
      await redisClient.set(
        purchaseStatusKey2,
        JSON.stringify({ status: PurchaseStatus.PENDING })
      );

      // Check user1
      const token1 = createTestToken(user1Id, 'user1@example.com');
      const response1 = await request(app)
        .get('/flash-sale-item')
        .set('Authorization', `Bearer ${token1}`)
        .expect(200);

      expect(response1.body.purchaseStatus).toBe(PurchaseStatus.SUCCESS);

      // Check user2
      const token2 = createTestToken(user2Id, 'user2@example.com');
      const response2 = await request(app)
        .get('/flash-sale-item')
        .set('Authorization', `Bearer ${token2}`)
        .expect(200);

      expect(response2.body.purchaseStatus).toBe(PurchaseStatus.PENDING);
    });
  });

  describe('Concurrent Access', () => {
    it('should handle multiple concurrent GET requests', async () => {
      const flashSaleItem = createTestFlashSaleItem();
      
      await request(app)
        .post('/flash-sale-item/register')
        .send(flashSaleItem)
        .expect(200);

      const token = createTestToken();

      const requests = Array(10).fill(null).map(() =>
        request(app)
          .get('/flash-sale-item')
          .set('Authorization', `Bearer ${token}`)
      );

      const responses = await Promise.all(requests);

      responses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body.item.id).toBe(flashSaleItem.id);
      });
    });

    it('should handle concurrent registrations', async () => {
      const items = Array(5).fill(null).map((_, i) => 
        createTestFlashSaleItem({ id: `item-${i}` })
      );

      const requests = items.map(item =>
        request(app)
          .post('/flash-sale-item/register')
          .send(item)
      );

      const responses = await Promise.all(requests);

      responses.forEach(response => {
        expect(response.status).toBe(200);
      });

      // Verify all items stored
      for (const item of items) {
        const stored = await redisClient.get(`${FLASH_SALE_ITEM_CACHE_KEY}${item.id}`);
        expect(stored).toBeDefined();
      }
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid request body for registration', async () => {
      const response = await request(app)
        .post('/flash-sale-item/register')
        .send({})
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should handle Redis connection errors gracefully', async () => {
      // This would require mocking or manual disconnection
      // Skip for now as it would break other tests
    });
  });

  describe('Flash Sale Item Status Transitions', () => {
    it('should handle UPCOMING status', async () => {
      const item = createTestFlashSaleItem({
        status: FlashSaleItemStatus.UPCOMING,
      });

      await request(app)
        .post('/flash-sale-item/register')
        .send(item)
        .expect(200);

      const stored = await redisClient.get(`${FLASH_SALE_ITEM_CACHE_KEY}${item.id}`);
      const parsed = JSON.parse(stored);
      expect(parsed.status).toBe(FlashSaleItemStatus.UPCOMING);
    });

    it('should handle ACTIVE status', async () => {
      const now = new Date();
      const item = createTestFlashSaleItem({
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date(now.getTime() - 3600000).toISOString(),
        timeEnd: new Date(now.getTime() + 3600000).toISOString(),
      });

      await request(app)
        .post('/flash-sale-item/register')
        .send(item)
        .expect(200);

      const stored = await redisClient.get(`${FLASH_SALE_ITEM_CACHE_KEY}${item.id}`);
      const parsed = JSON.parse(stored);
      expect(parsed.status).toBe(FlashSaleItemStatus.ACTIVE);
    });

    it('should handle ENDED status', async () => {
      const item = createTestFlashSaleItem({
        status: FlashSaleItemStatus.ENDED,
      });

      await request(app)
        .post('/flash-sale-item/register')
        .send(item)
        .expect(200);

      const stored = await redisClient.get(`${FLASH_SALE_ITEM_CACHE_KEY}${item.id}`);
      const parsed = JSON.parse(stored);
      expect(parsed.status).toBe(FlashSaleItemStatus.ENDED);
    });
  });
});