'use client';

import NextError from 'next/error';

import { APP_STORE_ID, APP_STORE_LIVE } from '@domains/site/site-config';
import { routing } from '@i18n/routing';

/**
 * The 404 for addresses that `next.config.ts` never gives a language, such as
 * a missing image.
 * Every other unknown address shows the designed page in `[locale]/not-found.tsx`.
 */
export default function RootNotFound() {
  return (
    <html lang={routing.defaultLocale}>
      <head>
        {APP_STORE_LIVE && <meta name="apple-itunes-app" content={`app-id=${APP_STORE_ID}`} />}
      </head>
      <body>
        <NextError statusCode={404} />
      </body>
    </html>
  );
}
