import prisma from './src/db';

module.exports = async () => {
  console.log('Global teardown: Disconnecting from database...');
  await prisma.$disconnect();
  console.log('Global teardown finished.');
};