import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';

const DEFAULT_CODES: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  429: 'RATE_LIMITED',
  503: 'SERVICE_UNAVAILABLE',
};

const DB_UNAVAILABLE_PRISMA_CODES = new Set(['P1001', 'P1002', 'P1008', 'P1017']);
const DB_UNAVAILABLE_NET_CODES = new Set(['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN']);
// pg-pool при исчерпании пула / таймауте подключения кидает ошибки без кода
const POOL_MESSAGE = /timeout exceeded when trying to connect|Connection terminated|Timed out fetching a new connection/i;

// БД недоступна: коды Prisma, сетевые коды драйвера pg, в том числе в cause (driver adapter оборачивает ошибку)
function isDbUnavailable(error: unknown, depth = 0): boolean {
  if (!(error instanceof Error) || depth > 3) return false;
  const { code } = error as { code?: unknown };
  if (typeof code === 'string' && (DB_UNAVAILABLE_PRISMA_CODES.has(code) || DB_UNAVAILABLE_NET_CODES.has(code))) return true;
  return POOL_MESSAGE.test(error.message) || isDbUnavailable(error.cause, depth + 1);
}

// Единый формат ошибок { statusCode, code, message }; детали неожиданных ошибок наружу не уходят
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    if (!(exception instanceof HttpException)) {
      if (isDbUnavailable(exception)) {
        this.logger.error(exception instanceof Error ? (exception.stack ?? exception.message) : String(exception));
        res.status(503).json({ statusCode: 503, code: 'SERVICE_UNAVAILABLE', message: 'Сервис временно недоступен' });
        return;
      }
      this.logger.error(exception instanceof Error ? (exception.stack ?? exception.message) : String(exception));
      res.status(500).json({ statusCode: 500, code: 'INTERNAL', message: 'Внутренняя ошибка сервера' });
      return;
    }

    const statusCode = exception.getStatus();
    const isHealth = host.switchToHttp().getRequest<Request>().path.endsWith('/health');
    if (statusCode >= 500 && !isHealth) this.logger.error(`${statusCode}: ${exception.stack ?? exception.message}`);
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
