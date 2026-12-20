import rawOrderJson from './fixtures/order.raw.json';
import { fromRawOrder } from './raw';

export const rawOrder: unknown = rawOrderJson;
export const baseOrder = fromRawOrder(rawOrderJson);

export const BASE_TOTAL_KOPECKS = 13178600;
