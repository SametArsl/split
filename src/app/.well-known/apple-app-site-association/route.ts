// What? Apple's Universal Links file. Why? With it, iOS opens /join/<token> links in the FairSplit app.
import { appleTeamId, IOS_BUNDLE_ID } from '@/lib/app-links';

export function GET() {
  if (!appleTeamId) return new Response('APPLE_TEAM_ID is not set', { status: 404 });
  const body = {
    applinks: {
      details: [{ appIDs: [`${appleTeamId}.${IOS_BUNDLE_ID}`], components: [{ '/': '/join/*' }] }],
    },
  };
  return Response.json(body, { headers: { 'Cache-Control': 'public, max-age=3600' } });
}
