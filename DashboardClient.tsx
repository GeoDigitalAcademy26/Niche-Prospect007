'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowRight, Sparkles, Download, RefreshCw, Crown } from 'lucide-react';

interface Prospect {
  id: string;
  company_name: string;
  website?: string | null;
  contact_name?: string | null;
  contact_role?: string | null;
  location?: string | null;
  snippet?: string | null;
  score: number;
  outreach_subject?: string | null;
  outreach_body?: string | null;
}

interface List { id: string; name: string; created_at: string; }

interface Props {
  profile: { plan: 'free' | 'pro'; niche?: string; full_name?: string; email: string };
  lists: List[];
  upgraded: boolean;
  welcome: boolean;
}

export default function DashboardClient({ profile, lists, upgraded, welcome }: Props) {
  const params = useSearchParams();
  const initialQuery = params.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  useEffect(() => {
    if (initialQuery && initialQuery !== query) setQuery(initialQuery);
  }, [initialQuery]);
  const [loading, setLoading] = useState(false);
  const [reasoning, setReasoning] = useState<string | null>(null);
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [limitMsg, setLimitMsg] = useState<string | null>(null);

  const isPro = profile.plan === 'pro';

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true); setError(null); setLimitMsg(null); setProspects([]); setReasoning(null);
    try {
      const res = await fetch('/api/research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query })
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 429) setLimitMsg(data.error);
        else setError(data.error || 'Something went wrong.');
        setLoading(false);
        return;
      }
      setReasoning(data.reasoning);
      setProspects(data.prospects as Prospect[]);
    } catch (err: any) {
      setError(err?.message || 'Network error.');
    } finally {
      setLoading(false);
    }
  };

  const generateOutreach = async (p: Prospect) => {
    const r = await fetch('/api/outreach', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prospectId: p.id })
    });
    const data = await r.json();
    if (!r.ok) {
      if (r.status === 429) alert('Daily free outreach limit reached. Upgrade for unlimited.');
      else alert(data.error || 'Failed.');
      return;
    }
    setProspects((cur) =>
      cur.map((x) => x.id === p.id ? { ...x, outreach_subject: data.subject, outreach_body: data.body, ...{ outreach_alt_subject: data.subject_alt } } : x)
    );
  };

  const exportCSV = () => {
    const rows = [
      ['Company','Contact','Role','Location','Score','Snippet','Subject','Body'],
      ...prospects.map((p) => [p.company_name, p.contact_name || '', p.contact_role || '', p.location || '', p.score, p.snippet || '', p.outreach_subject || '', p.outreach_body || ''])
    ];
    const csv = rows.map((r) => r.map((s) => `"${(s||'').toString().replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `nicheprospect-export-${Date.now()}.csv`;
    a.click();
  };

  return (
    <div className="space-y-8">
      {welcome && (
        <div className="rounded-lg bg-green-50 border border-green-200 p-4 text-sm text-green-800">
          Welcome aboard — your free tier is active. Try a search below.
        </div>
      )}
      {upgraded && (
        <div className="rounded-lg bg-brand-50 border border-brand-200 p-4 text-sm text-brand-800 flex items-center gap-2">
          <Crown className="h-4 w-4"/> You&apos;re Pro now. Unlimited everything.
        </div>
      )}

      <div className="card">
        <h1 className="text-xl font-semibold">Find prospects</h1>
        <p className="mt-1 text-sm text-slate-500">Describe your ideal client in plain English. You&apos;ll get a ranked list in seconds.</p>

        <form onSubmit={run} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input className="input flex-1"
                 placeholder="e.g. Series A SaaS startups in London with 20-80 employees, hiring SDRs"
                 value={query}
                 onChange={(e) => setQuery(e.target.value)} />
          <button className="btn-primary" disabled={loading}>
            {loading ? <><RefreshCw className="mr-2 h-4 w-4 animate-spin"/> Searching...</> : <><Sparkles className="mr-2 h-4 w-4"/>Find prospects</>}
          </button>
        </form>
        {!isPro && (
          <p className="mt-3 text-xs text-slate-500">Free tier: 5 searches/day. <Link href="/pricing" className="text-brand-600 hover:underline">Upgrade to Pro</Link> for unlimited.</p>
        )}
        {limitMsg && (
          <div className="mt-3 rounded-md bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800">
            {limitMsg} — <Link href="/pricing" className="font-medium underline">Upgrade to Pro</Link>.
          </div>
        )}
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>

      {reasoning && (
        <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700">
          <strong>How I interpreted your query:</strong> {reasoning}
        </div>
      )}

      {prospects.length > 0 && (
        <div className="card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Top prospects ({prospects.length})</h2>
            <button onClick={exportCSV} className="btn-secondary text-sm"><Download className="mr-2 h-4 w-4"/>Export CSV</button>
          </div>

          <ul className="divide-y divide-slate-200">
            {prospects.map((p) => (
              <li key={p.id} className="grid gap-3 py-4 lg:grid-cols-3 lg:items-start">
                <div className="lg:col-span-2">
                  <div className="flex items-baseline gap-2">
                    <span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">Score {p.score}</span>
                    <h3 className="text-base font-medium">{p.company_name}</h3>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    {p.contact_name && <>{p.contact_name} {p.contact_role ? `· ${p.contact_role}` : ''} {p.location ? `· ${p.location}` : ''}</>}
                  </p>
                  {p.website && <a href={p.website.startsWith('http') ? p.website : `https://${p.website}`} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs text-brand-600 hover:underline">{p.website}</a>}
                  {p.snippet && <p className="mt-2 text-sm text-slate-700">{p.snippet}</p>}

                  {p.outreach_body && (
                    <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm">
                      <div className="flex items-center gap-2 font-medium"><Sparkles className="h-3 w-3 text-brand-600"/>Personalised outreach</div>
                      <div className="mt-2"><span className="font-medium">Subject:</span> {p.outreach_subject}</div>
                      <pre className="mt-2 whitespace-pre-wrap font-sans text-slate-700">{p.outreach_body}</pre>
                    </div>
                  )}
                </div>
                <div className="flex flex-row-reverse gap-2 lg:flex-col lg:items-stretch">
                  {!p.outreach_body && (
                    <button onClick={() => generateOutreach(p)} className="btn-secondary text-sm">
                      <Sparkles className="mr-2 h-3 w-3"/> Write outreach
                    </button>
                  )}
                  {p.outreach_body && (
                    <button onClick={() => generateOutreach(p)} className="btn-secondary text-sm">
                      <RefreshCw className="mr-2 h-3 w-3"/> Regenerate
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="card">
        <h2 className="text-lg font-semibold">Recent searches</h2>
        {lists.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No saved searches yet. Run your first one above.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-200">
            {lists.map((l) => (
              <li key={l.id} className="flex items-center justify-between py-2 text-sm">
                <span>{l.name}</span>
                <span className="text-xs text-slate-500">{new Date(l.created_at).toLocaleDateString()}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
