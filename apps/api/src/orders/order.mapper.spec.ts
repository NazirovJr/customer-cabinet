import { Order, baseOrder } from '@gector/shared';
import { describe, expect, it } from 'vitest';
import { buildOrderRecord } from '../../test/helpers';
import { mapOrder } from './order.mapper';

describe('mapOrder', () => {
  it('для данных сида совпадает с эталонной заявкой', () => {
    expect(mapOrder(buildOrderRecord())).toEqual(baseOrder);
  });

  it('результат проходит схему Order', () => {
    expect(() => Order.parse(mapOrder(buildOrderRecord()))).not.toThrow();
  });

  it('без счёта отдаёт invoice: null', () => {
    expect(mapOrder({ ...buildOrderRecord(), invoices: [] }).invoice).toBeNull();
  });
});
