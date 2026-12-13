import { APP_STORE_LIVE } from '@domains/site/site';
import site from '@messages/en/site.json' with { type: 'json' };

import { expect, test } from './fixtures';
import { openPath } from './helpers';

const CARD_IDS = ['c1', 'c-m2l5', 'cM2'];
const PRIMARY_ACTION = APP_STORE_LIVE ? site.card.open : site.availability.tryLesson;
const TEXT_SCALE = 2;

test.use({ viewport: { width: 320, height: 900 }, reducedMotion: 'reduce' });

for (const cardId of CARD_IDS) {
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`${cardId}: doubled text fits a narrow phone in ${colorScheme} mood`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await openPath(page, `/card/${cardId}`);
      await expect(
        page.getByRole('button', { name: site.nav.moodDark, exact: true }),
      ).toHaveAttribute('aria-pressed', String(colorScheme === 'dark'));
      await page.evaluate(() => document.fonts.ready);
      const heading = page.getByRole('heading', { level: 1 });
      const originalSize = await heading.evaluate((element) =>
        parseFloat(getComputedStyle(element).fontSize),
      );

      // Keep test CSS outside React-managed DOM. Match by type so streamed scripts
      // removed during hydration cannot shift selectors for visible content.
      const enlargedText = await page.evaluate(
        (scale) =>
          [...document.body.querySelectorAll('*')]
            .filter((element): element is HTMLElement => element instanceof HTMLElement)
            .map((element) => {
              const size = parseFloat(getComputedStyle(element).fontSize);
              const path: string[] = [];
              let current: Element | null = element;

              while (current && current !== document.body) {
                const parent: HTMLElement = current.parentElement!;
                const siblings = [...parent.children].filter(
                  (child) => child.localName === current!.localName,
                );
                const position = siblings.indexOf(current) + 1;

                path.unshift(`${current.localName}:nth-of-type(${position})`);
                current = parent;
              }

              return `body > ${path.join(' > ')} { font-size: ${size * scale}px !important; }`;
            })
            .join('\n'),
        TEXT_SCALE,
      );

      await page.evaluate((css) => {
        const sheet = new CSSStyleSheet();

        sheet.replaceSync(css);
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
      }, enlargedText);
      await expect
        .poll(() => heading.evaluate((element) => parseFloat(getComputedStyle(element).fontSize)))
        .toBe(originalSize * TEXT_SCALE);
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
      const clipped = await page.getByRole('main').evaluate((main) =>
        [...main.querySelectorAll('h1, h2, p, dt, dd, a')]
          .filter(
            (element) => getComputedStyle(element).display !== 'inline' && element.clientWidth > 0,
          )
          .filter(
            (element) =>
              element.scrollWidth > element.clientWidth + 1 ||
              (['hidden', 'clip'].includes(getComputedStyle(element).overflowY) &&
                element.scrollHeight > element.clientHeight + 1),
          )
          .map((element) => element.textContent),
      );

      expect(clipped).toEqual([]);

      const preview = page.getByRole('main').locator('[data-mood="dark-roast"]');
      const badgeRight = await preview.locator('.smallcaps').evaluate((badge) => {
        const text = document.createRange();

        text.selectNodeContents(badge);

        return text.getBoundingClientRect().right;
      });
      const stampLeft = await preview
        .locator('svg')
        .evaluate((stamp) => stamp.getBoundingClientRect().left);

      expect(badgeRight).toBeLessThanOrEqual(stampLeft);
    });
  }
}

test('skip navigation transfers keyboard focus into each Coffee Card', async ({ page }) => {
  for (const cardId of CARD_IDS) {
    await openPath(page, `/card/${cardId}`);
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: site.nav.skip, exact: true });

    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(
      page.getByRole('main').getByRole('link', {
        name: PRIMARY_ACTION,
        exact: true,
      }),
    ).toBeFocused();
    if (!APP_STORE_LIVE) {
      await page.keyboard.press('Tab');
      await expect(
        page.getByRole('main').getByRole('link', { name: site.card.open, exact: true }),
      ).toBeFocused();
    }
  }
});

test('The Drying Bed heading starts in view at 320px and its actions fit at 393px', async ({
  page,
}) => {
  await openPath(page, '/card/c-m2l1');
  const main = page.getByRole('main');

  await page.evaluate(() => document.fonts.ready);
  const heading = main.getByRole('heading', { level: 1 });

  await page.setViewportSize({ width: 320, height: 568 });
  await expect(heading).toBeInViewport();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(heading).toBeInViewport({ ratio: 1 });
  await expect(
    main.getByRole('link', {
      name: PRIMARY_ACTION,
      exact: true,
    }),
  ).toBeInViewport({ ratio: 1 });
  await page.setViewportSize({ width: 393, height: 852 });
  await expect(
    main.getByText(APP_STORE_LIVE ? site.card.availableOnIPhone : site.card.comingSoon),
  ).toBeInViewport({ ratio: 1 });
  await expect(main.getByRole('link', { name: site.card.open })).toBeInViewport({ ratio: 1 });
  if (!APP_STORE_LIVE) {
    const lesson = main.getByRole('link', { name: site.availability.tryLesson });

    await expect(lesson).toBeInViewport({ ratio: 1 });
    await lesson.click();
    await expect(page).toHaveURL(/\/#demo$/);
    await expect(page.locator('#demo')).toBeInViewport();
  }
});
