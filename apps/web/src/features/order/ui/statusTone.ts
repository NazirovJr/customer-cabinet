import type { OrderStatus, PaymentStatus } from '@gector/shared';
import { AlertTriangle, CheckCircle2, Clock, CreditCard, Loader2, XCircle, type LucideIcon } from 'lucide-react';
import type { Tone } from '@/shared/ui/Badge';

export const ORDER_STATUS_VIEW: Record<OrderStatus, { tone: Tone; icon: LucideIcon }> = {
  received: { tone: 'accent', icon: Clock },
  matching: { tone: 'accent', icon: Loader2 },
  awaiting_clarification: { tone: 'attention', icon: AlertTriangle },
  offer_ready: { tone: 'accent', icon: CreditCard },
  fulfilment: { tone: 'accent', icon: Loader2 },
  completed: { tone: 'success', icon: CheckCircle2 },
  cancelled: { tone: 'neutral', icon: XCircle },
};

export const PAYMENT_STATUS_VIEW: Record<PaymentStatus, { tone: Tone; icon: LucideIcon }> = {
  not_invoiced: { tone: 'neutral', icon: Clock },
  awaiting_payment: { tone: 'attention', icon: AlertTriangle },
  paid: { tone: 'success', icon: CheckCircle2 },
};
