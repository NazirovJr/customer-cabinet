import type { ItemStatus, OrderStatus, PaymentStatus } from './schemas';

export interface StatusLabel {
  title: string;
  description: string;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, StatusLabel> = {
  received: { title: 'Заявка принята', description: 'Заявка в работе, менеджер скоро начнёт подбор' },
  matching: { title: 'Подбираем товары', description: 'Ищем предложения поставщиков по вашим позициям' },
  awaiting_clarification: { title: 'Нужно ваше уточнение', description: 'Подбор остановлен: у менеджера есть вопрос к вам' },
  offer_ready: { title: 'Предложение готово', description: 'Есть цены и счёт на подобранные позиции' },
  fulfilment: { title: 'Готовим к отгрузке', description: 'Оплата получена, комплектуем товары к отгрузке' },
  completed: { title: 'Отгружена', description: 'Заявка отгружена' },
  cancelled: { title: 'Отменена', description: 'Заявка закрыта без отгрузки' },
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, StatusLabel> = {
  not_invoiced: { title: 'Счёт ещё не выставлен', description: 'Счёт появится, когда будет готово предложение' },
  awaiting_payment: { title: 'Ожидает оплаты', description: 'Счёт выставлен, ждём оплату' },
  paid: { title: 'Оплачен', description: 'Деньги получены' },
};

export const ITEM_STATUS_LABELS: Record<ItemStatus, StatusLabel> = {
  matched: { title: 'Подобрано', description: 'Предложение найдено, цена и сумма указаны' },
  pending: { title: 'Подбираем предложение', description: 'Цена появится после подбора' },
  needs_clarification: { title: 'Нужно уточнение', description: 'Менеджеру нужен ваш ответ по этой позиции' },
  unavailable: { title: 'Не поставляем', description: 'Позиция не входит в итог заявки' },
};
