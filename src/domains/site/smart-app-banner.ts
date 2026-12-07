import type { Metadata } from 'next';

import { APP_STORE_ID, SITE_URL } from './site-config';

/** Offer the app after launch; only website Coffee Card links open a specific app screen. */
export function smartAppBanner(isLive: boolean, cardPath?: string): Metadata['itunes'] {
  if (!isLive) {
    return undefined;
  }

  return {
    appId: APP_STORE_ID,
    ...(cardPath ? { appArgument: `${SITE_URL}${cardPath}` } : {}),
  };
}
