import { Suspense } from 'react';
import DashboardClient from './DashboardClient';
import { redirect } from 'next/navigation';
import { getUser, createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function DashboardPage({ searchParams }: { searchParams: { upgraded?: string; welcome?: string } }) {
  const user = await getUser();
  if (!user) redirect('/login');

  const supabase = await createClient();

  const [{ data: profile }, { data: lists }] = await Promise.all([
    supabase.from('profiles').select('plan,niche,full_name,email').eq('id', user.id).single(),
    supabase.from('search_lists').select('id,name,created_at').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20)
  ]);

  return (
    <Suspense fallback={null}>
      <DashboardClient
        profile={{
          plan: (profile?.plan === 'pro' ? 'pro' : 'free') as 'free' | 'pro',
          email: user.email || '',
          niche: profile?.niche || undefined,
          full_name: profile?.full_name || undefined
        }}
        lists={lists || []}
        upgraded={searchParams?.upgraded === '1'}
        welcome={searchParams?.welcome === '1'}
      />
    </Suspense>
  );
}
