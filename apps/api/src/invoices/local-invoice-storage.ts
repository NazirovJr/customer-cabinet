import { readFile } from 'node:fs/promises';
import { basename, isAbsolute, join, resolve, sep } from 'node:path';
import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env';
import { InvalidStorageKeyError, InvoiceFileNotFoundError, type InvoiceStorage } from './invoice-storage';

@Injectable()
export class LocalInvoiceStorage implements InvoiceStorage {
  private readonly dirs: string[];

  constructor(@Optional() config?: ConfigService<Env, true>) {
    const override = config?.get('INVOICE_ASSETS_DIR', { infer: true });
    // dist/assets/invoices (nest build) и apps/api/assets/invoices (src, тесты, node dist без копирования)
    this.dirs = override
      ? [override]
      : [join(__dirname, '..', 'assets', 'invoices'), join(__dirname, '..', '..', 'assets', 'invoices')];
  }

  async read(storageKey: string): Promise<Buffer> {
    // ключ — только имя файла; разделители проверяются явно: на Linux «\» и «C:» — обычные символы имени
    if (!storageKey || /[\\/:\0]/.test(storageKey) || isAbsolute(storageKey) || basename(storageKey) !== storageKey || storageKey === '..') {
      throw new InvalidStorageKeyError('Недопустимый ключ файла');
    }
    for (const dir of this.dirs) {
      const root = resolve(dir);
      const path = resolve(root, storageKey);
      if (!path.startsWith(root + sep)) throw new InvalidStorageKeyError('Недопустимый ключ файла');
      try {
        return await readFile(path);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
      }
    }
    throw new InvoiceFileNotFoundError(`Файл счёта не найден: ${storageKey}`);
  }
}
