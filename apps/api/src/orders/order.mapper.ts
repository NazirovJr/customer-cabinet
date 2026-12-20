import { DEMO_MANAGER, baseOrder, type Order } from '@gector/shared';
import type { OrderRecord } from './order-record';

// В БД нет пометок о вымышленности плательщика и учебном счёте — берём их из эталонной заявки
const { payer: basePayer, invoice: baseInvoice } = baseOrder;
if (!baseInvoice) throw new Error('В эталонной заявке нет счёта');
const { isTraining, note: invoiceNote } = baseInvoice;

export function mapOrder(record: OrderRecord): Order {
  const { customer } = record;
  const invoice = record.invoices[0];
  return {
    number: record.number,
    status: record.status,
    paymentStatus: record.paymentStatus,
    currency: 'RUB',
    payer: {
      name: customer.name,
      inn: customer.inn,
      kpp: customer.kpp,
      address: customer.address,
      email: customer.email,
      isFictional: basePayer.isFictional,
      note: basePayer.note,
    },
    manager: DEMO_MANAGER,
    items: record.items.map(({ position, clientName, supplierName, supplierSku, quantity, unit, unitPriceKopecks, lineTotalKopecks, shippingEta, status, note }) => ({
      id: position,
      clientName,
      supplierName,
      supplierSku,
      quantity,
      unit,
      unitPriceKopecks,
      lineTotalKopecks,
      shippingEta,
      status,
      note,
    })),
    invoice: invoice
      ? {
          number: invoice.number,
          filename: invoice.filename,
          totalKopecks: invoice.totalKopecks,
          isTraining,
          note: invoiceNote,
        }
      : null,
    clarification: null,
    events: record.events.map((e) => ({ status: e.status, at: e.occurredAt.toISOString(), note: null })),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}
