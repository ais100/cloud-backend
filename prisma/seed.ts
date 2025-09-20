import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Start seeding ...');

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

  console.log(`Created roles: ${adminRole.name}, ${userRole.name}`);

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
  console.log(`Created ${permissions.length} permissions.`);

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
  console.log(`Assigned all permissions to admin role.`);

  // Create a default admin user
  const adminEmail = 'admin@example.com';
  const adminPassword = 'adminpassword'; // TODO: Use a strong password in production
  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { passwordHash: hashedPassword },
    create: {
      email: adminEmail,
      passwordHash: hashedPassword,
    },
  });
  console.log(`Created/updated admin user: ${adminUser.email}`);

  // Assign admin role to admin user
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: adminUser.id, roleId: adminRole.id } },
    update: {},
    create: {
      userId: adminUser.id,
      roleId: adminRole.id,
    },
  });
  console.log(`Assigned admin role to admin user.`);

  console.log('Seeding finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
