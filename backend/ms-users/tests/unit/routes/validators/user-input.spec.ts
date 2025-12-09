import request from 'supertest';
import express from 'express';
import { validateUserInput } from '../../../../src/routes/validators/user-input';

describe('validateUserInput', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.use(express.json());

    // Test endpoint that uses the validator
    app.post('/test', validateUserInput, (req, res) => {
      res.status(200).json({ success: true });
    });
  });

  describe('Valid inputs', () => {
    it('should pass validation with valid email', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: 'test@example.com' })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should pass validation with email containing plus sign', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: 'user+tag@example.com' })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should pass validation with email containing subdomain', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: 'user@mail.example.com' })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should pass validation with long email', async () => {
      const longEmail = 'a'.repeat(50) + '@example.com';
      
      const response = await request(app)
        .post('/test')
        .send({ email: longEmail })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should pass validation with email containing dots', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: 'first.last@example.com' })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should pass validation with email containing numbers', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: 'user123@example.com' })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should pass validation with email containing hyphens', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: 'user-name@example.com' })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should pass validation with email containing underscores', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: 'user_name@example.com' })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should pass validation with whitespace in email (notEmpty allows it)', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: '   test@example.com   ' })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });
  });

  describe('Invalid inputs - missing email', () => {
    it('should fail validation when email is missing', async () => {
      const response = await request(app)
        .post('/test')
        .send({})
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
      expect(response.body.errors).toBeDefined();
      expect(response.body.errors.length).toBeGreaterThan(0);
    });

    it('should return correct error message when email is missing', async () => {
      const response = await request(app)
        .post('/test')
        .send({})
        .expect(400);

      const emailError = response.body.errors.find(e => e.path === 'email');
      expect(emailError.msg).toBe('email is required');
    });

    it('should include field path in error when email is missing', async () => {
      const response = await request(app)
        .post('/test')
        .send({})
        .expect(400);

      const emailError = response.body.errors.find(e => e.path === 'email');
      expect(emailError.path).toBe('email');
    });
  });

  describe('Invalid inputs - empty email', () => {
    it('should fail validation when email is empty string', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: '' })
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
      const emailError = response.body.errors.find(e => e.path === 'email');
      expect(emailError.msg).toBe('email is required');
    });
  });

  describe('Invalid inputs - null and undefined', () => {
    it('should fail validation when email is null', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: null })
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should fail validation when email is undefined', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: undefined })
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });
  });

  describe('checkExact - Extra fields validation', () => {
    it('should fail validation when extra fields are present', async () => {
      const response = await request(app)
        .post('/test')
        .send({
          email: 'test@example.com',
          extraField: 'not-allowed',
        })
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should fail validation with multiple extra fields', async () => {
      const response = await request(app)
        .post('/test')
        .send({
          email: 'test@example.com',
          field1: 'value1',
          field2: 'value2',
        })
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should return error for unknown field', async () => {
      const response = await request(app)
        .post('/test')
        .send({
          email: 'test@example.com',
          unknownField: 'value',
        })
        .expect(400);

      const unknownError = response.body.errors.find(e => e.type === 'unknown_fields');
      expect(unknownError).toBeDefined();
    });

    it('should pass validation with only email field', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: 'test@example.com' })
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('should fail even with valid email if extra fields present', async () => {
      const response = await request(app)
        .post('/test')
        .send({
          email: 'valid@example.com',
          password: 'should-not-exist',
        })
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });
  });

  describe('Type coercion behavior', () => {
    it('should accept email as number (coerced to string)', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: 123456 })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should accept email as boolean (coerced to string)', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: true })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should accept email as object (coerced to string)', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: { value: 'test' } })
        .expect(200);

      // notEmpty only checks if value exists
      expect(response.body).toEqual({ success: true });
    });

    it('should accept email as array (coerced to string)', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: ['test@example.com'] })
        .expect(200);

      // notEmpty only checks if value exists
      expect(response.body).toEqual({ success: true });
    });
  });

  describe('Error response structure', () => {
    it('should return errors array in response', async () => {
      const response = await request(app)
        .post('/test')
        .send({})
        .expect(400);

      expect(Array.isArray(response.body.errors)).toBe(true);
    });

    it('should return errorCode BAD_REQUEST', async () => {
      const response = await request(app)
        .post('/test')
        .send({})
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should include error details in errors array', async () => {
      const response = await request(app)
        .post('/test')
        .send({})
        .expect(400);

      expect(response.body.errors[0]).toHaveProperty('msg');
      expect(response.body.errors[0]).toHaveProperty('path');
    });

    it('should have correct error structure for missing email', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: '' })
        .expect(400);

      const emailError = response.body.errors.find(e => e.path === 'email');
      expect(emailError).toMatchObject({
        msg: expect.any(String),
        path: 'email',
      });
    });
  });

  describe('Multiple validation errors', () => {
    it('should return both missing email and extra field errors', async () => {
      const response = await request(app)
        .post('/test')
        .send({ extraField: 'value' })
        .expect(400);

      expect(response.body.errors.length).toBeGreaterThan(1);
    });

    it('should return error for missing email', async () => {
      const response = await request(app)
        .post('/test')
        .send({})
        .expect(400);

      const emailError = response.body.errors.find(e => e.path === 'email');
      expect(emailError).toBeDefined();
    });

    it('should return error for empty email', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: '' })
        .expect(400);

      expect(response.body.errors.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Edge cases', () => {
    it('should handle request with no body', async () => {
      const response = await request(app)
        .post('/test')
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should handle malformed JSON', async () => {
      const response = await request(app)
        .post('/test')
        .set('Content-Type', 'application/json')
        .send('{ invalid json }')
        .expect(400);

      // Express will throw a SyntaxError for malformed JSON
    });

    it('should handle Content-Type text/plain', async () => {
      const response = await request(app)
        .post('/test')
        .set('Content-Type', 'text/plain')
        .send('email=test@example.com')
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should handle very long email addresses', async () => {
      const veryLongEmail = 'a'.repeat(1000) + '@example.com';
      
      const response = await request(app)
        .post('/test')
        .send({ email: veryLongEmail })
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('should handle special characters in email', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: 'user!#$%@example.com' })
        .expect(200);

      // notEmpty doesn't validate email format
      expect(response.body.success).toBe(true);
    });
  });

  describe('Validator middleware chain', () => {
    it('should call next() on valid input', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: 'test@example.com' })
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('should not call next() on invalid input', async () => {
      const response = await request(app)
        .post('/test')
        .send({})
        .expect(400);

      expect(response.body.success).toBeUndefined();
    });

    it('should return 400 status code on validation failure', async () => {
      await request(app)
        .post('/test')
        .send({ email: '' })
        .expect(400);
    });

    it('should return 400 when extra fields are present', async () => {
      await request(app)
        .post('/test')
        .send({
          email: 'test@example.com',
          extra: 'field',
        })
        .expect(400);
    });
  });

  describe('Real-world email formats', () => {
    it('should accept standard email format', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: 'john.doe@example.com' })
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('should accept email with subdomain', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: 'user@mail.company.com' })
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('should accept email with numbers in local part', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: 'user123@example.com' })
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('should accept email with plus addressing', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: 'user+newsletter@example.com' })
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('should accept email with hyphens in domain', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: 'user@my-domain.com' })
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('should accept email with country code TLD', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: 'user@example.co.uk' })
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('should accept invalid email format (no validation)', async () => {
      // notEmpty doesn't validate email format, only checks if not empty
      const response = await request(app)
        .post('/test')
        .send({ email: 'not-an-email' })
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('notEmpty validation behavior', () => {
    it('should only check if field exists and is not empty string', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: 'any-value' })
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('should fail for completely missing field', async () => {
      const response = await request(app)
        .post('/test')
        .send({})
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should fail for null value', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: null })
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should fail for empty string', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: '' })
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should pass for whitespace only (not trimmed)', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: '   ' })
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('checkExact behavior', () => {
    it('should only allow email field in body', async () => {
      const response = await request(app)
        .post('/test')
        .send({ email: 'test@example.com' })
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('should reject any additional fields', async () => {
      const response = await request(app)
        .post('/test')
        .send({
          email: 'test@example.com',
          name: 'John Doe',
        })
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should check only body location', async () => {
      // Query params or headers shouldn't be validated by checkExact
      const response = await request(app)
        .post('/test?extraParam=value')
        .send({ email: 'test@example.com' })
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });
});