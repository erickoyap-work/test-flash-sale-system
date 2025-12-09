import request from 'supertest';
import express from 'express';
import { validateTransactionInput } from '../../../../src/routes/validators/transaction-input';

describe('validateTransactionInput', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    
    app.post('/test', validateTransactionInput, (req, res) => {
      res.status(200).json({ success: true });
    });
  });

  describe('Valid inputs', () => {
    it('should pass validation with all required fields', async () => {
      const validPayload = {
        itemId: 'item-1',
        qty: 2,
      };

      const response = await request(app)
        .post('/test')
        .send(validPayload)
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should pass with qty as 1', async () => {
      const validPayload = {
        itemId: 'item-2',
        qty: 1,
      };

      await request(app)
        .post('/test')
        .send(validPayload)
        .expect(200);
    });

    it('should pass with large qty value', async () => {
      const validPayload = {
        itemId: 'item-3',
        qty: 100,
      };

      await request(app)
        .post('/test')
        .send(validPayload)
        .expect(200);
    });

    it('should pass with string itemId', async () => {
      const validPayload = {
        itemId: 'flash-sale-item-123',
        qty: 5,
      };

      await request(app)
        .post('/test')
        .send(validPayload)
        .expect(200);
    });

    it('should pass with itemId containing special characters', async () => {
      const validPayload = {
        itemId: 'item_with_underscores-and-dashes',
        qty: 3,
      };

      await request(app)
        .post('/test')
        .send(validPayload)
        .expect(200);
    });
  });

  describe('Invalid inputs - Missing fields', () => {
    it('should return 400 if itemId is missing', async () => {
      const invalidPayload = {
        qty: 2,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
      expect(response.body.errors).toBeDefined();
      expect(response.body.errors.some((e: any) => e.msg === 'itemId is required')).toBe(true);
    });

    it('should return 400 if qty is missing', async () => {
      const invalidPayload = {
        itemId: 'item-1',
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
      expect(response.body.errors).toBeDefined();
    });

    it('should return 400 if both fields are missing', async () => {
      const invalidPayload = {};

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
      expect(response.body.errors.length).toBeGreaterThan(1);
    });
  });

  describe('Invalid inputs - Type validation', () => {
    it('should return 400 if itemId is empty string', async () => {
      const invalidPayload = {
        itemId: '',
        qty: 2,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
      expect(response.body.errors.some((e: any) => e.msg === 'itemId is required')).toBe(true);
    });

    it('should return 400 if qty is not an integer', async () => {
      const invalidPayload = {
        itemId: 'item-1',
        qty: 'not-a-number',
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
      expect(response.body.errors.some((e: any) => e.msg === 'qty must be a positive integer')).toBe(true);
    });

    it('should return 400 if qty is a decimal number', async () => {
      const invalidPayload = {
        itemId: 'item-1',
        qty: 2.5,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if qty is zero', async () => {
      const invalidPayload = {
        itemId: 'item-1',
        qty: 0,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
      expect(response.body.errors.some((e: any) => e.msg === 'qty must be a positive integer')).toBe(true);
    });

    it('should return 400 if qty is negative', async () => {
      const invalidPayload = {
        itemId: 'item-1',
        qty: -5,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
      expect(response.body.errors.some((e: any) => e.msg === 'qty must be a positive integer')).toBe(true);
    });

    it('should return 400 if qty is null', async () => {
      const invalidPayload = {
        itemId: 'item-1',
        qty: null,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if qty is boolean', async () => {
      const invalidPayload = {
        itemId: 'item-1',
        qty: true,
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if qty is an object', async () => {
      const invalidPayload = {
        itemId: 'item-1',
        qty: { value: 5 },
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
        itemId: 'item-1',
        qty: 2,
        extraField: 'should not be here',
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return 400 if multiple extra fields are provided', async () => {
      const invalidPayload = {
        itemId: 'item-1',
        qty: 2,
        extra1: 'field1',
        extra2: 'field2',
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });
  });

  describe('Edge cases', () => {
    it('should pass with very long itemId', async () => {
      const validPayload = {
        itemId: 'a'.repeat(1000),
        qty: 1,
      };

      await request(app)
        .post('/test')
        .send(validPayload)
        .expect(200);
    });

    it('should handle multiple validation errors', async () => {
      const invalidPayload = {
        itemId: '',
        qty: -1,
        extraField: 'extra',
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
      expect(response.body.errors.length).toBeGreaterThan(1);
    });

    it('should return correct error structure', async () => {
      const invalidPayload = {
        itemId: 'item-1',
        qty: 'invalid',
      };

      const response = await request(app)
        .post('/test')
        .send(invalidPayload)
        .expect(400);

      expect(response.body).toHaveProperty('errorCode');
      expect(response.body).toHaveProperty('errors');
      expect(Array.isArray(response.body.errors)).toBe(true);
    });
  });
});