import { Router } from 'express';
import asyncHandler from 'express-async-handler';
import { z } from 'zod';
import prisma from '../db';
import { authenticate, authorize } from '../middleware/auth';
import validate from '../middleware/validate';
import { sendSuccess } from '../utils/response';
import { NotFoundError, BadRequestError } from '../utils/errors';
import bcrypt from 'bcryptjs';

const router = Router();

// Zod schema for creating a user (admin only)
const createUserSchema = z.object({
  body: z.object({
    email: z.email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters long'),
    // Optionally allow assigning roles during creation
    roleNames: z.array(z.string()).optional(),
  }),
});

// Zod schema for updating a user
const updateUserSchema = z.object({
  body: z.object({
    email: z.email('Invalid email address').optional(),
    password: z.string().min(6, 'Password must be at least 6 characters long').optional(),
    roleNames: z.array(z.string()).optional(),
  }),
  params: z.object({
    id: z.string().cuid('Invalid User ID'),
  }),
});

// Zod schema for getting/deleting a user by ID
const userIdSchema = z.object({
  params: z.object({
    id: z.string().cuid('Invalid User ID'),
  }),
});

// GET /api/v1/users - List all users
router.get(
  '/',
  authenticate,
  authorize(['user:manage']),
  asyncHandler(async (req, res) => {
    const users = await prisma.user.findMany({
      select: { id: true, email: true, createdAt: true, updatedAt: true, roles: { include: { role: true } } },
    });
    sendSuccess(res, users);
  })
);

// GET /api/v1/users/:id - Get a single user by ID
router.get(
  '/:id',
  authenticate,
  authorize(['user:manage']),
  validate(userIdSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, createdAt: true, updatedAt: true, roles: { include: { role: true } } },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }
    sendSuccess(res, user);
  })
);

// POST /api/v1/users - Create a new user
router.post(
  '/',
  authenticate,
  authorize(['user:manage']),
  validate(createUserSchema),
  asyncHandler(async (req, res) => {
    const { email, password, roleNames } = req.body;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new BadRequestError('User with this email already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await prisma.user.create({
      data: {
        email,
        passwordHash: hashedPassword,
        roles: {
          create: roleNames ? await Promise.all(roleNames.map(async (name: string) => {
            const role = await prisma.role.findUnique({ where: { name } });
            if (!role) throw new BadRequestError(`Role '${name}' not found`);
            return { roleId: role.id };
          })) : [],
        },
      },
      select: { id: true, email: true, createdAt: true, updatedAt: true, roles: { include: { role: true } } },
    });

    sendSuccess(res, newUser, 201);
  })
);

// PUT /api/v1/users/:id - Update a user
router.put(
  '/:id',
  authenticate,
  authorize(['user:manage']),
  validate(updateUserSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { email, password, roleNames } = req.body;

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundError('User not found');
    }

    let hashedPassword;
    if (password) {
      hashedPassword = await bcrypt.hash(password, 10);
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        email: email || user.email,
        passwordHash: hashedPassword || user.email,
        roles: roleNames ? {
          deleteMany: {},
          create: await Promise.all(roleNames.map(async (name: string) => {
            const role = await prisma.role.findUnique({ where: { name } });
            if (!role) throw new BadRequestError(`Role '${name}' not found`);
            return { roleId: role.id };
          })),
        } : undefined,
      },
      select: { id: true, email: true, createdAt: true, updatedAt: true, roles: { include: { role: true } } },
    });

    sendSuccess(res, updatedUser);
  })
);

// DELETE /api/v1/users/:id - Delete a user
router.delete(
  '/:id',
  authenticate,
  authorize(['user:manage']),
  validate(userIdSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;

    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundError('User not found');
    }

    await prisma.userRole.deleteMany({ where: { userId: id } });
    await prisma.user.delete({ where: { id } });
    sendSuccess(res, null, 204);
  })
);

export default router;
