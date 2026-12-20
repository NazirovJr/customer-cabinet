const rules = new Intl.PluralRules('ru-RU');

/** forms: [один, несколько, много] — «позиция», «позиции», «позиций». */
export function plural(n: number, forms: readonly [string, string, string]): string {
  const category = rules.select(Math.abs(n));
  return category === 'one' ? forms[0] : category === 'few' ? forms[1] : forms[2];
}
