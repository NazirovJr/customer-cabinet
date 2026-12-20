import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { basename, isAbsolute, join, resolve, sep } from 'node:path';
import { Injectable } from '@nestjs/common';
import { InvalidStorageKeyError, InvoiceFileNotFoundError, type InvoiceStorage } from './invoice-storage';

// Каталог ассетов: dist/assets (nest build), apps/api/assets (dev, тесты, node dist), затем от cwd (serverless, монорепо-корень)
function defaultDirs(): string[] {
  return [
    join(__dirname, '..', 'assets', 'invoices'),
    join(__dirname, '..', '..', 'assets', 'invoices'),
    join(process.cwd(), 'assets', 'invoices'),
    join(process.cwd(), 'apps', 'api', 'assets', 'invoices'),
  ];
}

@Injectable()
export class LocalInvoiceStorage implements InvoiceStorage {
  private readonly dirs = defaultDirs();

  async read(storageKey: string): Promise<Buffer> {
    // ключ — только имя файла: любые разделители и абсолютные пути отвергаются
    if (!storageKey || isAbsolute(storageKey) || basename(storageKey) !== storageKey || storageKey === '..' || storageKey.includes('\0')) {
      throw new InvalidStorageKeyError('Недопустимый ключ файла');
    }
    for (const dir of this.dirs) {
      const root = resolve(dir);
      const path = resolve(root, storageKey);
      if (!path.startsWith(root + sep)) throw new InvalidStorageKeyError('Недопустимый ключ файла');
      if (existsSync(path)) return readFile(path);
    }
    throw new InvoiceFileNotFoundError(`Файл счёта не найден: ${storageKey}`);
  }
}
