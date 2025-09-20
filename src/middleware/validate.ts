import { Request, Response, NextFunction } from 'express';
import { ZodObject } from 'zod';

const validate = (schema: ZodObject<any>) => async (req: Request, res: Response, next: NextFunction) => {
  console.log('Validate middleware: Executing...');
  try {
    await schema.parseAsync({
      body: req.body,
      query: req.query,
      params: req.params,
    });
    next();
  } catch (error) {
    next(error);
  }
};

export default validate;
