import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert';
import express from 'express';
import request from 'supertest';
import { createRepositories } from '../src/repositories';
import createRoutes from '../src/routes';
import config from '../src/config';

describe('Flash Sale API Integration Tests', () => {
    let app: express.Application;
    let repositories: any;

    before(async () => {
        // Setup app
        app = express();
        app.use(express.json());

        // Initialize repositories
        repositories = await createRepositories(config);

        // Register routes
        createRoutes({
            app,
            config,
            repositories
        });
    });

    after(async () => {
        // Cleanup: close Redis connection
        if (repositories?.cacheRepository.getClient()) {
            await repositories.cacheRepository.getClient().quit();
        }
    });

    beforeEach(async () => {
        // Clear Redis data between tests
        if (repositories?.cacheRepository) {
            await repositories.cacheRepository.getClient().flushDb();
        }
    });

    describe('GET /health', () => {
        it('should return healthy status', async () => {
            const response = await request(app)
                .get('/health')
                .expect(200);

            assert.strictEqual(response.body.status, 'OK');
        });
    });

    describe('POST /flash-sale-item', () => {
        it('should return item details and purchase status', async () => {
            const response = await request(app)
                .post('/flash-sale-item')
                .send({ itemId: 'test-item-1', userId: 'user-123' })
                .expect(200);

            assert.ok(response.body);
        });

        it('should handle missing request body', async () => {
            const response = await request(app)
                .post('/flash-sale-item')
                .send({})
                .expect(400);

            assert.strictEqual(response.body.errors.length, 2);
            assert.strictEqual(response.body.errorCode, 'BAD_REQUEST');
        });

        it('should handle invalid data gracefully', async () => {
            const response = await request(app)
                .post('/flash-sale-item')
                .send({ invalidField: 'test' })
                .expect(400);

            const resInvalidData = response.body.errors.findIndex(error => error.type === 'unknown_fields');   

            assert.strictEqual(resInvalidData != -1, true);
            assert.strictEqual(response.body.errorCode, 'BAD_REQUEST');
        });

        // Edge case: null values
        it('should handle null itemId', async () => {
            const response = await request(app)
                .post('/flash-sale-item')
                .send({ itemId: null, userId: 'user-123' })
                .expect(400);

            assert.strictEqual(response.body.errorCode, 'BAD_REQUEST');
        });

        it('should handle null userId', async () => {
            const response = await request(app)
                .post('/flash-sale-item')
                .send({ itemId: 'test-item', userId: null })
                .expect(400);

            assert.strictEqual(response.body.errorCode, 'BAD_REQUEST');
        });

        // Edge case: undefined values
        it('should handle undefined values', async () => {
            const response = await request(app)
                .post('/flash-sale-item')
                .send({ itemId: undefined, userId: undefined })
                .expect(400);

            assert.strictEqual(response.body.errorCode, 'BAD_REQUEST');
            assert.strictEqual(response.body.errors.length, 2); 
        });

        // Edge case: empty strings
        it('should handle empty string itemId', async () => {
            const response = await request(app)
                .post('/flash-sale-item')
                .send({ itemId: '', userId: 'user-123' })
                .expect(400);

            assert.strictEqual(response.body.errorCode, 'BAD_REQUEST');
        });

        it('should handle empty string userId', async () => {
            const response = await request(app)
                .post('/flash-sale-item')
                .send({ itemId: 'test-item', userId: '' })
                .expect(400);

            assert.strictEqual(response.body.errorCode, 'BAD_REQUEST');
        });

        // Edge case: special characters
        it('should handle special characters in itemId', async () => {
            const specialChars = ['item-<script>', 'item-"; DROP TABLE;--', 'item-\n\r\t'];
            
            for (const itemId of specialChars) {
                await request(app)
                    .post('/flash-sale-item')
                    .send({ itemId, userId: 'user-123' });
                // Should not crash
            }
        });

        // Edge case: very long strings
        it('should handle extremely long itemId', async () => {
            const longId = 'a'.repeat(10000);
            
            await request(app)
                .post('/flash-sale-item')
                .send({ itemId: longId, userId: 'user-123' });
            // Should not crash
        });

        // Edge case: malformed JSON
        it('should handle malformed JSON', async () => {
            await request(app)
                .post('/flash-sale-item')
                .set('Content-Type', 'application/json')
                .send('{ invalid json }')
                .expect(400);
        });
    });

    describe('Flash Sale Item Service', () => {
        it('should track item availability in Redis', async () => {
            const itemId = 'flash-item-100';
            const initialStock = 50;

            await repositories.cacheRepository.set(`stock:${itemId}`, initialStock);

            const stock = await repositories.cacheRepository.get(`stock:${itemId}`);

            assert.strictEqual(parseInt(stock), initialStock);
        });

        // Edge case: very large stock numbers
        it('should handle large stock numbers', async () => {
            const itemId = 'flash-item-large';
            const largeStock = 1000000;
            
            await repositories.cacheRepository.set(`stock:${itemId}`, largeStock);
            
            const stock = await repositories.cacheRepository.get(`stock:${itemId}`);
            assert.strictEqual(parseInt(stock), largeStock);
        });

        // Edge case: stock value of 0
        it('should handle zero stock correctly', async () => {
            const itemId = 'flash-item-zero';
            
            await repositories.cacheRepository.set(`stock:${itemId}`, 0);
            
            const stock = await repositories.cacheRepository.get(`stock:${itemId}`);
            assert.strictEqual(parseInt(stock), 0);
        });
    });

    describe('Data Integrity Edge Cases', () => {
        // Edge case: corrupted data in Redis
        it('should handle non-numeric stock values', async () => {
            const itemId = 'flash-item-corrupt';
            
            await repositories.cacheRepository.set(`stock:${itemId}`, 'not-a-number');
            
            const stock = await repositories.cacheRepository.get(`stock:${itemId}`);
            assert.ok(isNaN(parseInt(stock)));
        });

        // Edge case: missing stock key
        it('should handle missing stock key', async () => {
            const itemId = 'non-existent-item';
            
            const stock = await repositories.cacheRepository.get(`stock:${itemId}`);
            assert.strictEqual(stock, null);
        });

        // Edge case: TTL expiration
        it('should handle expired keys', async () => {
            const itemId = 'flash-item-ttl';
            
            await repositories.cacheRepository.set(`stock:${itemId}`, "10", 1);
            
            // Wait for expiration
            await new Promise(resolve => setTimeout(resolve, 1100));
            
            const stock = await repositories.cacheRepository.get(`stock:${itemId}`);
            assert.strictEqual(stock, null);
        });
    });

    describe('Error Handling', () => {
        // Edge case: Redis timeout
        it('should handle slow Redis responses', async () => {
            // This would require mocking or using a Redis proxy
            // Placeholder for timeout testing
        });

        // Edge case: partial Redis failures
        it('should handle partial Redis command failures', async () => {
            const itemId = 'flash-item-partial';
            
            // Set stock
            await repositories.cacheRepository.set(`stock:${itemId}`, 10);
            
            // Simulate a scenario where one Redis operation might fail
            // This is a placeholder - actual implementation would require mocking
        });

        it('should handle Redis connection errors gracefully', async () => {
            await repositories.cacheRepository.getClient().quit();

            const response = await request(app)
                .post('/flash-sale-item')
                .send({ itemId: 'test-item', userId: 'user-1' })
                .expect(500);

            assert.strictEqual(response.body.errorCode, 'INTERNAL_SERVER_ERROR');
        });
    });
});