import { createServer } from '@/lib/supabase-server';
import SettingsClientPage from './client-page';

export default async function SettingsPage() {
  const supabase = await createServer();
  const { data: { user } } = await supabase.auth.getUser();
  const name = (user?.user_metadata?.full_name as string | undefined) || user?.email?.split('@')[0] || '';
  return <SettingsClientPage user={user ? { name, email: user.email ?? '' } : null} />;
}
