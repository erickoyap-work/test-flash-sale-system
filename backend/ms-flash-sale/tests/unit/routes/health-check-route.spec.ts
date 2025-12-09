import request from 'supertest';
import express from 'express';
import createHealthCheckRoutes from '../../../src/routes/health-check';

describe('Health Check Routes', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    
    // Create context and pass to route creator
    const context = { app };
    createHealthCheckRoutes(context);
  });

  it('should return 200 OK on GET /health', async () => {
    const response = await request(app)
      .get('/health')
      .expect(200);

    expect(response.body).toEqual({
      status: 'OK',
    });
  });

  it('should return status OK', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('status', 'OK');
  });

  it('should respond to health check requests', async () => {
    const response = await request(app).get('/health');

    expect(response.type).toBe('application/json');
    expect(response.body.status).toBe('OK');
  });
});