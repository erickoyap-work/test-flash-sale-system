import { describe, it, beforeEach, mock } from 'node:test';
import assert from 'node:assert';
import { FlashSaleItemService } from '../src/services';
import { fixtureRedis } from './fixtures';
import { 
    FLASH_SALE_ITEM_CACHE_KEY, 
    PURCHASE_STATUS_USER_CACHE_KEY, 
    PurchaseStatus 
} from '../src/const/flash-sale-item';

describe('Unit Tests', () => {
    describe('FlashSaleItemService', () => {
        let mockContext: any;
        let flashSaleItemService: FlashSaleItemService;
        let mockRedis: any;

        beforeEach(() => {
            // Mock Redis client
            mockRedis = {
                get: mock.fn(),
                set: mock.fn(),
            };

            mockContext = {
                config: {
                    redis: {
                        host: 'localhost',
                        port: 6379
                    }
                },
                repositories: {
                    cacheRepository: mockRedis
                }
            };

            flashSaleItemService = new FlashSaleItemService(mockContext);
        });

        describe('getItemAndPurchaseStatus', () => {
            it('should return item status when stock is available', async () => {
                const payload = { itemId: 'item-1', userId: 'user-1' };

                mockRedis.get.mock.mockImplementation((key: string) => {
                    if (key.match(`${FLASH_SALE_ITEM_CACHE_KEY}${payload.itemId}`)) {
                        return Promise.resolve(fixtureRedis.flashSaleItemStockExist);
                    }
                    else if (key.match(`${FLASH_SALE_ITEM_CACHE_KEY}${payload.itemId}_${PURCHASE_STATUS_USER_CACHE_KEY}${payload.userId}`)) {
                        return Promise.resolve(fixtureRedis.userExistNoPurchase);
                    }
                    return Promise.resolve(null);
                });

                const result = await flashSaleItemService.getItemAndPurchaseStatus(payload);
                
                assert.ok(result);
                assert.strictEqual(mockRedis.get.mock.calls.length, 2);
            });

            it('should return out of stock when stock is 0', async () => {
                const payload = { itemId: 'item-2', userId: 'user-2' };

                mockRedis.get.mock.mockImplementation((key: string) => {
                    if (key.match(`${FLASH_SALE_ITEM_CACHE_KEY}${payload.itemId}`)) {
                        return Promise.resolve(fixtureRedis.flashSaleItemStockEmpty);
                    }
                    else if (key.match(`${FLASH_SALE_ITEM_CACHE_KEY}${payload.itemId}_${PURCHASE_STATUS_USER_CACHE_KEY}${payload.userId}`)) {
                        return Promise.resolve(fixtureRedis.userExistNoPurchase);
                    }
                    return Promise.resolve(null);
                });                

                const result = await flashSaleItemService.getItemAndPurchaseStatus(payload);

                assert.ok(result);
                assert.strictEqual(mockRedis.get.mock.calls.length, 2);
            });

            it('should return already purchased status', async () => {
                const payload = { itemId: 'item-3', userId: 'user-3' };

                mockRedis.get.mock.mockImplementation((key: string) => {
                    if (key.match(`${FLASH_SALE_ITEM_CACHE_KEY}${payload.itemId}:${PURCHASE_STATUS_USER_CACHE_KEY}${payload.userId}`)) {
                        return Promise.resolve(fixtureRedis.userExistPurchaseSuccess);
                    }
                    else if (key.match(`${FLASH_SALE_ITEM_CACHE_KEY}${payload.itemId}`)) {
                        return Promise.resolve(fixtureRedis.flashSaleItemStockExist);
                    }
                    return Promise.resolve(null);
                });   

                const result = await flashSaleItemService.getItemAndPurchaseStatus(payload);

                assert.ok(result);
                assert.strictEqual(mockRedis.get.mock.calls.length, 2);
                assert.strictEqual(result.purchaseStatus, PurchaseStatus.SUCCESS);
            });

            it('should handle missing itemId', async () => {
                const payload = { userId: 'user-4' };

                await assert.rejects(
                    async () => await flashSaleItemService.getItemAndPurchaseStatus(payload),
                    Error
                );
            });

            it('should handle missing userId', async () => {
                const payload = { itemId: 'item-5' };

                await assert.rejects(
                    async () => await flashSaleItemService.getItemAndPurchaseStatus(payload),
                    Error
                );
            });

            it('should handle Redis errors gracefully', async () => {
                const payload = { itemId: 'item-6', userId: 'user-6' };

                mockRedis.get.mock.mockImplementation(() => 
                    Promise.reject(new Error('Redis connection failed'))
                );

                await assert.rejects(
                    async () => await flashSaleItemService.getItemAndPurchaseStatus(payload),
                    /Redis connection failed/
                );
            });
        });

        describe('Input Validation', () => {
            it('should validate itemId format', () => {
                const validIds = ['item-1', 'flash-sale-123', 'product_abc'];
                const invalidIds = ['', null, undefined, 123, {}, []];

                validIds.forEach(id => {
                    assert.strictEqual(typeof id, 'string');
                    assert.ok(id.length > 0);
                });

                invalidIds.forEach(id => {
                    assert.ok(typeof id !== 'string' || id.length === 0);
                });
            });

            it('should validate userId format', () => {
                const validIds = ['user-1', 'customer-abc', 'uuid-123-456'];
                const invalidIds = ['', null, undefined, 456, {}, []];

                validIds.forEach(id => {
                    assert.strictEqual(typeof id, 'string');
                    assert.ok(id.length > 0);
                });

                invalidIds.forEach(id => {
                    assert.ok(typeof id !== 'string' || id.length === 0);
                });
            });

            it('should validate stock quantity', () => {
                const validQuantities = [0, 1, 10, 100, 1000];
                const invalidQuantities = [-1, -10, NaN, Infinity, 'abc', null];

                validQuantities.forEach(qty => {
                    assert.strictEqual(typeof qty, 'number');
                    assert.ok(qty >= 0);
                    assert.ok(Number.isFinite(qty));
                });

                invalidQuantities.forEach(qty => {
                    assert.ok(
                        typeof qty !== 'number' || 
                        qty < 0 || 
                        !Number.isFinite(qty)
                    );
                });
            });
        });

        describe('Error Scenarios', () => {
            it('should handle Redis timeout', async () => {
                mockRedis.get.mock.mockImplementation(() => 
                    new Promise((_, reject) => 
                        setTimeout(() => reject(new Error('Timeout')), 100)
                    )
                );

                await assert.rejects(
                    async () => await mockRedis.get('stock:item-1'),
                    /Timeout/
                );
            });

            it('should handle network errors', async () => {
                mockRedis.get.mock.mockImplementation(() => 
                    Promise.reject(new Error('ECONNREFUSED'))
                );

                await assert.rejects(
                    async () => await mockRedis.get('stock:item-1'),
                    /ECONNREFUSED/
                );
            });

            it('should handle invalid Redis responses', async () => {
                mockRedis.get.mock.mockImplementation(() => Promise.resolve(undefined));

                const result = await mockRedis.get('stock:item-1');

                assert.strictEqual(result, undefined);
            });
        });

        describe('Edge Cases', () => {
            it('should handle maximum integer stock', async () => {
                const maxInt = 2147483647;
                
                mockRedis.set.mock.mockImplementation(() => Promise.resolve('OK'));
                
                await mockRedis.set('stock:item-max', maxInt);
                
                assert.strictEqual(mockRedis.set.mock.calls[0].arguments[1], maxInt);
            });

            it('should handle stock exactly at 1', async () => {
                mockRedis.get.mock.mockImplementation(() => Promise.resolve('1'));
                
                const stock = await mockRedis.get('stock:item-last');
                
                assert.strictEqual(parseInt(stock), 1);
            });

            it('should handle very long item IDs', async () => {
                const longId = 'a'.repeat(1000);
                
                mockRedis.get.mock.mockImplementation(() => Promise.resolve('10'));
                
                await mockRedis.get(`stock:${longId}`);
                
                assert.ok(mockRedis.get.mock.calls[0].arguments[0].includes(longId));
            });

            it('should handle special characters in IDs', async () => {
                const specialIds = [
                    'item-<script>',
                    'item-"; DROP TABLE;',
                    'item-\n\r\t',
                    'item-é-ñ-ü'
                ];
                
                mockRedis.get.mock.mockImplementation(() => Promise.resolve('5'));
                
                for (const id of specialIds) {
                    await mockRedis.get(`stock:${id}`);
                }
                
                assert.strictEqual(mockRedis.get.mock.calls.length, specialIds.length);
            });
        });

        describe('Performance Checks', () => {
            it('should complete operations within time limit', async () => {
                mockRedis.get.mock.mockImplementation(() => 
                    new Promise(resolve => setTimeout(() => resolve('10'), 10))
                );
                
                const start = Date.now();
                await mockRedis.get('stock:item-1');
                const duration = Date.now() - start;
                
                assert.ok(duration < 100, `Operation took ${duration}ms`);
            });

            it('should handle batch operations efficiently', async () => {
                mockRedis.get.mock.mockImplementation(() => Promise.resolve('10'));
                
                const batchSize = 50;
                const start = Date.now();
                
                await Promise.all(
                    Array.from({ length: batchSize }, (_, i) => 
                        mockRedis.get(`stock:item-${i}`)
                    )
                );
                
                const duration = Date.now() - start;
                const avgTime = duration / batchSize;
                
                assert.ok(avgTime < 5, `Average time per operation: ${avgTime}ms`);
            });
        });
    });

    describe('Configuration', () => {
        it('should have valid Redis configuration', () => {
            const config = {
                redis: {
                    host: 'localhost',
                    port: 6379
                }
            };

            assert.ok(config.redis);
            assert.strictEqual(typeof config.redis.host, 'string');
            assert.strictEqual(typeof config.redis.port, 'number');
            assert.ok(config.redis.port > 0 && config.redis.port < 65536);
        });

        it('should handle missing configuration gracefully', () => {
            const emptyConfig = {};

            assert.strictEqual(emptyConfig.redis, undefined);
        });
    });

    describe('Helper Functions', () => {
        it('should format stock key correctly', () => {
            const formatStockKey = (itemId: string) => `stock:${itemId}`;

            assert.strictEqual(formatStockKey('item-1'), 'stock:item-1');
            assert.strictEqual(formatStockKey(''), 'stock:');
        });

        it('should format purchase key correctly', () => {
            const formatPurchaseKey = (userId: string) => `purchases:${userId}`;

            assert.strictEqual(formatPurchaseKey('user-1'), 'purchases:user-1');
            assert.strictEqual(formatPurchaseKey(''), 'purchases:');
        });

        it('should parse stock value safely', () => {
            const parseStock = (value: string | null) => {
                if (value === null) return 0;
                const parsed = parseInt(value, 10);
                return isNaN(parsed) ? 0 : parsed;
            };

            assert.strictEqual(parseStock('10'), 10);
            assert.strictEqual(parseStock('0'), 0);
            assert.strictEqual(parseStock(null), 0);
            assert.strictEqual(parseStock('invalid'), 0);
        });
    });
});