import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(request: Request, response: Response, next: NextFunction) {
    const inicio = performance.now();
    const ruta = request.originalUrl.split('?')[0];
    response.once('finish', () => {
      const tiempo = Math.round(performance.now() - inicio);
      this.logger.log(`[${request.method}] ${ruta} - ${response.statusCode} - ${tiempo}ms`);
    });
    next();
  }
}
