import request from 'supertest';
import app, { server } from '../index';
import prisma from '../db';

describe('Product API', () => {
  let productId: string;

  beforeAll(async () => {
    // Clear the database before tests run
    await prisma.product.deleteMany();
  });

  afterAll(async () => {
    await prisma.$disconnect();
    server.close();
  });

  it('should create a new product', async () => {
    const res = await request(app)
      .post('/api/v1/products')
      .send({
        name: 'Test Product',
        sku: 'TEST001',
        price: 10.99,
        stockQuantity: 100,
      });

    expect(res.statusCode).toEqual(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('id');
    expect(res.body.data.name).toEqual('Test Product');
    productId = res.body.data.id;
  });

  it('should get all products', async () => {
    const res = await request(app).get('/api/v1/products');

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data[0].id).toEqual(productId);
  });

  it('should get a product by ID', async () => {
    const res = await request(app).get(`/api/v1/products/${productId}`);

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toEqual(productId);
  });

  it('should update a product by ID', async () => {
    const res = await request(app)
      .put(`/api/v1/products/${productId}`)
      .send({
        name: 'Updated Product',
        price: 12.99,
      });

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toEqual('Updated Product');
    expect(res.body.data.price).toEqual('12.99'); // Price is stored as Decimal in Prisma
  });

  it('should delete a product by ID', async () => {
    const res = await request(app).delete(`/api/v1/products/${productId}`);

    expect(res.statusCode).toEqual(204);
  });

  it('should return 404 if product not found after deletion', async () => {
    const res = await request(app).get(`/api/v1/products/${productId}`);

    expect(res.statusCode).toEqual(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toEqual('Product not found');
    expect(res.body.data).toBeNull();
  });
});