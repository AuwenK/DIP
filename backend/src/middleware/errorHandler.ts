import { Request, Response, NextFunction } from 'express';
import { config } from '../config';

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error('[Error]', err.message);
  if (config.isDev) {
    console.error(err.stack);
  }
  res.status(500).json({
    error: 'Internal server error',
    ...(config.isDev ? { message: err.message } : {}),
  });
}
