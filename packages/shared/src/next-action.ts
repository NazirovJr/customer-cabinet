import { formatMoney } from './money';
import { plural } from './plural';
import type { Order } from './schemas';
import { calcTotals, unresolvedCount } from './totals';

export type NextAction =
  | { kind: 'answer_manager'; title: string; description: string; nextStep: string }
  | { kind: 'pay_invoice'; title: string; description: string; nextStep: string }
  | { kind: 'none'; title: string; description: string; nextStep: string };

const NONE_TITLE = 'От вас сейчас ничего не требуется';

const NONE_BY_STATUS = {
  received: 'Заявка принята, менеджер скоро начнёт подбор товаров.',
  matching: 'Менеджер подбирает предложения поставщиков по вашим позициям.',
  offer_ready: 'Предложение готово, ожидаем следующий шаг.',
  fulfilment: 'Оплата получена, мы комплектуем заказ.',
  completed: 'Заказ отгружен.',
  cancelled: 'Заявка отменена и закрыта без отгрузки.',
} as const;

const NEXT_STEP_BY_STATUS = {
  received: 'Дальше менеджер подберёт товары и пришлёт предложение со счётом на оплату.',
  matching: 'Когда подбор закончится, здесь появятся цены и счёт на оплату. Если понадобится уточнение, мы спросим вас.',
  offer_ready: 'Мы свяжемся с вами, когда потребуется следующее действие.',
  fulfilment: 'Когда заказ будет отгружен, статус заявки изменится на «Отгружена».',
  completed: 'Дальше ничего делать не нужно. Если остались вопросы, напишите менеджеру.',
  cancelled: 'Если заявка была закрыта по ошибке, свяжитесь с менеджером — оформим новую.',
} as const;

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
    const sum = formatMoney(invoice.totalKopecks);
    const rest = unresolvedCount(order.items);
    const partial = !calcTotals(order.items).isFinal;
    const description = `Счёт ${invoice.number} на ${sum} выставлен на подобранные позиции.`;
    return {
      kind: 'pay_invoice',
      title: `Оплатите счёт ${invoice.number}`,
      description: partial
        ? `${description} ${rest === 1 ? 'Одна позиция' : `${rest} ${plural(rest, ['позиция', 'позиции', 'позиций'])}`} ещё подбирается, её цена появится позже.`
        : description,
      nextStep: partial
        ? 'После оплаты начнём готовить заказ к отгрузке, а по оставшейся позиции сообщим отдельно.'
        : 'После оплаты начнём готовить заказ к отгрузке.',
    };
  }

  return { kind: 'none', title: NONE_TITLE, description: NONE_BY_STATUS[status], nextStep: NEXT_STEP_BY_STATUS[status] };
}
