import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { sendError } from '../utils/response';
import logger from '../utils/logger';
import AppError from '../utils/errors';

const errorHandler = (err: Error, req: Request, res: Response, next: NextFunction) => {
  logger.error(err);

  if (err instanceof ZodError) {
    return sendError(
      res,
      err.issues.map((e: { message: any; }) => e.message).join(', '),
      400
    );
  }

  if (err instanceof AppError) {
    return sendError(res, err.message, err.statusCode);
  }

  sendError(res, err.message || 'Something went wrong!', 500);
};

export default errorHandler;
