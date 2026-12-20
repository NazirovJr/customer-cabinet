import { formatMoney } from './money';
import { ORDER_STATUS_LABELS } from './labels';
import type { Order, OrderStatus } from './schemas';
import { calcTotals, unresolvedCount, unresolvedPhrase } from './totals';

export interface NextAction {
  kind: 'answer_manager' | 'pay_invoice' | 'none';
  title: string;
  description: string;
  nextStep: string;
}

const NONE_TITLE = 'От вас сейчас ничего не требуется';

const NONE_NEXT_STEP: Partial<Record<OrderStatus, string>> = {
  received: 'Дальше менеджер подберёт товары и пришлёт предложение со счётом на оплату.',
  matching: 'Когда подбор закончится, здесь появятся цены и счёт на оплату. Если понадобится уточнение, мы спросим вас.',
  fulfilment: 'Когда товары будут отгружены, статус заявки изменится на «Отгружена».',
  completed: 'Дальше ничего делать не нужно. Если остались вопросы, напишите менеджеру.',
  cancelled: 'Если заявку закрыли по ошибке, напишите менеджеру — он поможет оформить новую.',
};

export function deriveNextAction(order: Order): NextAction {
  const { status, paymentStatus, invoice, clarification, manager } = order;

  if (status === 'awaiting_clarification') {
    return {
      kind: 'answer_manager',
      title: 'Ответьте менеджеру',
      description: clarification
        ? `${manager.name} спрашивает: «${clarification.question}»`
        : `У менеджера ${manager.name} есть вопрос по вашей заявке.`,
      nextStep: 'После вашего ответа менеджер продолжит подбор и подготовит предложение со счётом.',
    };
  }

  if (status === 'offer_ready' && paymentStatus === 'awaiting_payment' && invoice) {
    const partial = !calcTotals(order.items).isFinal;
    const base = `Счёт ${invoice.number} на ${formatMoney(invoice.totalKopecks)} выставлен на подобранные позиции.`;
    return {
      kind: 'pay_invoice',
      title: `Оплатите счёт ${invoice.number}`,
      description: partial ? `${base} ${unresolvedPhrase(unresolvedCount(order.items))}, цена появится позже.` : base,
      nextStep: `После оплаты начнём готовить товары к отгрузке${partial ? ', а по оставшейся позиции сообщим отдельно' : ''}.`,
    };
  }

  if (status === 'offer_ready') {
    return {
      kind: 'none',
      title: NONE_TITLE,
      description: 'Предложение готово. Счёт появится в заявке.',
      nextStep: 'Мы сообщим о следующем шаге.',
    };
  }

  return {
    kind: 'none',
    title: NONE_TITLE,
    description: `${ORDER_STATUS_LABELS[status].description}.`,
    nextStep: NONE_NEXT_STEP[status] ?? 'Мы сообщим о следующем шаге.',
  };
}
