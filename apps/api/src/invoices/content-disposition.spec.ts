import { describe, expect, it } from 'vitest';
import { attachmentDisposition } from './content-disposition';

describe('attachmentDisposition', () => {
  it('ASCII-фолбэк и percent-encoded UTF-8 имя', () => {
    expect(attachmentDisposition('DEMO-853933')).toBe(
      `attachment; filename="invoice-DEMO-853933.pdf"; filename*=UTF-8''${encodeURIComponent('Счёт DEMO-853933.pdf')}`,
    );
  });

  it('санитизирует разделители, кавычки и переводы строк', () => {
    const header = attachmentDisposition('A/../B"\r\n;x');
    expect(header).not.toMatch(/[\r\n]/);
    expect(header.match(/"/g)).toHaveLength(2);
    expect(header).toContain('filename="invoice-A..Bx.pdf"');
    expect(decodeURIComponent(header.split("UTF-8''")[1] ?? '')).toBe('Счёт A..Bx.pdf');
  });

  it('кодирует символы, которые encodeURIComponent оставляет', () => {
    expect(attachmentDisposition("N'(1)*").split("UTF-8''")[1]).not.toMatch(/['()*]/);
  });
});
