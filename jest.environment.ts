import { app } from './src/index';
import { prisma } from './src/db';
import jwt from 'jsonwebtoken';
import config from './src/config';
import bcrypt from 'bcryptjs';

let server: any;

declare global {
  var adminToken: string;
}

beforeAll(async () => {
  server = app.listen(3001, () => {
    console.log('Test server running on port 3001');
  });
  await prisma.$connect();

  // Create an admin user for testing
  const hashedPassword = await bcrypt.hash('adminpassword', 10);
  const adminRole = await prisma.role.create({ data: { name: 'ADMIN' } });
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@example.com',
      password: hashedPassword,
      firstName: 'Admin',
      lastName: 'User',
      phone: '1234567890',
      address: '123 Admin St',
      userRoles: {
        create: {
          roleId: adminRole.id,
        },
      },
    },
  });

  // Generate an admin token
  global.adminToken = jwt.sign(
    { userId: adminUser.id, role: adminRole.name },
    config.JWT_SECRET,
    { expiresIn: '1h' }
  );
});

afterEach(async () => {
  // Clear the database after each test to ensure a clean state
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();
  await prisma.role.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.userRole.deleteMany();
});

afterAll(async () => {
  // Clean up the admin user created for testing
  await prisma.user.deleteMany({ where: { email: 'admin@example.com' } });
  await prisma.role.deleteMany({ where: { name: 'ADMIN' } });

  await prisma.$disconnect();
  server.close();
});