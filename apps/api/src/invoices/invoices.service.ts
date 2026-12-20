import { ConflictException, HttpException, HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { OrdersService } from '../orders/orders.service';
import type { OrderRecord } from '../orders/order-record';
import { attachmentDisposition } from './content-disposition';
import { INVOICE_STORAGE, type InvoiceStorage } from './invoice-storage';

export interface InvoiceFile {
  content: Buffer;
  disposition: string;
}

@Injectable()
export class InvoicesService {
  private readonly logger = new Logger(InvoicesService.name);

  constructor(
    private readonly orders: OrdersService,
    @Inject(INVOICE_STORAGE) private readonly storage: InvoiceStorage,
  ) {}

  async getFile(record: OrderRecord, scenario: unknown): Promise<InvoiceFile> {
    // решение «есть ли счёт» — по заявке после наложения демо-сценария; файл — из записи БД
    const order = this.orders.toResponse(record, scenario);
    const invoice = record.invoices[0];
    if (!order.invoice || !invoice) {
      throw new ConflictException({ code: 'INVOICE_NOT_ISSUED', message: 'Счёт ещё не выставлен' });
    }
    try {
      return { content: await this.storage.read(invoice.storageKey), disposition: attachmentDisposition(invoice.number) };
    } catch (error) {
      this.logger.error(`Не удалось прочитать файл счёта ${invoice.number}: ${error instanceof Error ? `${error.constructor.name}: ${error.message}` : String(error)}`);
      throw new HttpException(
        { code: 'INVOICE_UNAVAILABLE', message: 'Файл счёта временно недоступен' },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }
}
