import request from 'supertest';
import express from 'express';
import { validateRefreshTokenInput } from '../../../../src/routes/validators/refresh-token-input';

describe('validateRefreshTokenInput', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.use(express.json());

    // Test endpoint that uses the validator
    app.post('/test', validateRefreshTokenInput, (req, res) => {
      res.status(200).json({ success: true });
    });
  });

  describe('Valid inputs', () => {
    it('should pass validation with valid refreshToken', async () => {
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: 'valid-token-123' })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should pass validation with JWT format token', async () => {
      const jwtToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test.signature';
      
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: jwtToken })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should pass validation with long token', async () => {
      const longToken = 'a'.repeat(1000);
      
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: longToken })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should pass validation with alphanumeric token', async () => {
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: 'abc123XYZ789' })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should pass validation with token containing special characters', async () => {
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: 'token-with_special.chars' })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should allow extra fields in request body', async () => {
      const response = await request(app)
        .post('/test')
        .send({
          refreshToken: 'valid-token',
          extraField: 'should-be-ignored',
        })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should pass validation with whitespace only (notEmpty allows it)', async () => {
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: '   ' })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should pass validation with tab character', async () => {
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: '\t' })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should pass validation with newline', async () => {
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: '\n' })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });
  });

  describe('Invalid inputs - missing refreshToken', () => {
    it('should fail validation when refreshToken is missing', async () => {
      const response = await request(app)
        .post('/test')
        .send({})
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
      expect(response.body.errors).toBeDefined();
      expect(response.body.errors.length).toBeGreaterThan(0);
    });

    it('should return correct error message when refreshToken is missing', async () => {
      const response = await request(app)
        .post('/test')
        .send({})
        .expect(400);

      expect(response.body.errors[0].msg).toBe('refreshToken is required');
    });

    it('should include field path in error when refreshToken is missing', async () => {
      const response = await request(app)
        .post('/test')
        .send({})
        .expect(400);

      expect(response.body.errors[0].path).toBe('refreshToken');
    });

    it('should fail validation with only other fields', async () => {
      const response = await request(app)
        .post('/test')
        .send({ otherField: 'value' })
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });
  });

  describe('Invalid inputs - empty refreshToken', () => {
    it('should fail validation when refreshToken is empty string', async () => {
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: '' })
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
      expect(response.body.errors[0].msg).toBe('refreshToken is required');
    });
  });

  describe('Invalid inputs - null and undefined', () => {
    it('should fail validation when refreshToken is null', async () => {
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: null })
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should fail validation when refreshToken is undefined', async () => {
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: undefined })
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });
  });

  describe('Type coercion behavior', () => {
    it('should accept refreshToken as number (coerced to string)', async () => {
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: 123456 })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should accept refreshToken as boolean (coerced to string)', async () => {
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: true })
        .expect(200);

      expect(response.body).toEqual({ success: true });
    });

    it('should accept refreshToken as object (coerced to string)', async () => {
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: { token: 'value' } })
        .expect(200);

      // notEmpty only checks if value exists, not the type
      expect(response.body).toEqual({ success: true });
    });

    it('should accept refreshToken as array (coerced to string)', async () => {
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: ['token1', 'token2'] })
        .expect(200);

      // notEmpty only checks if value exists, not the type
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

    it('should have correct error structure', async () => {
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: '' })
        .expect(400);

      const error = response.body.errors[0];
      expect(error).toMatchObject({
        msg: expect.any(String),
        path: 'refreshToken',
      });
    });
  });

  describe('Multiple validation errors', () => {
    it('should return single error for missing refreshToken', async () => {
      const response = await request(app)
        .post('/test')
        .send({})
        .expect(400);

      expect(response.body.errors.length).toBe(1);
    });

    it('should return error for empty refreshToken', async () => {
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: '' })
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
        .send('refreshToken=token')
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });
  });

  describe('Validator middleware chain', () => {
    it('should call next() on valid input', async () => {
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: 'valid-token' })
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
        .send({ refreshToken: '' })
        .expect(400);
    });
  });

  describe('Real-world token formats', () => {
    it('should accept typical JWT access token format', async () => {
      const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
      
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: token })
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('should accept UUID format token', async () => {
      const token = '550e8400-e29b-41d4-a716-446655440000';
      
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: token })
        .expect(200);

      expect(response.body.success).toBe(true);
    });

    it('should accept random string token', async () => {
      const token = 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6';
      
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: token })
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('notEmpty validation behavior', () => {
    it('should only check if field exists and is not empty string', async () => {
      // notEmpty passes for any non-empty value
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: 'any-value' })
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
        .send({ refreshToken: null })
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });

    it('should fail for empty string', async () => {
      const response = await request(app)
        .post('/test')
        .send({ refreshToken: '' })
        .expect(400);

      expect(response.body.errorCode).toBe('BAD_REQUEST');
    });
  });
});