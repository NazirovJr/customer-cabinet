import { CanActivate, ExecutionContext, Injectable, NotFoundException } from '@nestjs/common';
import { hashToken } from '../common/hash-token';
import { PrismaService } from '../prisma/prisma.service';
import { ORDER_INCLUDE, type OrderRequest } from './order-record';

const MAX_TOKEN_LENGTH = 128;

@Injectable()
export class OrderAccessGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<OrderRequest>();
    const token: unknown = req.params.token;
    const order =
      typeof token === 'string' && token && token.length <= MAX_TOKEN_LENGTH
        ? await this.prisma.order.findUnique({
            where: { accessTokenHash: hashToken(token) },
            include: ORDER_INCLUDE,
          })
        : null;
    if (!order) {
      throw new NotFoundException({ code: 'ORDER_NOT_FOUND', message: 'Заявка не найдена' });
    }
    req.order = order;
    return true;
  }
}
