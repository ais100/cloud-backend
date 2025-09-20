import prisma from '../db';
import { updateProductStockAndLog } from './transactionalProductService';

describe('Transactional Product Service', () => {
  let productId: string;
  const initialStock = 100;

  beforeEach(async () => {
    // Clear and seed the database with a product before each test
    await prisma.product.deleteMany();
    const product = await prisma.product.create({
      data: {
        name: 'Test Product for Transaction',
        sku: 'TXN001',
        price: 20.00,
        stockQuantity: initialStock,
      },
    });
    productId = product.id;
  });

  afterAll(async () => {
    await prisma.product.deleteMany(); // Clean up after all tests
    await prisma.$disconnect();
  });

  it('should successfully update stock and commit the transaction', async () => {
    const quantityChange = -10; // Deduct 10
    const logMessage = 'Stock deducted for order';

    const updatedProduct = await updateProductStockAndLog(productId, quantityChange, logMessage);

    expect(updatedProduct.stockQuantity).toEqual(initialStock + quantityChange);

    const productInDb = await prisma.product.findUnique({ where: { id: productId } });
    expect(productInDb?.stockQuantity).toEqual(initialStock + quantityChange);
  });

  it('should roll back stock update if a subsequent operation fails', async () => {
    const quantityChange = -20; // Deduct 20
    const logMessage = 'Stock deducted for order - fail'; // Simulate failure

    await expect(updateProductStockAndLog(productId, quantityChange, logMessage)).rejects.toThrow('Simulated log failure');

    // Verify that the stock quantity was rolled back to its initial state
    const productInDb = await prisma.product.findUnique({ where: { id: productId } });
    expect(productInDb?.stockQuantity).toEqual(initialStock);
  });
});