import course from '@content/en/course.json' with { type: 'json' };
import site from '@messages/en/site.json' with { type: 'json' };
import { BRAND_COLORS } from '@domains/site/brand';
import { legalPageSource } from '@domains/site/legal-pages';
import { cardPath, comingSoonPath, LEGAL_PAGES, PAGE_ROUTES } from '@domains/site/routes';
import {
  APP_LINKS_HOST,
  APP_STORE_ID,
  APP_STORE_LIVE,
  APP_STORE_URL,
  mailtoHref,
  SITE_HOST,
  SITE_URL,
} from '@domains/site/site';
import { routing } from '@i18n/routing';

import { expect, test } from './fixtures';
import {
  expectSiteLinks,
  expectVisitCounter,
  hexToRgb,
  linkTargets,
  openPath,
  requestOnHost,
  requestWithoutRedirect,
} from './helpers';

const firstCard = course.cards[0];

if (!firstCard) {
  throw new Error('The course has no cards; run pnpm sync-cards');
}
const CARD_PATH = cardPath(firstCard.id);
const UNKNOWN_PATH = '/no-such-path';
/** No redirect or page matches it, because the language rules match lower case only. */
const CAPITALISED_LOCALE_PATH = `/${routing.defaultLocale.toUpperCase()}${PAGE_ROUTES.terms}`;
const APPLE_LINK_FILE_PATH = '/.well-known/apple-app-site-association';

test('Safari app banner follows the launch switch and targets the specific Coffee Card', async ({
  page,
  request,
}) => {
  for (const [path, status] of [
    [PAGE_ROUTES.home, 200],
    [PAGE_ROUTES.privacy, 200],
    [CARD_PATH, 200],
    [UNKNOWN_PATH, 404],
    [CAPITALISED_LOCALE_PATH, 404],
  ] as const) {
    const response = await request.get(path);
    const tags = await page.evaluate(
      (html) => {
        const doc = new DOMParser().parseFromString(html, 'text/html');

        return Array.from(doc.head.querySelectorAll('meta[name="apple-itunes-app"]'), (tag) =>
          tag.getAttribute('content'),
        );
      },
      await response.text(),
    );

    expect(response.status()).toBe(status);
    if (!APP_STORE_LIVE) {
      expect(tags).toHaveLength(0);
    } else {
      const argument = path === CARD_PATH ? `, app-argument=${SITE_URL}${CARD_PATH}` : '';

      expect(tags).toEqual([`app-id=${APP_STORE_ID}${argument}`]);
    }
  }
});

test('home page shows the lesson demo phone', async ({ page }) => {
  await openPath(page, PAGE_ROUTES.home);
  // `useFitScale` shrinks the phone mock-up to fit its box. The phone's
  // screen stays hidden until the hook has measured that box.
  await expect(page.getByText(site.demo.card0.prompt)).toBeVisible();
  await expectSiteLinks(page);
  await expectVisitCounter(page);
});

test('the home page fits a 320px-wide phone without scrolling sideways', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openPath(page, PAGE_ROUTES.home);
  await expect(page.getByRole('button', { name: site.nav.menu })).toBeInViewport({ ratio: 1 });
  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);

  expect(pageWidth).toBe(320);
});

test('a phone in dark mode shows Dark Roast from the first paint', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  // Without the scripts the page is never hydrated, so it stays as first painted.
  await page.route('**/_next/static/chunks/*.js', (route) => route.abort());
  await openPath(page, PAGE_ROUTES.home);
  await expect(page.locator('body')).toHaveCSS(
    'background-color',
    hexToRgb(BRAND_COLORS.darkRoast),
  );
});

test("while the phone menu is open, the page under it can't be reached by keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPath(page, PAGE_ROUTES.home);
  await page.getByRole('button', { name: site.nav.menu }).click();
  await expect(page.locator('main')).toHaveJSProperty('inert', true);
  await page.keyboard.press('Escape');
  await expect(page.locator('main')).toHaveJSProperty('inert', false);
});

test('before launch, the page shows Coming soon labels, but the header and phone menu show none', async ({
  page,
}) => {
  test.skip(APP_STORE_LIVE, 'After launch, download buttons replace the labels');
  await openPath(page, PAGE_ROUTES.home);
  await expect(page.locator('main').getByText(site.availability.comingSoon).first()).toBeVisible();
  await expect(page.locator('header').getByText(site.availability.comingSoon)).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 844 });
  const menuButton = page.getByRole('button', { name: site.nav.menu });

  await menuButton.click();
  const menu = page.locator(`#${await menuButton.getAttribute('aria-controls')}`);

  await expect(menu.getByRole('link', { name: site.footer.terms })).toBeVisible();
  await expect(menu.getByText(site.availability.comingSoon)).toHaveCount(0);
});

for (const doc of LEGAL_PAGES) {
  test(`${doc} page shows its heading and contact address`, async ({ page }) => {
    await openPath(page, PAGE_ROUTES[doc]);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(site.docs[doc].title);
    expect(await linkTargets(page, 'a[href^="mailto:"]')).toContain(
      mailtoHref(legalPageSource(doc).email),
    );
    await expect(
      page.getByRole('contentinfo').getByRole('link', { name: site.footer[doc] }),
    ).toHaveAttribute('href', PAGE_ROUTES[doc]);
    await expectSiteLinks(page);
    await expectVisitCounter(page);
  });
}

test('a Coffee Card page shows its card', async ({ page }) => {
  await openPath(page, CARD_PATH);
  await expect(page.getByRole('heading', { level: 1 })).toContainText(firstCard.reward.title);
  await expectSiteLinks(page);
  await expectVisitCounter(page);
});

for (const path of [UNKNOWN_PATH, CAPITALISED_LOCALE_PATH]) {
  test(`${path} shows the not-found page, not a server error`, async ({ page }) => {
    await openPath(page, path, 404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(site.notfound.title);
    await expectSiteLinks(page);
  });
}

test('an address with the default language prefix redirects to the same address without it', async ({
  request,
}) => {
  const prefix = `/${routing.defaultLocale}`;
  const destinations = {
    [prefix]: PAGE_ROUTES.home,
    [`${prefix}${PAGE_ROUTES.terms}`]: PAGE_ROUTES.terms,
    [`${prefix}${CARD_PATH}`]: CARD_PATH,
  };

  for (const [path, destination] of Object.entries(destinations)) {
    const response = await requestWithoutRedirect(request, path);

    expect(response.status(), path).toBe(307);
    expect(response.headers().location, path).toBe(destination);
  }
});

test('a footer link opens its page without reloading the site', async ({ page }) => {
  await openPath(page, PAGE_ROUTES.home);
  let reloads = 0;

  page.on('load', () => {
    reloads += 1;
  });
  await page.getByRole('contentinfo').getByRole('link', { name: site.footer.terms }).click();
  await expect(page).toHaveURL(PAGE_ROUTES.terms);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(site.docs.terms.title);
  expect(reloads).toBe(0);
});

test('the Apple link file lets the app open only card links, on both domains', async ({
  request,
}) => {
  for (const host of [SITE_HOST, APP_LINKS_HOST]) {
    const response = await requestOnHost(request, host, APPLE_LINK_FILE_PATH);

    expect(response.status(), host).toBe(200);
    const { applinks } = (await response.json()) as {
      applinks: { details: { components: { '/': string }[] }[] };
    };
    const claimedPaths = applinks.details.flatMap((detail) =>
      detail.components.map((component) => component['/']),
    );

    expect(claimedPaths, host).toEqual(['/card/*']);
  }
});

test(`${APP_LINKS_HOST} redirects to the site, and a card link to the coming-soon page or the App Store`, async ({
  request,
}) => {
  const cardDestination = APP_STORE_LIVE
    ? APP_STORE_URL
    : `${SITE_URL}${comingSoonPath(firstCard.id)}`;
  const destinations = {
    '/': `${SITE_URL}/`,
    [PAGE_ROUTES.terms]: `${SITE_URL}${PAGE_ROUTES.terms}`,
    [CARD_PATH]: cardDestination,
  };

  for (const [path, destination] of Object.entries(destinations)) {
    const response = await requestOnHost(request, APP_LINKS_HOST, path);

    expect(response.status(), path).toBe(307);
    expect(response.headers().location, path).toBe(destination);
  }
});

test('coming-soon page returns to the shared card when the card is known', async ({ page }) => {
  test.skip(APP_STORE_LIVE, 'The coming-soon page redirects to the App Store after launch');
  await openPath(page, comingSoonPath(firstCard.id));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    site.availability.heading.replace(/<\/?em>/g, ''),
  );
  await expect(page.getByRole('main')).toContainText(site.availability.appDidNotOpen);
  await page.getByRole('link', { name: site.availability.backToCard }).click();
  await expect(page).toHaveURL(new RegExp(`${CARD_PATH}$`));
});

test('coming-soon page offers the demo, and an unknown card has no coming-soon page', async ({
  page,
}) => {
  test.skip(APP_STORE_LIVE, 'The coming-soon page redirects to the App Store after launch');
  await openPath(page, comingSoonPath('unknown'), 404);
  await openPath(page, comingSoonPath());
  const main = page.getByRole('main');

  await expect(main).not.toContainText(site.availability.appDidNotOpen);
  await expect(main.getByRole('link', { name: site.availability.backToCard })).toHaveCount(0);
  await main.getByRole('link', { name: site.availability.tryLesson }).click();
  await expect(page).toHaveURL(/#demo$/);
});

test('saved coming-soon URLs redirect directly to the App Store after launch', async ({
  request,
}) => {
  test.skip(!APP_STORE_LIVE, 'The fallback page is available before launch');

  for (const path of [comingSoonPath(), comingSoonPath(firstCard.id)]) {
    const response = await requestWithoutRedirect(request, path);

    expect(response.status(), path).toBe(307);
    expect(response.headers().location, path).toBe(APP_STORE_URL);
  }
});
