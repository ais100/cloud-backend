import request from 'supertest';
import app, { server } from '../index';
import prisma from '../db';
import bcrypt from 'bcryptjs';

describe('Product API', () => {
  let productId: string;
  let adminToken: string; // Added adminToken

  beforeAll(async () => {
    // Fetch roles created by global setup
    const adminRole = await prisma.role.findUniqueOrThrow({ where: { name: 'admin' } });

    // Create admin user with unique email
    const adminEmail = 'admin_products@example.com';
    const adminPassword = 'adminpassword';
    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    const adminUser = await prisma.user.upsert({
      where: { email: adminEmail },
      update: { passwordHash: hashedPassword },
      create: {
        email: adminEmail,
        passwordHash: hashedPassword,
      },
    });

    // Assign admin role to admin user
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: adminUser.id, roleId: adminRole.id } },
      update: {},
      create: {
        userId: adminUser.id,
        roleId: adminRole.id,
      },
    });

    // Login admin user
    const adminLoginRes = await request(app).post('/api/v1/auth/login').send({ email: adminEmail, password: adminPassword });
    adminToken = adminLoginRes.body.data.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
    server.close();
  });

  it('should create a new product', async () => {
    const res = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`) // Added authorization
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
      .set('Authorization', `Bearer ${adminToken}`) // Added authorization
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

describe('Authentication API', () => {
  const userEmail = 'test@example.com';
  const userPassword = 'password123';
  let authToken: string;

  beforeAll(async () => {
    // Ensure roles exist for authentication tests (created by global setup)
    await prisma.role.findUniqueOrThrow({ where: { name: 'admin' } });
    await prisma.role.findUniqueOrThrow({ where: { name: 'user' } });
  });

  it('should register a new user', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: userEmail,
        password: userPassword,
      });

    expect(res.statusCode).toEqual(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('id');
    expect(res.body.data.email).toEqual(userEmail);
  });

  it('should not register a user with an existing email', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: userEmail,
        password: userPassword,
      });

    expect(res.statusCode).toEqual(400);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toEqual('User with this email already exists');
  });

  it('should log in a user and return a JWT', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: userEmail,
        password: userPassword,
      });

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('token');
    authToken = res.body.data.token;
  });

  it('should not log in with invalid credentials', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: userEmail,
        password: 'wrongpassword',
      });

    expect(res.statusCode).toEqual(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toEqual('Invalid credentials');
  });

  it('should access protected route with a valid token', async () => {
    const res = await request(app)
      .get('/api/v1/products/protected-info')
      .set('Authorization', `Bearer ${authToken}`);

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('message', 'You have access to protected info!');
    expect(res.body.data).toHaveProperty('user');
    expect(res.body.data.user.email).toEqual(userEmail);
  });

  it('should not access protected route without a token', async () => {
    const res = await request(app).get('/api/v1/products/protected-info');

    expect(res.statusCode).toEqual(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toEqual('No token provided');
  });

  it('should not access protected route with an invalid token', async () => {
    const res = await request(app)
      .get('/api/v1/products/protected-info')
      .set('Authorization', 'Bearer invalidtoken');

    expect(res.statusCode).toEqual(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toEqual('Invalid token');
  });
});

describe('Product API Authorization', () => {
  let adminToken: string;
  let regularUserToken: string;
  const adminEmail = 'admin@example.com';
  const adminPassword = 'adminpassword';
  const regularUserEmail = 'regular@example.com';
  const regularUserPassword = 'regularpassword';

  beforeAll(async () => {
    // Fetch roles created by global setup
    const adminRole = await prisma.role.findUniqueOrThrow({ where: { name: 'admin' } });
    const userRole = await prisma.role.findUniqueOrThrow({ where: { name: 'user' } });

    const hashedPasswordAdmin = await bcrypt.hash(adminPassword, 10);
    const hashedPasswordRegular = await bcrypt.hash(regularUserPassword, 10);

    // Create admin user
    const adminUser = await prisma.user.upsert({
      where: { email: adminEmail },
      update: { passwordHash: hashedPasswordAdmin },
      create: {
        email: adminEmail,
        passwordHash: hashedPasswordAdmin,
      },
    });

    // Assign admin role to admin user
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: adminUser.id, roleId: adminRole.id } },
      update: {},
      create: {
        userId: adminUser.id,
        roleId: adminRole.id,
      },
    });

    // Create regular user
    const regularUser = await prisma.user.upsert({
      where: { email: regularUserEmail },
      update: { passwordHash: hashedPasswordRegular },
      create: {
        email: regularUserEmail,
        passwordHash: hashedPasswordRegular,
      },
    });

    // Assign user role to regular user
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: regularUser.id, roleId: userRole.id } },
      update: {},
      create: {
        userId: regularUser.id,
        roleId: userRole.id,
      },
    });

    // Login admin user
    const adminLoginRes = await request(app).post('/api/v1/auth/login').send({ email: adminEmail, password: adminPassword });
    adminToken = adminLoginRes.body.data.token;

    // Login regular user
    const regularUserLoginRes = await request(app).post('/api/v1/auth/login').send({ email: regularUserEmail, password: regularUserPassword });
    regularUserToken = regularUserLoginRes.body.data.token;
  });

  it('should allow admin to create a product', async () => {
    const res = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Admin Created Product',
        sku: 'ADMIN001',
        price: 20.00,
        stockQuantity: 50,
      });

    expect(res.statusCode).toEqual(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toEqual('Admin Created Product');
  });

  it('should not allow regular user to create a product (Forbidden)', async () => {
    const res = await request(app)
      .post('/api/v1/products')
      .set('Authorization', `Bearer ${regularUserToken}`)
      .send({
        name: 'Regular User Product',
        sku: 'REGULAR001',
        price: 5.00,
        stockQuantity: 10,
      });

    expect(res.statusCode).toEqual(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toEqual('Insufficient permissions');
  });

  it('should not allow unauthenticated user to create a product (Unauthorized)', async () => {
    const res = await request(app)
      .post('/api/v1/products')
      .send({
        name: 'Unauthenticated Product',
        sku: 'UNAUTH001',
        price: 1.00,
        stockQuantity: 1,
      });

    expect(res.statusCode).toEqual(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toEqual('No token provided');
  });
});