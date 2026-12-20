import { type Invoice } from '@gector/shared';
import { Download } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { buttonClasses, type ButtonVariant } from '@/shared/ui/Button';

// Реальный размер apps/web/public/invoice-demo.pdf (79 481 байт)
export const INVOICE_SIZE_LABEL = 'PDF, 78 КБ';

export function invoiceFileName({ number, filename }: Invoice): string {
  return filename.includes(number) ? filename : `Счёт ${number}.pdf`;
}

type Props = {
  invoice: Invoice;
  url: string;
  variant?: Extract<ButtonVariant, 'primary' | 'secondary'>;
  /** Пометка об учебном счёте под кнопкой */
  showNote?: boolean;
  paid?: boolean;
  className?: string;
};

export function InvoiceButton({ invoice, url, variant = 'secondary', showNote = true, paid = false, className }: Props) {
  return (
    <div className={cn('space-y-2', className)}>
      <a href={url} download={invoiceFileName(invoice)} className={buttonClasses(variant, 'w-full sm:w-auto')}>
        <Download aria-hidden="true" className="size-5" />
        Скачать счёт
      </a>
      <p className="text-caption text-current opacity-80">
        {INVOICE_SIZE_LABEL}
        {paid && ' · Счёт оплачен'}
        {showNote && invoice.isTraining && <> · {invoice.note}</>}
      </p>
    </div>
  );
}
