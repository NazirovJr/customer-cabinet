import { fileURLToPath } from 'node:url';
import { test } from '@playwright/test';

const OUT = fileURLToPath(new URL('../../../docs/screenshots/', import.meta.url));

const SHOTS = [
  { name: 'desktop-offer-partial', scenario: 'offer-partial', width: 1280, height: 900, mobile: false },
  { name: 'mobile-offer-partial', scenario: 'offer-partial', width: 375, height: 812, mobile: true },
  { name: 'desktop-paid', scenario: 'paid', width: 1280, height: 900, mobile: false },
  { name: 'mobile-clarification', scenario: 'clarification', width: 375, height: 812, mobile: true },
];

for (const s of SHOTS) {
  test(s.name, async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: s.width, height: s.height },
      isMobile: s.mobile,
      hasTouch: s.mobile,
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    await page.goto(`/o/demo-853933?scenario=${s.scenario}`);
    await page.getByRole('heading', { level: 1 }).waitFor();
    await page.screenshot({ path: `${OUT}${s.name}.png`, fullPage: !s.mobile });
    await context.close();
  });
}
