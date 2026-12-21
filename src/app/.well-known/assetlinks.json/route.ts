// What? Android's Digital Asset Links file. Why? With it, Android opens /join/<token> links in the FairSplit app.
import { androidFingerprints, ANDROID_PACKAGE } from '@/lib/app-links';

export function GET() {
  if (androidFingerprints.length === 0) return new Response('ANDROID_SHA256_FINGERPRINTS is not set', { status: 404 });
  const body = [{
    relation: ['delegate_permission/common.handle_all_urls'],
    target: { namespace: 'android_app', package_name: ANDROID_PACKAGE, sha256_cert_fingerprints: androidFingerprints },
  }];
  return Response.json(body, { headers: { 'Cache-Control': 'public, max-age=3600' } });
}
