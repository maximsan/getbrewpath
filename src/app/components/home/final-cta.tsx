import { getTranslations } from 'next-intl/server';

import { AppDownloadLink } from '@components/link-button/link-button';
import { Section } from '@components/section/section';

export async function FinalCta() {
  const translate = await getTranslations('cta');

  return (
    <Section className="pt-[clamp(40px,6vw,72px)]">
      <div
        data-mood="dark-roast"
        data-reveal
        className="relative flex flex-col items-center gap-8 overflow-hidden rounded-[28px] border border-rule bg-surface px-[clamp(24px,5vw,64px)] py-[clamp(48px,7vw,88px)] text-center"
      >
        <div className="pointer-events-none absolute top-[-40%] left-1/4 aspect-square w-1/2 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--accent)_18%,transparent),transparent)]" />
        <div className="relative">
          <h2 className="ff-display m-0 text-[clamp(32px,4.4vw,56px)] leading-[1.02] font-normal tracking-tight text-balance">
            {translate('title')}
          </h2>
          <p className="ff-ui mx-auto mt-4.5 mb-0 max-w-[44ch] text-base leading-[1.6] text-balance text-ink-mute">
            {translate('body')}
          </p>
        </div>
        <AppDownloadLink tone="accent" size="hero" hideBeforeLaunch className="relative">
          {translate('download')}
        </AppDownloadLink>
      </div>
    </Section>
  );
}
