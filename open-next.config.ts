import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import staticAssetsIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache';

/**
 * Known pages and share images are built ahead of time, so the Worker serves
 * them from copies stored with the site's static files.
 * `opennextjs-cloudflare preview` and `deploy` upload those copies; a plain
 * `wrangler deploy` uploads none.
 * See https://opennext.js.org/cloudflare/caching#ssg-site
 */
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
});
