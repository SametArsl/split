// What? Settings for the mobile app's invite links (https://<this site>/join/<token>).
// Why? iOS and Android only open the app for these links when this site vouches for the app; the values below
// come from Vercel environment variables so they can be filled in without a code change.
//   APPLE_TEAM_ID                  Apple Developer Team ID (10 characters)
//   ANDROID_SHA256_FINGERPRINTS    comma-separated SHA-256 signing certificate fingerprints (Play + EAS keys)
//   IOS_APP_STORE_ID               numeric App Store id, once the app is published

export const IOS_BUNDLE_ID = 'com.sametarsl.fairsplit';
export const ANDROID_PACKAGE = 'com.sametarsl.fairsplit';
export const APP_SCHEME = 'fairsplit';

export const appleTeamId = (process.env.APPLE_TEAM_ID ?? '').trim();
export const androidFingerprints = (process.env.ANDROID_SHA256_FINGERPRINTS ?? '')
  .split(',')
  .map(s => s.trim().toUpperCase())
  .filter(Boolean);
export const iosAppStoreId = (process.env.IOS_APP_STORE_ID ?? '').trim();

export const INVITE_TOKEN = /^[0-9a-f]{32}$/i;

export function playStoreUrl(token?: string) {
  const base = `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}`;
  // The app reads this on its first launch (Play Install Referrer) and joins the group after sign-in.
  return token ? `${base}&referrer=${encodeURIComponent(`fairsplit_invite=${token}`)}` : base;
}

export function appStoreUrl() {
  return iosAppStoreId ? `https://apps.apple.com/app/id${iosAppStoreId}` : null;
}

export function openInAppUrl(token: string) {
  return `${APP_SCHEME}://join?token=${encodeURIComponent(token)}`;
}
