import { getFormatter, getMessages, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';

import { DownloadIcon } from '@components/icons/icons';
import { linkButtonClass } from '@components/link-button/link-button';
import { pageTitleClass } from '@components/section/section';
import { pageMetadata } from '@domains/site/page-metadata';
import { PAGE_ROUTES } from '@domains/site/routes';
import { LEGAL_DOC_DATE_FORMAT } from '@domains/site/legal-docs';
import { type LegalPageName, legalPageSource } from '@domains/site/legal-pages';
import { mailtoHref, PHONE } from '@domains/site/site';
import { Link } from '@i18n/navigation';
import { type LocaleParams, setPageLocale } from '@i18n/page-locale';
import { TWO_DIGITS } from '@shared/format/number';
import { cn } from '@shared/styles/cn';

import { LegalContents } from './legal-contents';
import { legalDocOutline, type OutlineBlock } from './legal-doc-outline';

const paragraphClass = 'ff-ui mt-0 mb-3.5 text-base leading-[1.7] text-pretty text-ink';

/**
 * A legal page: title, date, a table of contents and numbered sections.
 * The Terms of Use and the Privacy Policy copy their PDF in `public/legal/` word for word,
 * and offer it for download. The website privacy page has no PDF.
 * On wide screens the table of contents stays on screen while scrolling.
 */
export async function LegalDoc({ doc }: { doc: LegalPageName }) {
  const translate = await getTranslations('docs');
  const format = await getFormatter();
  const { docs } = await getMessages();
  const source = legalPageSource(doc);
  const { introKeys, sections } = legalDocOutline(docs[doc]);

  type TextKey = Parameters<typeof translate>[0];
  const values = { email: source.email, phone: PHONE };
  /** The text at `key` inside this document. The key is built at run time, so TypeScript cannot check it. */
  const text = (key: string) => translate(`${doc}.${key}` as TextKey, values);
  const anchor = (sectionId: string) => `doc-${sectionId}`;
  /** Resolve links in section copy. Titles and headings use plain text. */
  const richText = (key: string) =>
    translate.rich(`${doc}.${key}` as TextKey, {
      ...values,
      emailLink: (chunks) => (
        <a href={mailtoHref(source.email)} translate="no">
          {chunks}
        </a>
      ),
      websiteOperator: (chunks) => <a href={`#${anchor('s1')}`}>{chunks}</a>,
      policy: (chunks) => <Link href={PAGE_ROUTES.privacy}>{chunks}</Link>,
    });
  const date = format.dateTime(new Date(source.date), LEGAL_DOC_DATE_FORMAT);

  return (
    <section className="mx-auto max-w-[calc(68ch+3rem)] px-6 pt-[clamp(40px,6vw,72px)] wrap-anywhere min-[980px]:max-w-[calc(68ch+260px+6.5rem)]">
      <div className="max-w-180">
        <h1 className={pageTitleClass}>{translate(`${doc}.title`)}</h1>
        <div className="ff-mono mt-5 text-xs font-medium tracking-widest text-ink-mute uppercase">
          {translate(`${doc}.dated`, { date })}
        </div>
        <div className="mt-5.5 space-y-3.5">
          {introKeys.map((key) => (
            <p key={key} className="ff-ui m-0 text-[17px] leading-[1.6] text-pretty text-ink-mute">
              {text(key)}
            </p>
          ))}
        </div>
        {source.file && (
          <a
            href={source.file}
            download
            className={cn(linkButtonClass('outline', 'lg'), 'mt-6.5 gap-2')}
          >
            <DownloadIcon size={16} />
            {translate('download')}
          </a>
        )}
      </div>
      <div className="mt-12 grid items-start gap-12 min-[980px]:grid-cols-[260px_minmax(0,1fr)] min-[980px]:gap-14">
        <LegalContents
          label={translate('contents')}
          items={sections.map((section) => ({
            id: anchor(section.id),
            title: text(section.headingKey),
          }))}
        />
        <div className="max-w-[68ch] min-w-0">
          {sections.map((section, index) => (
            <div key={section.id} id={anchor(section.id)} className="scroll-mt-2.5 pb-8">
              <div className="mb-4 flex items-baseline gap-3">
                <span
                  aria-hidden="true"
                  className="ff-mono shrink-0 text-lg font-medium tracking-[.08em] text-accent"
                >
                  {format.number(index + 1, TWO_DIGITS)}
                </span>
                <h2 className="ff-display m-0 min-w-0 text-[26px] leading-[1.15] font-normal tracking-[-0.015em] min-[980px]:text-[28px]">
                  {text(section.headingKey)}
                </h2>
              </div>
              {section.blocks.map((block) => (
                <SectionBlock key={block.id} block={block} text={richText} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function SectionBlock({ block, text }: { block: OutlineBlock; text: (key: string) => ReactNode }) {
  const texts = block.textKeys.map((key) => ({ key, text: text(key) }));

  switch (block.kind) {
    case 'h':
      return (
        <h3 className="ff-ui mt-6 mb-2.5 text-[17px] font-semibold text-ink">{texts[0]?.text}</h3>
      );
    case 'list':
      return (
        <ul className={cn(paragraphClass, 'list-disc ps-5')}>
          {texts.map((item) => (
            <li key={item.key}>{item.text}</li>
          ))}
        </ul>
      );
    case 'lines':
      return (
        <p translate="no" className={paragraphClass}>
          {texts.map((line) => (
            <span key={line.key} className="block">
              {line.text}
            </span>
          ))}
        </p>
      );
    case 'p':
      return <p className={paragraphClass}>{texts[0]?.text}</p>;
  }
}

/** A legal document page's title, description and address. */
export async function legalDocMetadata(doc: LegalPageName, params: LocaleParams['params']) {
  const locale = await setPageLocale(params);
  const translate = await getTranslations({ locale, namespace: `docs.${doc}` });
  const { docs } = await getMessages({ locale });
  const [firstParagraph = ''] = legalDocOutline(docs[doc]).introKeys;

  return pageMetadata({
    locale,
    title: translate('title'),
    // The key is built at run time, so TypeScript cannot check it.
    description: translate(firstParagraph as Parameters<typeof translate>[0]),
    path: PAGE_ROUTES[doc],
  });
}
