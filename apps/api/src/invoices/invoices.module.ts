import { Module } from '@nestjs/common';
import { OrderAccessGuard } from '../orders/order-access.guard';
import { OrdersModule } from '../orders/orders.module';
import { INVOICE_STORAGE } from './invoice-storage';
import { InvoicesController } from './invoices.controller';
import { InvoicesService } from './invoices.service';
import { LocalInvoiceStorage } from './local-invoice-storage';

@Module({
  imports: [OrdersModule],
  controllers: [InvoicesController],
  providers: [InvoicesService, OrderAccessGuard, { provide: INVOICE_STORAGE, useClass: LocalInvoiceStorage }],
})
export class InvoicesModule {}
