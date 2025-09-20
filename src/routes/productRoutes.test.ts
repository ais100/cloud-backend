import request from 'supertest';
import app, { server } from '../index';
import prisma from '../db';
import bcrypt from 'bcryptjs';

describe('Product API', () => {
  let productId: string;
  let adminToken: string; // Added adminToken

  beforeAll(async () => {
    // Clear database before tests
    await prisma.userRole.deleteMany();
    await prisma.rolePermission.deleteMany();
    await prisma.product.deleteMany();
    await prisma.user.deleteMany();
    await prisma.role.deleteMany();
    await prisma.permission.deleteMany();

    // Create admin role
    const adminRole = await prisma.role.create({
      data: {
        name: 'admin',
        description: 'Administrator role with full access',
      },
    });

    // Create regular user role
    const userRole = await prisma.role.create({
      data: {
        name: 'user',
        description: 'Standard user role',
      },
    });

    // Create permissions
    const permissions = [
      { name: 'product:create', description: 'Create products' },
      { name: 'product:read', description: 'Read products' },
      { name: 'product:update', description: 'Update products' },
      { name: 'product:delete', description: 'Delete products' },
      { name: 'user:manage', description: 'Manage users (create, read, update, delete)' },
      { name: 'role:manage', description: 'Manage roles and permissions' },
    ];

    for (const p of permissions) {
      await prisma.permission.create({
        data: p,
      });
    }

    // Assign all permissions to admin role
    const allPermissions = await prisma.permission.findMany();
    for (const perm of allPermissions) {
      await prisma.rolePermission.create({
        data: {
          roleId: adminRole.id,
          permissionId: perm.id,
        },
      });
    }

    // Create admin user with unique email
    const adminEmail = 'admin_products@example.com';
    const adminPassword = 'adminpassword';
    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    const adminUser = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: hashedPassword,
      },
    });

    // Assign admin role to admin user
    await prisma.userRole.create({
      data: {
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
    // Ensure users are cleared before authentication tests
    await prisma.userRole.deleteMany();
    await prisma.rolePermission.deleteMany();
    await prisma.user.deleteMany();
    await prisma.role.deleteMany();
    await prisma.permission.deleteMany();

    // Create default roles
    await prisma.role.upsert({
      where: { name: 'admin' },
      update: {},
      create: {
        name: 'admin',
        description: 'Administrator role with full access',
      },
    });

    await prisma.role.upsert({
      where: { name: 'user' },
      update: {},
      create: {
        name: 'user',
        description: 'Standard user role',
      },
    });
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
    // Clear database, respecting foreign key constraints
    await prisma.userRole.deleteMany();
    await prisma.rolePermission.deleteMany();
    await prisma.product.deleteMany();
    await prisma.user.deleteMany();
    await prisma.role.deleteMany();
    await prisma.permission.deleteMany();

    // Create default roles
    const adminRole = await prisma.role.upsert({
      where: { name: 'admin' },
      update: {},
      create: {
        name: 'admin',
        description: 'Administrator role with full access',
      },
    });

    const userRole = await prisma.role.upsert({
      where: { name: 'user' },
      update: {},
      create: {
        name: 'user',
        description: 'Standard user role',
      },
    });

    // Create permissions
    const permissions = [
      { name: 'product:create', description: 'Create products' },
      { name: 'product:read', description: 'Read products' },
      { name: 'product:update', description: 'Update products' },
      { name: 'product:delete', description: 'Delete products' },
      { name: 'user:manage', description: 'Manage users (create, read, update, delete)' },
      { name: 'role:manage', description: 'Manage roles and permissions' },
    ];

    for (const p of permissions) {
      await prisma.permission.create({
        data: p,
      });
    }

    // Assign all permissions to admin role
    const allPermissions = await prisma.permission.findMany();
    for (const perm of allPermissions) {
      await prisma.rolePermission.create({
        data: {
          roleId: adminRole.id,
          permissionId: perm.id,
        },
      });
    }

    const adminEmail = 'admin@example.com';
    const adminPassword = 'adminpassword';
    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    // Create admin user
    const adminUser = await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash: hashedPassword,
      },
    });

    // Assign admin role to admin user
    await prisma.userRole.create({
      data: {
        userId: adminUser.id,
        roleId: adminRole.id,
      },
    });

    // Login admin user
    const adminLoginRes = await request(app).post('/api/v1/auth/login').send({ email: adminEmail, password: adminPassword });
    adminToken = adminLoginRes.body.data.token;

    // Register and login a regular user (who will get the default 'user' role from seed)
    await request(app).post('/api/v1/auth/register').send({ email: regularUserEmail, password: regularUserPassword });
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