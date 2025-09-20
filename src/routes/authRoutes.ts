import { Router } from 'express';
import asyncHandler from 'express-async-handler';
import { z } from 'zod';
import prisma from '../db';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { sendSuccess } from '../utils/response';
import { BadRequestError, UnauthorizedError } from '../utils/errors';

const router = Router();

// TODO: Move to environment variables
const jwtSecret = process.env.JWT_SECRET || 'supersecretjwtkey'; 

// Zod schema for user registration
const registerUserSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters long'),
  }),
});

// Zod schema for user login
const loginUserSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters long'),
  }),
});

// POST /api/v1/auth/register - User Registration
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { email, password } = registerUserSchema.parse(req).body;

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new BadRequestError('User with this email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const newUser = await prisma.user.create({
      data: {
        email,
        passwordHash: hashedPassword,
      },
    });

    // Respond with success (excluding password hash)
    sendSuccess(res, { id: newUser.id, email: newUser.email }, 201);
  })
);

// POST /api/v1/auth/login - User Login
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = loginUserSchema.parse(req).body;

    // Find user
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedError('Invalid credentials');
    }

    // Compare password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid credentials');
    }

    // Generate JWT
    const token = jwt.sign({ userId: user.id, email: user.email }, jwtSecret, { expiresIn: '1h' });

    sendSuccess(res, { token });
  })
);

export default router;
