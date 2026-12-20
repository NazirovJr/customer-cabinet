// Зона зафиксирована намеренно: дата заявки не должна зависеть от часового пояса зрителя.
const TZ = 'Europe/Moscow';
const long = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ });
const short = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', timeZone: TZ });

export const formatDate = (iso: string): string => long.format(new Date(iso)).replace(/\s*г\.$/, '');
export const formatShortDate = (iso: string): string => short.format(new Date(iso));
