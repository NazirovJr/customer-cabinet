import { baseOrder, type Order } from '@gector/shared';
import { hashToken } from '../src/common/hash-token';

export const DEMO_TOKEN = 'demo-853933';
export const INVOICE_STORAGE_KEY = 'invoice-demo.pdf';

// Данные для записи в БД из заявки контракта; общие для сида и тестов маппера
export function buildSeedData(source: Order = baseOrder, token: string = DEMO_TOKEN) {
  const { payer, invoice } = source;
  const offerEvent = source.events.find((e) => e.status === 'offer_ready');
  return {
    order: {
      number: source.number,
      accessTokenHash: hashToken(token),
      status: source.status,
      paymentStatus: source.paymentStatus,
      currency: source.currency,
      createdAt: new Date(source.createdAt),
      updatedAt: new Date(source.updatedAt),
    },
    customer: {
      name: payer.name,
      inn: payer.inn,
      kpp: payer.kpp,
      address: payer.address,
      email: payer.email,
    },
    items: source.items.map(({ id, ...item }) => ({ position: id, ...item })),
    invoice: invoice && {
      number: invoice.number,
      totalKopecks: invoice.totalKopecks,
      storageKey: INVOICE_STORAGE_KEY,
      filename: invoice.filename,
      issuedAt: new Date(offerEvent?.at ?? source.updatedAt),
    },
    events: source.events.map((e) => ({ status: e.status, occurredAt: new Date(e.at) })),
  };
}
