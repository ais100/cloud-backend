import express, { Request, Response } from 'express';
import productRoutes from './routes/productRoutes';
import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import errorHandler from './middleware/errorHandler';
import logger from './utils/logger';
import helmet from 'helmet';

const app = express();
app.use(express.json());
app.use(helmet()); // Add Helmet middleware here
const port = 3001;

// API Routes
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);

// Root endpoint
app.get('/', (req: Request, res: Response) => {
  res.send('Hello, GrocerEase Backend!');
});

// Error Handler
app.use(errorHandler);

const server = app.listen(port, () => {
  logger.info(`Server is running at http://localhost:${port}`);
});

export default app;
export { server };