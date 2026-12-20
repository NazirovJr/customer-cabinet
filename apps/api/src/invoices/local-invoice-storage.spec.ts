import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { InvalidStorageKeyError, InvoiceFileNotFoundError } from './invoice-storage';
import { LocalInvoiceStorage } from './local-invoice-storage';

describe('LocalInvoiceStorage', () => {
  const storage = new LocalInvoiceStorage();

  it('читает файл по ключу', async () => {
    const buf = await storage.read('invoice-demo.pdf');
    expect(buf.subarray(0, 4).toString()).toBe('%PDF');
  });

  it.each(['../../package.json', '..\\..\\package.json', '../invoices/invoice-demo.pdf', '..', 'a/b.pdf', '', 'x\0.pdf', resolve('package.json'), '/etc/passwd', 'C:\\Windows\\win.ini'])(
    'отвергает ключ %j',
    async (key) => {
      await expect(storage.read(key)).rejects.toBeInstanceOf(InvalidStorageKeyError);
    },
  );

  it('несуществующий файл: InvoiceFileNotFoundError', async () => {
    await expect(storage.read('nope.pdf')).rejects.toBeInstanceOf(InvoiceFileNotFoundError);
  });
});
