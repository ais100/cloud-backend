import request from 'supertest';
import app, { server } from '../index';
import prisma from '../db';
import bcrypt from 'bcryptjs';

describe('User API', () => {
  let adminToken: string;
  let regularUserToken: string;
  let userId: string;
  const adminEmail = 'admin@example.com';
  const adminPassword = 'adminpassword';
  const regularUserEmail = 'regular_user@example.com';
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

  afterAll(async () => {
    await prisma.$disconnect();
    server.close();
  });

  it('should allow admin to list all users', async () => {
    const res = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toBeInstanceOf(Array);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.data[0]).toHaveProperty('email');
  });

  it('should not allow regular user to list all users (Forbidden)', async () => {
    const res = await request(app)
      .get('/api/v1/users')
      .set('Authorization', `Bearer ${regularUserToken}`);

    expect(res.statusCode).toEqual(403);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toEqual('Insufficient permissions');
  });

  it('should not allow unauthenticated user to list all users (Unauthorized)', async () => {
    const res = await request(app).get('/api/v1/users');

    expect(res.statusCode).toEqual(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toEqual('No token provided');
  });

  it('should allow admin to get a user by ID', async () => {
    const res = await request(app)
      .get(`/api/v1/users/${(await prisma.user.findUnique({ where: { email: adminEmail } }))?.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('email', adminEmail);
    userId = res.body.data.id;
  });

  it('should allow admin to create a new user', async () => {
    const newUserEmail = 'newuser@example.com';
    const newUserPassword = 'newuserpassword';
    const res = await request(app)
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        email: newUserEmail,
        password: newUserPassword,
        roleNames: ['user'],
      });

    expect(res.statusCode).toEqual(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('email', newUserEmail);
  });

  it('should allow admin to update a user', async () => {
    const userToUpdate = await prisma.user.findUnique({ where: { email: regularUserEmail } });
    if (!userToUpdate) throw new Error('Regular user not found for update test');

    const updatedEmail = 'updated_regular@example.com';
    const res = await request(app)
      .put(`/api/v1/users/${userToUpdate.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        email: updatedEmail,
      });

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('email', updatedEmail);
  });

  it('should allow admin to delete a user', async () => {
    const userToDelete = await prisma.user.findUnique({ where: { email: 'newuser@example.com' } });
    if (!userToDelete) throw new Error('New user not found for delete test');

    const res = await request(app)
      .delete(`/api/v1/users/${userToDelete.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toEqual(204);
  });

  it('should return 404 when trying to get a deleted user', async () => {
    // First create a user to delete
    const userToDelete = await prisma.user.create({
      data: {
        email: 'to-delete@example.com',
        passwordHash: await bcrypt.hash('password123', 10)
      }
    });

    // Delete the user
    await request(app)
      .delete(`/api/v1/users/${userToDelete.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    // Try to get the deleted user
    const res = await request(app)
      .get(`/api/v1/users/${userToDelete.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toEqual(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toEqual('User not found');
  });
});
