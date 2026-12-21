// What? Keeps an invite token in this browser while the person logs in or signs up.
// Why? Opening /join/<token> without a session sends them to the login page; after login the groups page finds the
// token and joins the group, the same way the mobile app keeps a pending invite through sign-in.
import { INVITE_TOKEN } from '@/lib/app-links';

const KEY = 'pending_invite';

export function savePendingInvite(token: string) {
  if (INVITE_TOKEN.test(token)) localStorage.setItem(KEY, token);
}

export function takePendingInvite(): string | null {
  const token = localStorage.getItem(KEY);
  localStorage.removeItem(KEY);
  return token && INVITE_TOKEN.test(token) ? token : null;
}
