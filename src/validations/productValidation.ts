import { z } from 'zod';
import prisma from '../db';

export const createProductSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required'),
    sku: z.string().min(1, 'SKU is required'),
    price: z.coerce.number().positive('Price must be a positive number'),
    stockQuantity: z.number().int().min(0, 'Stock quantity cannot be negative'),
  }),
});

export const updateProductSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required').optional(),
    sku: z.string().min(1, 'SKU is required').optional(),
    price: z.coerce.number().positive('Price must be a positive number').optional(),
    stockQuantity: z.number().int().min(0, 'Stock quantity cannot be negative').optional(),
  }),
  params: z.object({
    id: z.string().regex(/^[0-9]+$/, 'ID must be a number'),
  }),
});

export const productIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[0-9]+$/, 'ID must be a number'),
  }),
});
