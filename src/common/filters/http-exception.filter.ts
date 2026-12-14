import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const path = request.originalUrl.split('?')[0];
    const body = this.formatear(exception, request.method, path);

    if (response.headersSent) {
      response.end();
      return;
    }

    response.status(body.statusCode).json(body);
  }

  private formatear(exception: unknown, method: string, path: string) {
    if (exception instanceof HttpException && exception.getStatus() !== HttpStatus.INTERNAL_SERVER_ERROR) {
      const payload = exception.getResponse();
      const { message, ...details }: Record<string, unknown> = typeof payload === 'string'
        ? { message: payload }
        : { ...payload };

      delete details.error;
      return {
        ...details,
        statusCode: exception.getStatus(),
        message: typeof message === 'string' || Array.isArray(message) ? message : exception.message,
        path,
      };
    }

    if (
      exception instanceof Error
      && 'expose' in exception && exception.expose === true
      && 'statusCode' in exception && typeof exception.statusCode === 'number'
      && exception.statusCode >= 400 && exception.statusCode < 500
    ) {
      return { statusCode: exception.statusCode, message: exception.message, path };
    }

    this.logger.error(
      `${method} ${path}: error inesperado`,
      exception instanceof Error ? exception.stack : undefined,
    );
    return { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, message: 'Error interno del servidor', path };
  }
}
