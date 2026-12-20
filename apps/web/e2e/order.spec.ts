import { expect, test, type Page } from '@playwright/test';

const ORDER = '/o/demo-853933';
const SCENARIOS = [
  { id: 'received', radio: 'Заявка принята', status: 'Заявка принята' },
  { id: 'matching', radio: 'Подбираем товары', status: 'Подбираем товары' },
  { id: 'clarification', radio: /Нужно ваше уточнение/, status: 'Нужно ваше уточнение' },
  { id: 'offer-partial', radio: /Предложение готово/, status: 'Предложение готово' },
  { id: 'paid', radio: /Готовим к отгрузке/, status: 'Готовим к отгрузке' },
  { id: 'completed', radio: 'Отгружена', status: 'Отгружена' },
] as const;

const h1 = (page: Page) => page.getByRole('heading', { level: 1 });
const hasHorizontalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);

test('заявка открывается по прямой ссылке: статус, итог, «9 из 10»', async ({ page }) => {
  await page.goto(ORDER);
  await expect(h1(page)).toHaveText('Заявка № 853933');
  await expect(page).toHaveTitle(/853933/);
  await expect(page.getByText('Предложение готово').first()).toBeVisible();
  await expect(page.getByText('Итого по 9 из 10 позиций')).toBeVisible();
  await expect(page.getByText('131 786 ₽').first()).toBeVisible();
  await expect(page.getByText('Подобрано 9 из 10')).toBeVisible();
});

test('позиция 10 без цены: нет «0 ₽»', async ({ page }) => {
  await page.goto(ORDER);
  const rows = page.getByRole('row').filter({ hasText: 'Вы запросили' });
  await expect(rows).toHaveCount(10);
  const last = rows.last();
  await expect(last).toContainText('Подбираем предложение');
  await expect(last).not.toContainText(/(^|[^\d])0\s?₽/);
});

test('кнопка «Скачать счёт» отдаёт PDF', async ({ page }) => {
  await page.goto(ORDER);
  const link = page.getByRole('link', { name: /Скачать счёт/ }).first();
  const href = await link.getAttribute('href');
  expect(href).toBeTruthy();
  const response = await page.request.get(href as string);
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('application/pdf');
  expect((await response.body()).subarray(0, 5).toString('latin1')).toBe('%PDF-');

  const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
  expect(download.suggestedFilename()).toBe('Счёт DEMO-853933.pdf');
});

test('демо-панель переключает сценарии: статус и URL', async ({ page, isMobile }) => {
  await page.goto(ORDER);
  const group = page.getByRole('radiogroup', { name: 'Сценарий заявки' });
  if (isMobile) {
    // на телефоне панель свёрнута по умолчанию
    await expect(group).toBeHidden();
    await page.getByRole('button', { name: 'Развернуть' }).click();
  } else {
    await expect(page.getByRole('button', { name: 'Свернуть' })).toBeVisible();
  }
  await expect(group).toBeVisible();
  for (const s of SCENARIOS) {
    await group.getByRole('radio', { name: s.radio }).click();
    if (s.id === 'offer-partial') await expect(page).not.toHaveURL(/scenario=/);
    else await expect(page).toHaveURL(new RegExp(`scenario=${s.id}$`));
    await expect(h1(page).locator('xpath=..').getByText(s.status, { exact: true })).toBeVisible();
  }
});

test('received: счёта нет', async ({ page }) => {
  await page.goto(`${ORDER}?scenario=received`);
  await expect(h1(page)).toBeVisible();
  await expect(page.getByRole('link', { name: /Скачать счёт/ })).toHaveCount(0);
  await expect(page.getByRole('main').getByText('Счёт ещё не выставлен')).toBeVisible();
});

test('paid: «Счёт оплачен»', async ({ page }) => {
  await page.goto(`${ORDER}?scenario=paid`);
  await expect(page.getByRole('main').getByText(/Счёт оплачен/).first()).toBeVisible();
});

test('неизвестный токен: страница 404', async ({ page }) => {
  await page.goto('/o/unknown-token');
  await expect(h1(page)).toHaveText('Заявка не найдена');
  await expect(page.getByRole('link', { name: 'Открыть демо-заявку' })).toBeVisible();
});

test.describe('адаптив', () => {
  // тесты сами задают ширины, дублировать в mobile-проекте незачем
  test.beforeEach(({ isMobile }) => test.skip(isMobile, 'ширины задаются в тесте'));

  for (const width of [320, 375, 768, 1024, 1280, 1440]) {
    test(`без горизонтальной прокрутки: ${width} px, все сценарии`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      for (const s of SCENARIOS) {
        await page.goto(`${ORDER}?scenario=${s.id}`);
        await expect(h1(page)).toHaveText('Заявка № 853933');
        expect(await hasHorizontalScroll(page), `${s.id} @${width}`).toBe(false);
      }
    });
  }

  test('375 px: липкая панель счёта видна и не перекрывает футер', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(ORDER);
    const bar = page.getByRole('region', { name: 'Счёт к оплате' });
    await expect(bar).toBeVisible();
    await expect(bar.getByRole('link', { name: /Скачать счёт/ })).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const footer = page.getByText('Учебные данные. Не для реальных платежей');
    await expect(footer).toBeVisible();
    const [barBox, footerBox] = await Promise.all([bar.boundingBox(), footer.boundingBox()]);
    expect((barBox?.y ?? 0) + (barBox?.height ?? 0)).toBeLessThanOrEqual((footerBox?.y ?? 0) + 1);
  });

  for (const width of [375, 320]) {
    test(`${width} px: шапка сайта в одну строку, название не обрезано`, async ({ page }) => {
      await page.setViewportSize({ width, height: 812 });
      await page.goto(ORDER);
      // вторичная подпись скрыта на экранах уже 360 px
      const texts = width >= 360 ? ['Учебный поставщик', 'Кабинет покупателя'] : ['Учебный поставщик'];
      for (const text of texts) {
        const el = page.getByRole('banner').getByText(text);
        expect((await el.boundingBox())?.height).toBeLessThan(30);
        expect(await el.evaluate((e) => e.scrollWidth <= e.clientWidth), `${text} обрезан`).toBe(true);
      }
    });
  }

  test('таблица позиций не «дребезжит» около 1024 px', async ({ page }) => {
    const layouts: string[] = [];
    for (const width of [1000, 1010, 1023, 1024, 1025, 1040]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(ORDER);
      await expect(h1(page)).toBeVisible();
      layouts.push(await page.evaluate(() => getComputedStyle(document.querySelector('table') as Element).display));
    }
    expect(new Set(layouts)).toEqual(new Set(['table']));
  });
});
