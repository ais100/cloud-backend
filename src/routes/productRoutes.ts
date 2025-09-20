import { Router } from 'express';
import asyncHandler from 'express-async-handler';
import prisma from '../db';
import validate from '../middleware/validate';
import {
  createProductSchema,
  updateProductSchema,
  productIdSchema,
} from '../validations/productValidation';
import { sendSuccess } from '../utils/response';
import { NotFoundError } from '../utils/errors';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

// GET all products
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const products = await prisma.product.findMany();
    sendSuccess(res, products);
  })
);

// Protected route for testing authentication (MUST BE BEFORE /:id routes)
router.get(
  '/protected-info',
  authenticate,
  asyncHandler(async (req, res) => {
    sendSuccess(res, { message: 'You have access to protected info!', user: req.user });
  })
);

// GET a single product by id
router.get(
  '/:id',
  validate(productIdSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const product = await prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      throw new NotFoundError('Product not found');
    }
    sendSuccess(res, product);
  })
);

// POST a new product
router.post(
  '/',
  authenticate,
  authorize(['product:create']),
  validate(createProductSchema),
  asyncHandler(async (req, res) => {
    const newProduct = await prisma.product.create({
      data: req.body,
    });
    sendSuccess(res, newProduct, 201);
  })
);

// PUT to update a product
router.put(
  '/:id',
  validate(updateProductSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const updatedProduct = await prisma.product.update({
      where: { id },
      data: req.body,
    });
    sendSuccess(res, updatedProduct);
  })
);

// DELETE to update a product
router.delete(
  '/:id',
  validate(productIdSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    await prisma.product.delete({
      where: { id },
    });
    sendSuccess(res, null, 204);
  })
);

export default router;
