export const INVOICE_STORAGE = Symbol('INVOICE_STORAGE');

export interface InvoiceStorage {
  /** Читает PDF по ключу из БД; ключ из запроса сюда попадать не должен. */
  read(storageKey: string): Promise<Buffer>;
}

export class InvoiceFileNotFoundError extends Error {}
export class InvalidStorageKeyError extends Error {}
