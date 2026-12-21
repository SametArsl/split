import GroupClientPage from './client-page';
import { createServer } from '@/lib/supabase-server';

// The page itself loads its data in the browser (like the mobile app), so the server only says who is signed in.
// Without a session the group is a guest group kept in this browser.
export default async function DynamicGroupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createServer();
  const { data: { user } } = await supabase.auth.getUser();
  return <GroupClientPage groupId={id} userId={user?.id ?? null} />;
}
