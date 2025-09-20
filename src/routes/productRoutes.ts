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

const router = Router();

// GET all products
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const products = await prisma.product.findMany();
    sendSuccess(res, products);
  })
);

// GET a single product by id
router.get(
  '/:id',
  validate(productIdSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const product = await prisma.product.findUnique({
      where: { id: Number(id) },
    });

    if (product) {
      sendSuccess(res, product);
    } else {
      res.status(404).send('Product not found'); // Or use sendError
    }
  })
);

// POST a new product
router.post(
  '/',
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
      where: { id: Number(id) },
      data: req.body,
    });
    sendSuccess(res, updatedProduct);
  })
);

// DELETE a product
router.delete(
  '/:id',
  validate(productIdSchema),
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    await prisma.product.delete({
      where: { id: Number(id) },
    });
    sendSuccess(res, null, 204);
  })
);

export default router;
