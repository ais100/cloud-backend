import express, { Request, Response } from 'express';
import productRoutes from './routes/productRoutes';
import errorHandler from './middleware/errorHandler';
import logger from './utils/logger';

const app = express();
app.use(express.json());
const port = 3001;

// API Routes
app.use('/api/products', productRoutes);

// Root endpoint
app.get('/', (req: Request, res: Response) => {
  res.send('Hello, GrocerEase Backend!');
});

// Error Handler
app.use(errorHandler);

app.listen(port, () => {
  logger.info(`Server is running at http://localhost:${port}`);
});