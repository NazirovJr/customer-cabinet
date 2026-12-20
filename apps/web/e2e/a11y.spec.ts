import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const SCENARIOS = ['received', 'matching', 'clarification', 'offer-partial', 'paid', 'completed'];

for (const id of SCENARIOS) {
  test.describe(`сценарий ${id}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/o/demo-853933?scenario=${id}`);
      await expect(page.getByRole('heading', { level: 1, name: 'Заявка № 853933' })).toBeVisible();
    });

    test('axe: нет нарушений любой важности', async ({ page }) => {
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'])
        .analyze();
      expect(violations.map((v) => `${v.impact} ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
    });

    test('один h1, заголовки без пропуска уровней', async ({ page }) => {
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      const levels = await page.locator('h1, h2, h3, h4, h5, h6').evaluateAll((els) => els.map((e) => Number(e.tagName[1])));
      expect(levels[0]).toBe(1);
      levels.slice(1).forEach((lvl, i) => expect(lvl - (levels[i] ?? 0)).toBeLessThanOrEqual(1));
    });
  });
}
