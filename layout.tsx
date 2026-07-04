import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/supabase/server';
import { createClient } from '@/lib/supabase/server';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect('/login?next=/dashboard');

  const supabase = await createClient();
  const { data: profile } = await supabase
    .from('profiles').select('plan,full_name,email').eq('id', user.id).single();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="grid h-7 w-7 place-items-center rounded-md bg-brand-600 text-white text-sm font-bold">N</div>
            <span className="font-semibold">NicheProspect</span>
            <span className={`ml-2 rounded-full px-2 py-0.5 text-xs ${profile?.plan === 'pro' ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-slate-600'}`}>
              {profile?.plan === 'pro' ? 'PRO' : 'FREE'}
            </span>
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <span className="hidden text-slate-500 sm:inline">{profile?.email}</span>
            {profile?.plan !== 'pro' && (
              <Link href="/pricing" className="rounded-md bg-brand-600 px-3 py-1.5 text-white hover:bg-brand-700">
                Upgrade
              </Link>
            )}
            <form action="/auth/signout" method="post">
              <button className="text-slate-500 hover:text-slate-900">Sign out</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
