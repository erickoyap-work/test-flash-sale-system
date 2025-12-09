import request from 'supertest';
import express from 'express';
import { validateFlashSaleItemRegisterInput } from '../../../../src/routes/validators/flash-sale-item-register-input';
import { FlashSaleItemStatus } from '../../../../src/const/flash-sale-item';

describe('validateFlashSaleItemRegisterInput', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    
    // Create a test route that uses the validator
    app.post('/test', validateFlashSaleItemRegisterInput, (req, res) => {
      res.status(200).json({ success: true });
    });
  });

  describe('Valid inputs', () => {
    it('should pass validation with all required fields', async () => {
      const validPayload = {
        id: 'item-1',
        name: 'Test Product',
        description: 'Test Description',
        image: 'test.jpg',
        status: FlashSaleItemStatus.UPCOMING,
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 100,
        price: 100,
        salePrice: 50,
      };

      const response = await request(app)
        .post('/test')
        .send(validPayload)
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should pass with ACTIVE status', async () => {
      const validPayload = {
        id: 'item-2',
        name: 'Active Product',
        description: 'Active desc',
        image: 'active.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 50,
        price: 100,
        salePrice: 50,
      };

      await request(app)
        .post('/test')
        .send(validPayload)
        .expect(200);
    });

    it('should pass with ENDED status', async () => {
      const validPayload = {
        id: 'item-3',
        name: 'Ended Product',
        description: 'Ended desc',
        image: 'ended.jpg',
        status: 'ENDED',
        timeStart: new Date(Date.now() - 7200000).toISOString(),
        timeEnd: new Date(Date.now() - 3600000).toISOString(),
        quantity: 0,
        price: 100,
        salePrice: 50,
      };

      await request(app)
        .post('/test')
        .send(validPayload)
        .expect(200);
    });

    it('should pass with quantity 0', async () => {
      const validPayload = {
        id: 'item-4',
        name: 'Zero Stock',
        description: 'No stock',
        image: 'zero.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 0,
        price: 100,
        salePrice: 50,
      };

      await request(app)
        .post('/test')
        .send(validPayload)
        .expect(200);
    });

    it('should pass with minimal valid payload', async () => {
      const validPayload = {
        id: 'item-5',
        name: 'Minimal',
        description: 'Minimal description',
        image: 'min.jpg',
        status: FlashSaleItemStatus.UPCOMING,
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
        price: 100,
        salePrice: 50,
      };

      await request(app)
        .post('/test')
        .send(validPayload)
        .expect(200);
    });
  });

  describe('Invalid inputs - Missing fields', () => {
    it('should return 400 if id is missing', async () => {
      const invalidPayload = {
        name: 'Test',
        image: 'test.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
        price: 100,
        salePrice: 50,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
      expect(response.body.errors).toBeDefined();
    });

    it('should return 400 if name is missing', async () => {
      const invalidPayload = {
        id: 'item-1',
        image: 'test.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
        price: 100,
        salePrice: 50,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if image is missing', async () => {
      const invalidPayload = {
        id: 'item-1',
        name: 'Test',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
        price: 100,
        salePrice: 50,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if status is missing', async () => {
      const invalidPayload = {
        id: 'item-1',
        name: 'Test',
        image: 'test.jpg',
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
        price: 100,
        salePrice: 50,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if timeStart is missing', async () => {
      const invalidPayload = {
        id: 'item-1',
        name: 'Test',
        image: 'test.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
        price: 100,
        salePrice: 50,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if timeEnd is missing', async () => {
      const invalidPayload = {
        id: 'item-1',
        name: 'Test',
        image: 'test.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date().toISOString(),
        quantity: 10,
        price: 100,
        salePrice: 50,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if quantity is missing', async () => {
      const invalidPayload = {
        id: 'item-1',
        name: 'Test',
        image: 'test.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        price: 100,
        salePrice: 50,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if price is missing', async () => {
      const invalidPayload = {
        id: 'item-1',
        name: 'Test',
        image: 'test.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
        salePrice: 50,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if salePrice is missing', async () => {
      const invalidPayload = {
        id: 'item-1',
        name: 'Test',
        image: 'test.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
        price: 100,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });
  });

  describe('Invalid inputs - Type validation', () => {
    it('should return 400 if id is not a string', async () => {
      const invalidPayload = {
        id: 123,
        name: 'Test',
        image: 'test.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
        price: 100,
        salePrice: 50,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if id is empty string', async () => {
      const invalidPayload = {
        id: '',
        name: 'Test',
        image: 'test.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
        price: 100,
        salePrice: 50,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if name is not a string', async () => {
      const invalidPayload = {
        id: 'item-1',
        name: 123,
        image: 'test.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
        price: 100,
        salePrice: 50,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if quantity is not an integer', async () => {
      const invalidPayload = {
        id: 'item-1',
        name: 'Test',
        image: 'test.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 'invalid',
        price: 100,
        salePrice: 50,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if quantity is negative', async () => {
      const invalidPayload = {
        id: 'item-1',
        name: 'Test',
        image: 'test.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: -10,
        price: 100,
        salePrice: 50,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if price is not a number', async () => {
      const invalidPayload = {
        id: 'item-1',
        name: 'Test',
        image: 'test.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
        price: 'invalid',
        salePrice: 50,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if price is zero', async () => {
      const invalidPayload = {
        id: 'item-1',
        name: 'Test',
        image: 'test.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
        price: 0,
        salePrice: 50,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if salePrice is not a number', async () => {
      const invalidPayload = {
        id: 'item-1',
        name: 'Test',
        image: 'test.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
        price: 100,
        salePrice: 'invalid',
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });
  });

  describe('Invalid inputs - Business logic validation', () => {
    it('should return 400 if salePrice is greater than price', async () => {
      const invalidPayload = {
        id: 'item-1',
        name: 'Test',
        image: 'test.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
        price: 50,
        salePrice: 100,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if salePrice equals price', async () => {
      const invalidPayload = {
        id: 'item-1',
        name: 'Test',
        image: 'test.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
        price: 100,
        salePrice: 100,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if status is invalid', async () => {
      const invalidPayload = {
        id: 'item-1',
        name: 'Test',
        image: 'test.jpg',
        status: 'INVALID_STATUS',
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
        price: 100,
        salePrice: 50,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if timeStart is invalid date', async () => {
      const invalidPayload = {
        id: 'item-1',
        name: 'Test',
        image: 'test.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: 'invalid-date',
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
        price: 100,
        salePrice: 50,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if timeEnd is before timeStart', async () => {
      const now = new Date();
      const past = new Date(now.getTime() - 3600000);

      const invalidPayload = {
        id: 'item-1',
        name: 'Test',
        image: 'test.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: now.toISOString(),
        timeEnd: past.toISOString(),
        quantity: 10,
        price: 100,
        salePrice: 50,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if timeEnd equals timeStart', async () => {
      const now = new Date().toISOString();

      const invalidPayload = {
        id: 'item-1',
        name: 'Test',
        image: 'test.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: now,
        timeEnd: now,
        quantity: 10,
        price: 100,
        salePrice: 50,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });
  });

  describe('Extra fields validation', () => {
    it('should return 400 if extra fields are provided', async () => {
      const invalidPayload = {
        id: 'item-1',
        name: 'Test',
        image: 'test.jpg',
        status: FlashSaleItemStatus.ACTIVE,
        timeStart: new Date().toISOString(),
        timeEnd: new Date(Date.now() + 3600000).toISOString(),
        quantity: 10,
        price: 100,
        salePrice: 50,
        extraField: 'should not be here',
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });
  });
});