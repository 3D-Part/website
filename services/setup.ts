// How long the site keeps its pages and the shop data. On AWS Amplify the
// CloudFront in front of the site keeps a page for this long and is not told
// when the shop changes something (the on-demand refresh only reaches the
// server's own cache), so it is short: a change in the admin shows within
// five minutes. Amplify bills the server time, not the writes, so making the
// pages again this often costs little.
export const revalidateTime = 300;
export const SITE_TAG = "shop";
/** What every cached call to the shop API passes to fetch. */
export const cached = { revalidate: revalidateTime, tags: [SITE_TAG] };
