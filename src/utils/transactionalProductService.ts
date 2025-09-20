import prisma from '../db';

export async function updateProductStockAndLog(productId: string, quantityChange: number, logMessage: string) {
  return prisma.$transaction(async (tx) => {
    // 1. Update product stock
    const updatedProduct = await tx.product.update({
      where: { id: productId },
      data: {
        stockQuantity: {
          increment: quantityChange,
        },
      },
    });

    // Simulate another related operation that might fail
    // For example, creating a log entry that depends on the product update
    // If this fails, the product stock update will also be rolled back
    if (logMessage.includes('fail')) {
      throw new Error('Simulated log failure');
    }

    // In a real scenario, you might create a log entry in a separate table
    // await tx.log.create({ data: { message: logMessage, productId: updatedProduct.id } });

    return updatedProduct;
  });
}
