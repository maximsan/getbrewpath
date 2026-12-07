import { describe, expect, it } from 'vitest';

import { smartAppBanner } from './smart-app-banner';

describe('Safari Smart App Banner', () => {
  it('is absent before launch', () => {
    expect(smartAppBanner(false)).toBeUndefined();
    expect(smartAppBanner(false, '/card/c1')).toBeUndefined();
  });

  it('includes the App Store ID after launch', () => {
    expect(smartAppBanner(true)).toEqual({ appId: '6827754824' });
  });

  it('passes the canonical Coffee Card URL after launch', () => {
    expect(smartAppBanner(true, '/card/c1')).toEqual({
      appId: '6827754824',
      appArgument: 'https://getbrewpath.com/card/c1',
    });
  });
});
