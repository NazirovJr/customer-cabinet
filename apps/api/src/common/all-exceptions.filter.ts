import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Response } from 'express';

const DEFAULT_CODES: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  429: 'RATE_LIMITED',
  503: 'SERVICE_UNAVAILABLE',
};

// Единый формат ошибок { statusCode, code, message }; детали неожиданных ошибок наружу не уходят
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    if (!(exception instanceof HttpException)) {
      this.logger.error(exception instanceof Error ? (exception.stack ?? exception.message) : String(exception));
      res.status(500).json({ statusCode: 500, code: 'INTERNAL', message: 'Внутренняя ошибка сервера' });
      return;
    }

    const statusCode = exception.getStatus();
    const body = exception.getResponse();
    // доп. поля объекта (например db: 'down' у health) сохраняем
    const fields: Record<string, unknown> = typeof body === 'object' ? { ...body } : { message: body };
    const { code, message } = fields;
    for (const key of ['code', 'message', 'error', 'statusCode']) delete fields[key];
    const text = Array.isArray(message) ? message.join('; ') : message;
    res.status(statusCode).json({
      ...fields,
      statusCode,
      code: typeof code === 'string' ? code : (DEFAULT_CODES[statusCode] ?? HttpStatus[statusCode] ?? 'ERROR'),
      message: typeof text === 'string' ? text : exception.message,
    });
  }
}
