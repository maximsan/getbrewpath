import courseFile from '@content/en/course.json' with { type: 'json' };
import { courseSchema } from '@domains/course/build-course';
import { DEMO_REWARD_CARD_ID, findCard } from '@domains/course/course';
import site from '@messages/en/site.json' with { type: 'json' };
import lesson from '@messages/en/lesson.json' with { type: 'json' };
import reward from '@messages/en/reward.json' with { type: 'json' };
import { LEGAL_PAGES, PAGE_ROUTES } from '@domains/site/routes';
import { legalPageSource } from '@domains/site/legal-pages';
import { EMAIL_HI, MAILTO_HI } from '@domains/site/site';
import { NAV_SECTIONS } from '../src/app/components/site-header/nav-items';

import { expect, test } from './fixtures';
import { openPath } from './helpers';

const demoReward = findCard(courseSchema.parse(courseFile), DEMO_REWARD_CARD_ID)?.reward;

if (!demoReward) {
  throw new Error(`The course is missing demo Coffee Card ${DEMO_REWARD_CARD_ID}`);
}

const DEMO_CARD_COUNT = 3;

/** A demo result message with the score filled in. */
const demoScore = (
  message: 'scorePerfect' | 'scorePartial' | 'resultCount',
  correctAnswers: number,
) =>
  site.demo[message]
    .replace('{correctAnswers}', String(correctAnswers))
    .replace('{total}', String(DEMO_CARD_COUNT));

test.use({ reducedMotion: 'reduce' });

test('the home logo preserves the browser action for modified clicks', async ({ page }) => {
  await openPath(page, '/');
  const brand = page.getByRole('banner').getByRole('link', { name: 'BrewPath', exact: true });
  // Check cancellation directly: platform-specific new-tab handling varies by OS.
  const cancelled = await brand.evaluate(
    (element) =>
      !element.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true }),
      ),
  );

  expect(cancelled).toBe(false);
});

test('desktop section links and the hero lesson link reach their sections', async ({ page }) => {
  await openPath(page, '/');
  for (const section of NAV_SECTIONS) {
    await page
      .getByRole('banner')
      .getByRole('link', { name: site.nav[section.label], exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`#${section.id}$`));
    await expect(page.locator(`#${section.id}`)).toBeInViewport();
  }
  await page.getByRole('banner').getByRole('link', { name: 'BrewPath', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.locator('main a[href="/#demo"]').click();
  await expect(page).toHaveURL(/#demo$/);
});

test('phone navigation closes, restores access, and follows every section', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPath(page, '/');
  const menu = page.getByRole('button', { name: site.nav.menu, exact: true });

  for (const section of NAV_SECTIONS) {
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await page
      .getByRole('navigation', { name: site.nav.primary })
      .getByRole('link', { name: new RegExp(site.nav[section.label]) })
      .click();
    await expect(page).toHaveURL(new RegExp(`#${section.id}$`));
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('main')).toHaveJSProperty('inert', false);
  }
  await menu.click();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await menu.click();
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await menu.click();
  await page.setViewportSize({ width: 1100, height: 844 });
  await expect(
    page.getByRole('button', { name: site.nav.menu, exact: true, includeHidden: true }),
  ).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('main')).toHaveJSProperty('inert', false);
});

test('the mood switch changes and persists the selected mood', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await openPath(page, '/');
  const mood = page.getByRole('button', { name: site.nav.moodDark, exact: true });
  const light = page.getByRole('button', { name: site.nav.moodLight, exact: true });

  await expect(mood).toHaveAttribute('aria-pressed', 'false');
  await mood.click();
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'dark');
  await expect(mood).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(mood).toHaveAttribute('aria-pressed', 'true');
  await light.click();
  await expect(page.locator('html')).toHaveAttribute('data-scheme', 'light');
  await expect(light).toHaveAttribute('aria-pressed', 'true');
});

for (const perfect of [true, false]) {
  test(`the lesson demo grades a ${perfect ? 'perfect' : 'partial'} run and resets`, async ({
    page,
    browserName,
  }) => {
    await page.clock.install();
    await openPath(page, '/#demo');
    const demo = page.locator('#demo');
    const next = demo.getByRole('button', { name: lesson.continue, exact: true });
    const staysAboveHomeIndicator = async (button: typeof next) => {
      await expect
        .poll(() =>
          button.evaluate((element) => {
            const indicator = element.closest('#demo')?.querySelector('[data-demo-home-indicator]');

            return (
              indicator !== undefined &&
              indicator !== null &&
              element.getBoundingClientRect().bottom < indicator.getBoundingClientRect().top
            );
          }),
        )
        .toBe(true);
    };
    const finish = async (firstAnswer: string) => {
      const answers = [firstAnswer, lesson.false, site.demo.card2.choices.c2];
      const nextQuestions = [site.demo.card1.statement, site.demo.card2.prompt];

      for (const [index, answer] of answers.entries()) {
        await expect(next).toBeDisabled();
        const selected = demo.getByRole('button', { name: new RegExp(`${answer}$`) });

        await selected.press('Enter');
        await expect(selected).toHaveAttribute('aria-pressed', 'true');
        await expect(selected).toHaveAttribute('aria-disabled', 'true');
        await selected.press('Enter');
        await expect(next).toBeEnabled();
        await staysAboveHomeIndicator(next);
        const nextQuestion = nextQuestions[index];

        if (!nextQuestion) {
          await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
        }
        await next.press('Enter');

        if (nextQuestion) {
          await expect(demo.getByRole('heading', { name: nextQuestion })).toBeFocused();
        }
      }
    };

    await finish(perfect ? site.demo.card0.choices.c2 : site.demo.card0.choices.c1);
    const celebration = demo.getByRole('button', { name: site.demo.continueToResult });

    await expect(celebration).toBeFocused();
    await expect(demo.getByRole('heading', { name: demoReward.title, exact: true })).toHaveCount(0);
    await celebration.press('Enter');
    await page.clock.resume();
    const score = demo.getByText(
      perfect ? demoScore('scorePerfect', 3) : demoScore('scorePartial', 2),
      { exact: true },
    );

    const title = demo.getByRole('heading', { name: site.demo.lessonTitle, exact: true });
    const replay = demo.getByRole('button', { name: site.demo.again, exact: true });
    const card = demo.getByRole('region', { name: demoReward.title });
    const openCard = demo.getByRole('button', {
      name: `${site.demo.earnedCard} ${demoReward.title}`,
    });

    await expect(score).toBeVisible();
    await expect(title).toBeFocused();
    await expect(demo.getByText(demoScore('resultCount', perfect ? 3 : 2))).toBeVisible();
    await expect(card).toHaveCount(0);
    await expect(replay).toHaveCount(1);
    await expect(demo.getByRole('button', { name: site.demo.restart, exact: true })).toHaveCount(0);
    await staysAboveHomeIndicator(replay);

    if (perfect) {
      const tab = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
      const back = demo.getByRole('button', { name: site.demo.backToResult, exact: true });
      const fact = card.getByText(demoReward.fact, { exact: true });

      await page.keyboard.press(tab);
      await expect(openCard).toBeFocused();
      await openCard.press('Enter');
      await expect(back).toBeFocused();
      await expect(card).toBeVisible();
      await expect(replay).toHaveCount(0);
      await expect(demo.getByText(site.demo.scrollHint)).toBeHidden();
      await expect
        .poll(() => card.evaluate((region) => region.scrollHeight - region.clientHeight))
        .toBeLessThanOrEqual(1);
      await page.keyboard.press(tab);
      await expect(card).toBeFocused();
      await expect(fact).toBeInViewport({ ratio: 0.99 });
      await back.press('Enter');
      await expect(card).toHaveCount(0);
      await expect(openCard).toBeFocused();
      await expect(demo.getByText(demoScore('resultCount', 3))).toBeVisible();
    } else {
      await expect(openCard).toHaveCount(0);
      await expect(demo.getByText(reward.earnCard)).toBeVisible();
    }
    await replay.click();
    await expect(demo.getByRole('heading', { name: site.demo.card0.prompt })).toBeFocused();
    await finish(perfect ? site.demo.card0.choices.c1 : site.demo.card0.choices.c2);
    await expect(celebration).toBeFocused();
    const focusedControl = perfect
      ? demo.getByRole('button', { name: site.demo.restart, exact: true })
      : page.getByRole('link', { name: site.hero.tryFirst, exact: true });

    await focusedControl.focus();
    await expect(focusedControl).toBeFocused();
    await page.clock.runFor(2999);
    await expect(celebration).toBeVisible();
    await page.clock.runFor(1);
    await page.clock.resume();
    await expect(
      demo.getByText(perfect ? demoScore('scorePartial', 2) : demoScore('scorePerfect', 3), {
        exact: true,
      }),
    ).toBeVisible();
    await expect(perfect ? title : focusedControl).toBeFocused();
    await demo.getByRole('button', { name: site.demo.again, exact: true }).click();
    await expect(demo.getByRole('heading', { name: site.demo.card0.prompt })).toBeFocused();
    await expect(next).toBeDisabled();
  });
}

test('every FAQ opens, closes and replaces the previous answer', async ({ page }) => {
  await openPath(page, '/#faq');
  const faq = page.locator('#faq');
  let previous: string | undefined;

  for (const item of Object.values(site.faq.items)) {
    const question = faq.getByRole('button', { name: item.q, exact: true });

    await expect(question).toHaveAttribute('aria-expanded', 'false');
    await question.click();
    await expect(question).toHaveAttribute('aria-expanded', 'true');
    const panelId = await question.getAttribute('aria-controls');

    await expect(page.locator(`[id="${panelId}"]`)).toBeVisible();
    if (previous) {
      await expect(faq.getByRole('button', { name: previous, exact: true })).toHaveAttribute(
        'aria-expanded',
        'false',
      );
    }
    previous = item.q;
  }
  await faq.getByRole('button', { name: previous!, exact: true }).click();
  await expect(faq.locator('button[aria-expanded="true"]')).toHaveCount(0);
});

test('all mascot moments select their caption and random play selects another', async ({
  page,
}) => {
  await openPath(page, '/');
  const moments = page.getByRole('group', { name: site.roasty.tapMoment });

  for (const key of Object.keys(site.roasty.chips) as (keyof typeof site.roasty.chips)[]) {
    const chip = moments.getByRole('button', { name: site.roasty.chips[key], exact: true });

    await chip.click();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    await expect(moments.locator('button[aria-pressed="true"]')).toHaveCount(1);
    await expect(page.getByText(site.roasty.lines[key], { exact: true })).toBeVisible();
  }
  await page.getByRole('button', { name: site.roasty.playMoment }).click();
  await expect(moments.getByRole('button', { name: site.roasty.chips.sleep })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await expect(moments.getByRole('button', { name: site.roasty.chips.idle })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
});

test('animated phone-menu navigation completes and can be cancelled safely', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openPath(page, '/');
  const menu = page.getByRole('button', { name: site.nav.menu, exact: true });

  await menu.click();
  await page
    .getByRole('navigation', { name: site.nav.primary })
    .getByRole('link', { name: /Pricing/ })
    .click();
  await expect(page).toHaveURL(/#pricing$/);
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await menu.click();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(page.getByRole('main')).toHaveJSProperty('inert', false);
});

test('not-found recovery wakes Roasty and returns to the website', async ({ page }) => {
  await openPath(page, '/missing-card', 404);
  const wake = page.getByRole('button', { name: site.notfound.wakeRoasty });

  await expect(wake.locator('svg text')).toHaveText(['z', 'z', 'z']);
  await wake.click();
  await expect(wake.locator('svg text')).toHaveCount(0);
  await expect(wake.locator('svg text')).toHaveText(['z', 'z', 'z'], { timeout: 4000 });
  await page.getByRole('main').getByRole('link', { name: site.notfound.back, exact: true }).click();
  await expect(page).toHaveURL('/');
});

test('every footer legal link opens the expected document', async ({ page }) => {
  await openPath(page, '/');
  for (const [key, path] of [
    ['terms', '/terms'],
    ['privacy', '/privacy'],
    ['websitePrivacy', '/privacy/website'],
  ] as const) {
    await page
      .getByRole('contentinfo')
      .getByRole('link', { name: site.footer[key], exact: true })
      .click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(site.docs[key].title);
  }
});

test('website privacy lists one email address and links to it from Your rights', async ({
  page,
}) => {
  await openPath(page, PAGE_ROUTES.websitePrivacy);
  const main = page.getByRole('main');
  const contact = main.locator('#doc-s1');

  expect((await main.innerText()).split(EMAIL_HI)).toHaveLength(2);
  await expect(contact.getByRole('link', { name: EMAIL_HI })).toHaveAttribute('href', MAILTO_HI);
  await main
    .locator('#doc-s8')
    .getByRole('link', { name: 'website operator’s contact details' })
    .click();
  await expect(page).toHaveURL(/#doc-s1$/);
});

for (const doc of LEGAL_PAGES) {
  test(`${doc}: contents links and PDF downloads reach the actual document`, async ({
    page,
    request,
  }) => {
    await openPath(page, PAGE_ROUTES[doc]);
    const contents = page.getByRole('navigation', { name: site.docs.contents });
    const links = contents.getByRole('link');

    expect(await links.count()).toBeGreaterThan(0);
    for (const link of await links.all()) {
      const target = await link.getAttribute('href');

      expect(target).toMatch(/^#doc-/);
      await link.click();
      await expect(page).toHaveURL(`${PAGE_ROUTES[doc]}${target}`);
      await expect(page.locator(target!)).toBeInViewport();
    }

    const source = legalPageSource(doc);
    const download = page.getByRole('link', { name: site.docs.download, exact: true });

    if (source.file) {
      await expect(download).toHaveAttribute('download', '');
      await expect(download).toHaveAttribute('href', source.file);
      const pdf = await request.get(source.file);

      expect(pdf.status()).toBe(200);
      expect(pdf.headers()['content-type']).toContain('application/pdf');
      expect((await pdf.body()).subarray(0, 5).toString()).toBe('%PDF-');
    } else {
      await expect(download).toHaveCount(0);
    }
  });
}

test('phone menu legal links close the menu and support links use email', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openPath(page, '/');
  const menu = page.getByRole('button', { name: site.nav.menu, exact: true });

  for (const doc of LEGAL_PAGES) {
    await menu.click();
    const navigation = page.getByRole('navigation', { name: site.nav.primary });

    await expect(navigation.locator('a[href^="mailto:"]')).toHaveAttribute('href', MAILTO_HI);
    await navigation.getByRole('link', { name: site.footer[doc], exact: true }).click();
    await expect(page).toHaveURL(PAGE_ROUTES[doc]);
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByRole('main')).toHaveJSProperty('inert', false);
  }
});

test('legal contents keep short lists visible and disclose long lists on narrow screens', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 844 });
  const nav = page.getByRole('navigation', { name: site.docs.contents });
  const toggle = nav.getByRole('button');
  const links = nav.getByRole('link');

  await openPath(page, '/privacy/website');
  await expect(toggle).toHaveCount(0);
  await expect(links).toHaveCount(9);
  for (const path of ['/privacy', '/terms']) {
    await openPath(page, path);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(links).toHaveCount(0);
    await toggle.press('Enter');
    await page.keyboard.press('Tab');
    await expect(links.first()).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await links.nth(1).click();
    await expect(page).toHaveURL(path + '#doc-s2');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#doc-s2 h2')).toBeInViewport({ ratio: 1 });
    await toggle.press('Space');
    await expect(links).toHaveCount(0);
  }
  await page.setViewportSize({ width: 980, height: 720 });
  await expect(toggle).toHaveCount(0);
  await expect(links).toHaveCount(20);
  await page.setViewportSize({ width: 979, height: 720 });
  await expect(links).toHaveCount(0);
});

test('Terms sidebar scrolls independently and tracks the current section through navigation and scrolling', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 720 });
  await openPath(page, '/terms#doc-s10');
  const nav = page.getByRole('navigation', { name: site.docs.contents });
  const current = nav.locator('[aria-current="location"]');

  await expect(current).toHaveAttribute('href', '#doc-s10');
  const last = nav.getByRole('link').last();
  const top = await page.evaluate(() => scrollY);

  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => scrollY)).toBe(top);
  await last.click();
  await expect(current).toHaveAttribute('href', '#doc-s20');
  await page.goBack();
  await expect(current).toHaveAttribute('href', '#doc-s10');
  await page.goForward();
  await expect(current).toHaveAttribute('href', '#doc-s20');
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(current).toHaveAttribute('href', '#doc-s1');
  await expect(page).toHaveURL('/terms#doc-s20');
});

test('existing contents bookmarks reach the navigation at both sizes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [width, path] of [
    [393, '/terms'],
    [1280, '/privacy'],
  ] as const) {
    await page.setViewportSize({ width, height: 720 });
    await openPath(page, path + '#doc-contents');
    await expect(page.locator('#doc-contents:target')).toBeInViewport();
  }
});

test('Terms keeps keyboard focus visible while the article scrolls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 480 });
  await openPath(page, '/terms#doc-s1');
  const nav = page.getByRole('navigation', { name: site.docs.contents });
  const first = nav.getByRole('link').first();
  const current = nav.locator('[aria-current="location"]');

  await expect(current).toHaveAttribute('href', '#doc-s1');
  await first.focus();
  await page.locator('#doc-s15').evaluate((section) => section.scrollIntoView());
  await expect(current).toHaveAttribute('href', '#doc-s15');
  await expect(first).toBeFocused();
  await expect(first).toBeInViewport({ ratio: 1 });
  await first.blur();
  await expect(current).toBeInViewport({ ratio: 1 });
});
