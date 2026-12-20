// Имена файлов без разделителей пути, кавычек и управляющих символов
function sanitize(value: string): string {
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u001f\u007f"\\/:*?<>|;]/g, '').trim();
}

// RFC 6266 / 5987: ASCII-фолбэк + filename* в UTF-8
export function attachmentDisposition(number: string): string {
  const asciiNumber = sanitize(number).replace(/[^A-Za-z0-9._-]/g, '') || 'invoice';
  const utf8Name = `${sanitize(`Счёт ${number}`) || 'Счёт'}.pdf`;
  const encoded = encodeURIComponent(utf8Name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `attachment; filename="invoice-${asciiNumber}.pdf"; filename*=UTF-8''${encoded}`;
}
