"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.productIdSchema = exports.updateProductSchema = exports.createProductSchema = void 0;
const zod_1 = require("zod");
exports.createProductSchema = zod_1.z.object({
    body: zod_1.z.object({
        name: zod_1.z.string().min(1, 'Name is required'),
        sku: zod_1.z.string().min(1, 'SKU is required'),
        price: zod_1.z.coerce.number().positive('Price must be a positive number'),
        stockQuantity: zod_1.z.number().int().min(0, 'Stock quantity cannot be negative'),
    }),
});
exports.updateProductSchema = zod_1.z.object({
    body: zod_1.z.object({
        name: zod_1.z.string().min(1, 'Name is required').optional(),
        sku: zod_1.z.string().min(1, 'SKU is required').optional(),
        price: zod_1.z.coerce.number().positive('Price must be a positive number').optional(),
        stockQuantity: zod_1.z.number().int().min(0, 'Stock quantity cannot be negative').optional(),
    }),
    params: zod_1.z.object({
        id: zod_1.z.string().regex(/^[0-9]+$/, 'ID must be a number'),
    }),
});
exports.productIdSchema = zod_1.z.object({
    params: zod_1.z.object({
        id: zod_1.z.string().regex(/^[0-9]+$/, 'ID must be a number'),
    }),
});
