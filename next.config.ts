import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

import { SECURITY_HEADERS } from './src/config/security-headers';
import {
  APP_LINKS_HOST,
  APP_STORE_LIVE,
  APP_STORE_URL,
  SITE_URL,
} from './src/domains/site/site-config';
import { comingSoonPath } from './src/domains/site/routes';
import { routing } from './src/i18n/routing';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const { defaultLocale, locales } = routing;

/**
 * An address in the default language, which has no language prefix, such as
 * `/terms`. Left out:
 * - files with an extension, such as `/robots.txt`;
 * - Next.js's own files under `/_next`;
 * - every language prefix, in lower case only. Next.js keeps rewriting a
 *   rewritten address, so `/en` would become `/en/en`. An uppercase prefix
 *   falls through to the site’s not-found page.
 */
const defaultLocaleAddress = `/:path((?!(?-i:${locales.join('|')})(?:/|$))(?!_next(?:/|$))[^.]*)`;

const onAppLinksHost = [{ type: 'host' as const, value: APP_LINKS_HOST }];

/**
 * If iOS doesn't open a card in the app, send the browser to the coming-soon page
 * or the App Store. Other addresses go to the same path on the main site.
 * The Apple link file is left out, because iOS rejects it behind a redirect.
 * Files in `public/` are left out too: Cloudflare serves them before these rules.
 */
const appLinksHostRedirects = [
  {
    source: '/card/:id',
    has: onAppLinksHost,
    destination: APP_STORE_LIVE ? APP_STORE_URL : `${SITE_URL}${comingSoonPath(':id')}`,
    permanent: false,
  },
  {
    source: '/:path((?!\\.well-known/apple-app-site-association$).*)',
    has: onAppLinksHost,
    destination: `${SITE_URL}/:path`,
    permanent: false,
  },
];

/** After launch, saved coming-soon addresses go to the App Store. */
const comingSoonRedirects = APP_STORE_LIVE
  ? [{ source: `${comingSoonPath()}/:id?`, destination: APP_STORE_URL, permanent: false }]
  : [];

const nextConfig: NextConfig = {
  experimental: { agentUpgrade: 'security' },
  poweredByHeader: false,
  async headers() {
    return [{ source: '/(.*)', headers: SECURITY_HEADERS }];
  },
  // `src/i18n/routing.ts` gives the default language addresses with no prefix.
  // These rules serve them. A proxy file could do the same, but OpenNext's
  // support for one on Cloudflare is still experimental.
  async redirects() {
    return [
      ...appLinksHostRedirects,
      ...comingSoonRedirects,
      {
        source: `/:locale((?-i:${defaultLocale}))/:path*`,
        destination: '/:path*',
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        // The pattern below also matches `/`, but OpenNext then serves a 404.
        { source: '/', destination: `/${defaultLocale}` },
        { source: defaultLocaleAddress, destination: `/${defaultLocale}/:path` },
      ],
    };
  },
};

export default withNextIntl(nextConfig);
