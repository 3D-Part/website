// The site shows what the admin changed at once. Every page is made on each
// visit from fresh shop data (no cached data, no cached page): a cached page
// on AWS Amplify sits in CloudFront for minutes and an on-demand refresh from
// the API never reaches it, so a change in the admin (home tiles, products,
// prices, the menu…) could take five minutes or more to show. The shop's
// traffic is small, so a few API calls per visit cost little.
export const revalidateTime = 0;
export const SITE_TAG = "shop";
/** What every call to the shop API passes to fetch: never kept, always fresh. */
export const cached = { revalidate: revalidateTime, tags: [SITE_TAG] };
