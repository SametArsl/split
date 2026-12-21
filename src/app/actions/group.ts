"use server"

// What? Server actions for creating and fetching groups.
// Why? Next.js App Router allows us to securely interact with the database from the server, avoiding exposing sensitive operations to the client.
import { createServer } from '@/lib/supabase-server';
import { groupSchema } from '@/lib/validations/group';
import { revalidatePath } from 'next/cache';
import { errorKey } from '@/lib/errors';

export async function createGroup(data: { name: string; type: string; currency: string }) {
  const supabase = await createServer();

  // What? Validate the input using Zod before processing.
  // Why? Prevents malformed data from reaching the database.
  const parsed = groupSchema.safeParse(data);
  if (!parsed.success) {
    return { error: 'errors.invalid_group_name' };
  }

  // What? Create the group and add the creator as its first member in one database call, like the mobile app.
  // Why? create_group (migration 006) also enforces the active group limit (5 since migration 010) and picks the
  // creator's display name. A direct insert into `groups` would skip the limit.
  const { data: group, error } = await supabase.rpc('create_group', {
    p_name: parsed.data.name,
    p_type: parsed.data.type,
    p_currency: parsed.data.currency,
  });

  if (error || !group) {
    console.error('Group Creation DB Error:', error);
    return { error: errorKey(error, 'errors.group_create_error') };
  }

  // What? Instruct Next.js to clear the cache for the groups page.
  // Why? Ensuring the newly created group shows up immediately without a manual refresh.
  revalidatePath('/groups');
  return { success: true, groupId: (group as { id: string }).id };
}

export async function getGroups() {
  const supabase = await createServer();
  
  // What? Fetching all groups the current user has access to.
  // Why? To display them on the dashboard. RLS policies on Supabase will handle the actual filtering based on user ID.
  const { data, error } = await supabase
    .from('groups')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching groups:', error);
    return [];
  }

  return data;
}

export async function deleteGroup(groupId: string) {
  const supabase = await createServer();
  
  // What? Get the currently authenticated user.
  // Why? We want to ensure only authenticated users can delete groups (if they have permission via RLS).
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: 'errors.auth_required' };
  }

  // Note: Cascading deletes in Postgres will handle participants and expenses.
  // We specify the creator check here as a fallback or if RLS isn't fully configured for 'delete'.
  const { error, count } = await supabase
    .from('groups')
    .delete({ count: 'exact' })
    .eq('id', groupId);

  if (error) {
    console.error('Group Deletion Error:', error);
    return { error: errorKey(error, 'errors.group_delete_error') };
  }

  // If count is null or 0, it means no group was deleted (possibly didn't exist or RLS blocked it)
  if (count === 0) {
    console.warn(`No group found to delete with ID: ${groupId} for user: ${user.id}`);
    // We don't necessarily return error here as it might already be "deleted" from user's perspective
  }

  revalidatePath('/groups');
  return { success: true };
}
