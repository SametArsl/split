import { createServer } from '@/lib/supabase-server';
import StatsClientPage from './client-page';

export default async function StatsPage() {
  const supabase = await createServer();
  const { data: { user } } = await supabase.auth.getUser();
  return <StatsClientPage userId={user?.id ?? null} />;
}
