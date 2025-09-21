import prisma from './src/db';
import bcrypt from 'bcryptjs';

module.exports = async () => {

  try {
    await prisma.$executeRaw`TRUNCATE TABLE "UserRole" RESTART IDENTITY CASCADE;`;
    await prisma.$executeRaw`TRUNCATE TABLE "RolePermission" RESTART IDENTITY CASCADE;`;
    await prisma.$executeRaw`TRUNCATE TABLE "Product" RESTART IDENTITY CASCADE;`;
    await prisma.$executeRaw`TRUNCATE TABLE "User" RESTART IDENTITY CASCADE;`;
    await prisma.$executeRaw`TRUNCATE TABLE "Role" RESTART IDENTITY CASCADE;`;
    await prisma.$executeRaw`TRUNCATE TABLE "Permission" RESTART IDENTITY CASCADE;`;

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
      await prisma.permission.upsert({
        where: { name: p.name },
        update: {},
        create: p,
      });
    }

    // Assign all permissions to admin role
    const allPermissions = await prisma.permission.findMany();
    for (const perm of allPermissions) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: adminRole.id, permissionId: perm.id } },
        update: {},
        create: {
          roleId: adminRole.id,
          permissionId: perm.id,
        },
      });
    }

    const adminEmail = 'admin@example.com';
    const adminPassword = 'adminpassword';
    const hashedPasswordAdmin = await bcrypt.hash(adminPassword, 10);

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

    console.log('Global setup finished.');
  } catch (error) {
    console.error('Global setup failed:', error);
    process.exit(1);
  }
};