import { Controller, Get, Query, Req, Res, StreamableFile, UseGuards } from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProduces,
  ApiQuery,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { OrderAccessGuard } from '../orders/order-access.guard';
import type { OrderRequest } from '../orders/order-record';
import { InvoicesService } from './invoices.service';

@ApiTags('invoices')
@Controller('orders')
export class InvoicesController {
  constructor(private readonly invoices: InvoicesService) {}

  @Get(':token/invoice')
  @UseGuards(OrderAccessGuard)
  @ApiOperation({ summary: 'PDF счёта по токену заявки' })
  @ApiParam({ name: 'token', description: 'Токен доступа; демо — demo-853933' })
  @ApiQuery({ name: 'scenario', required: false, description: 'Демо-сценарий; действует только при DEMO_MODE=true' })
  @ApiProduces('application/pdf')
  @ApiOkResponse({ description: 'PDF счёта (attachment)', content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } } })
  @ApiNotFoundResponse({ description: 'ORDER_NOT_FOUND' })
  @ApiConflictResponse({ description: 'INVOICE_NOT_ISSUED: счёт ещё не выставлен' })
  @ApiServiceUnavailableResponse({ description: 'INVOICE_UNAVAILABLE: файл счёта недоступен' })
  async get(
    @Req() req: OrderRequest,
    @Res({ passthrough: true }) res: Response,
    @Query('scenario') scenario?: unknown,
  ): Promise<StreamableFile> {
    const { content, disposition } = await this.invoices.getFile(req.order, scenario);
    res.set({ 'Content-Type': 'application/pdf', 'Content-Length': String(content.length), 'Content-Disposition': disposition });
    return new StreamableFile(content);
  }
}
