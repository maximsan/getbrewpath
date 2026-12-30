import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import type { ComponentType, ReactNode } from 'react';

import { RewardCard } from '@components/brewpath/reward-card/reward-card';
import { CardsIcon, LeafIcon, RouteIcon } from '@components/icons/icons';
import { LinkButton } from '@components/link-button/link-button';
import { monoNoteClass } from '@components/section/section';
import { sectionHref } from '@components/site-header/nav-items';
import { cardRouteParams, courseCounts, findCard, getCourse } from '@domains/course/course';
import { getCardArtImage } from '@domains/course/card-art';
import { pageMetadata } from '@domains/site/page-metadata';
import { cardPath, PAGE_ROUTES } from '@domains/site/routes';
import { APP_STORE_LIVE, appCardLink } from '@domains/site/site';
import { smartAppBanner } from '@domains/site/smart-app-banner';
import { Link } from '@i18n/navigation';
import { setPageLocale } from '@i18n/page-locale';
import { cn } from '@shared/styles/cn';

interface CardPageProps {
  params: Promise<{ locale: string; id: string }>;
}

/** Every card is known at build time; any other id is a 404. */
export const dynamicParams = false;

export const generateStaticParams = cardRouteParams;

export async function generateMetadata({ params }: CardPageProps): Promise<Metadata> {
  const locale = await setPageLocale(params);
  const card = findCard(await getCourse(locale), (await params).id);

  if (!card) {
    return {};
  }

  const translate = await getTranslations({ locale, namespace: 'metadata' });
  const title = translate('cardTitle', { card: card.reward.title });
  const description = translate('cardDescription');
  const path = cardPath(card.id);

  return {
    ...pageMetadata({
      locale,
      absoluteTitle: title,
      description,
      path,
      shareImage: `${path}/opengraph-image`,
    }),
    itunes: smartAppBanner(APP_STORE_LIVE, path),
  };
}

const PITCH = [
  { key: 'lessons', Icon: RouteIcon },
  { key: 'cards', Icon: CardsIcon },
  { key: 'tree', Icon: LeafIcon },
] as const satisfies readonly { key: string; Icon: ComponentType }[];

export default async function CardPage({ params }: CardPageProps) {
  const locale = await setPageLocale(params);
  const course = await getCourse(locale);
  const card = findCard(course, (await params).id);

  if (!card) {
    notFound();
  }

  const counts = courseCounts(course);
  const illustration = await getCardArtImage(locale, card.kind, 'dark-roast');
  const translate = await getTranslations('card');
  const availability = await getTranslations('availability');
  const appLink = appCardLink(card.id);
  const strong = (chunks: ReactNode) => <strong className="font-medium text-ink">{chunks}</strong>;
  const body =
    card.source === 'lesson'
      ? translate.rich('lessonBody', {
          lesson: card.lessonTitle,
          lessonNumber: card.lessonNumber,
          module: card.moduleTitle,
          strong,
        })
      : translate.rich('moduleRewardBody', { module: card.moduleTitle, strong });

  return (
    <section className="page-width px-6 pt-6 lg:pt-[clamp(32px,5vw,64px)]">
      <div className="grid items-center gap-6 md:grid-cols-2 md:gap-8 lg:gap-10 [@media(max-height:480px)]:items-start">
        <div
          data-mood="dark-roast"
          className="relative flex min-h-88 items-center justify-center overflow-hidden rounded-[28px] border border-rule bg-surface px-4 py-5 lg:min-h-108 lg:px-6 lg:py-9"
        >
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_40%,color-mix(in_oklab,var(--accent)_16%,transparent),transparent_65%)]" />
          <div className="relative w-full max-w-[320px] wrap-anywhere [&_img]:brightness-125">
            <RewardCard reward={card.reward} illustration={illustration} preview />
          </div>
        </div>
        <div className="animate-rise-in [animation-delay:.1s]">
          <h1 className="ff-display m-0 text-[clamp(34px,4.6vw,58px)] leading-[1.02] font-normal tracking-tight text-balance wrap-anywhere">
            {translate.rich('earned', {
              card: card.reward.title,
              em: (chunks) => <em>{chunks}</em>,
            })}
          </h1>
          <p className="ff-ui mt-5 mb-0 max-w-[46ch] text-base leading-[1.6] text-pretty text-ink-mute">
            {body}
          </p>
          <div className="mt-6 flex flex-col items-center gap-2 tablet:w-48 tablet:max-w-full">
            <LinkButton
              href={APP_STORE_LIVE ? appLink : sectionHref('demo')}
              tone="ink"
              size="xl"
              className="w-full max-tablet:min-h-13"
            >
              {APP_STORE_LIVE ? translate('open') : availability('tryLesson')}
            </LinkButton>
            {!APP_STORE_LIVE && (
              <Link
                href={appLink}
                className="ff-ui inline-flex min-h-10 items-center text-center font-medium underline underline-offset-4"
              >
                {translate('open')}
              </Link>
            )}
            <div className={cn(monoNoteClass, 'text-center text-xs')}>
              {translate(APP_STORE_LIVE ? 'availableOnIPhone' : 'comingSoon')}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-12 grid gap-7 md:mt-16 md:grid-cols-3 lg:mt-18">
        {PITCH.map(({ key, Icon }) => (
          <div
            key={key}
            className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 md:flex md:flex-col md:items-start md:gap-3"
          >
            <span
              className={cn(
                'inline-flex size-7 items-center justify-center text-accent',
                key !== 'lessons' && '[&>svg]:scale-115',
              )}
            >
              <Icon />
            </span>
            <h2 className="ff-display m-0 text-[22px] leading-[1.1] font-normal tracking-[-0.01em]">
              {translate(`pitch.${key}.title`, {
                lessons: counts.lessons,
                cards: counts.cards,
              })}
            </h2>
            <p className="ff-ui col-start-2 m-0 text-[15px] leading-[1.55] text-pretty text-ink-mute">
              {translate(`pitch.${key}.body`)}
            </p>
          </div>
        ))}
      </div>
      <div className="ff-ui mt-10 text-[15px] whitespace-pre-line text-ink-mute">
        {translate.rich('curious', {
          link: (chunks) => (
            <Link href={PAGE_ROUTES.home} className="font-medium underline underline-offset-4">
              {chunks}
            </Link>
          ),
        })}
      </div>
    </section>
  );
}
