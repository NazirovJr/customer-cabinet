import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const SCENARIOS = ['received', 'matching', 'clarification', 'offer-partial', 'paid', 'completed'];

for (const id of SCENARIOS) {
  test(`axe: сценарий ${id} без serious/critical`, async ({ page }) => {
    await page.goto(`/o/demo-853933?scenario=${id}`);
    await expect(page.getByRole('heading', { level: 1, name: 'Заявка № 853933' })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    const blocking = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(blocking.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  });
}

test('один h1, заголовки без пропуска уровней', async ({ page }) => {
  await page.goto('/o/demo-853933');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  const levels = await page.locator('h1, h2, h3, h4').evaluateAll((els) => els.map((e) => Number(e.tagName[1])));
  levels.slice(1).forEach((lvl, i) => expect(lvl - (levels[i] ?? 0)).toBeLessThanOrEqual(1));
});
