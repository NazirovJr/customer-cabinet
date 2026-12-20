import { Controller, Get, Header, Query, Req, UseGuards } from '@nestjs/common';
import { ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { Order } from '@gector/shared';
import { OrderAccessGuard } from './order-access.guard';
import type { OrderRequest } from './order-record';
import { OrdersService } from './orders.service';

@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get(':token')
  @UseGuards(OrderAccessGuard)
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'Заявка по токену из ссылки (контракт Order из @gector/shared)' })
  @ApiParam({ name: 'token', description: 'Токен доступа; демо — demo-853933' })
  @ApiQuery({ name: 'scenario', required: false, description: 'Демо-сценарий; действует только при DEMO_MODE=true' })
  @ApiOkResponse({ description: 'Заявка' })
  @ApiNotFoundResponse({ description: 'ORDER_NOT_FOUND' })
  get(@Req() req: OrderRequest, @Query('scenario') scenario?: unknown): Order {
    return this.orders.toResponse(req.order, scenario);
  }
}
