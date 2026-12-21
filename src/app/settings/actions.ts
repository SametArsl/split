"use server"

// What? Permanently deletes the signed-in account, the same way the mobile app does.
// Why? The delete-account Edge Function does the work (it removes the account, settings and receipt photos and keeps
// shared groups for the others). It is called from the server because the function does not answer browser
// cross-origin requests.
import { revalidatePath } from 'next/cache';
import { createServer } from '@/lib/supabase-server';

export async function deleteAccount(): Promise<{ ok: true } | { error: string }> {
  const supabase = await createServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'errors.auth_required' };

  const { data, error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
  if (error || !data?.deleted) {
    console.error('Account deletion failed:', error);
    return { error: 'settings.delete_account_failed' };
  }

  // 'local' only: the user no longer exists, so a server-side sign-out would fail and could keep the session.
  await supabase.auth.signOut({ scope: 'local' });
  revalidatePath('/', 'layout');
  return { ok: true };
}
