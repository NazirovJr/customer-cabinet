import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { Order } from '@gector/shared';
import { DemoService } from '../demo/demo.service';
import { mapOrder } from './order.mapper';
import type { OrderRecord } from './order-record';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(private readonly demo: DemoService) {}

  toResponse(record: OrderRecord, scenario: unknown): Order {
    const order = this.demo.apply(mapOrder(record), scenario);
    const parsed = Order.safeParse(order);
    if (!parsed.success) {
      // только пути ошибок: значения содержат персональные данные
      this.logger.error(`Заявка не прошла схему: ${parsed.error.issues.map((i) => i.path.join('.')).join(', ')}`);
      throw new HttpException(
        { code: 'ORDER_SCHEMA_MISMATCH', message: 'Не удалось сформировать заявку' },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
    return parsed.data;
  }
}
