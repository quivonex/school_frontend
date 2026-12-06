import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { GraduationCap } from 'lucide-react';
import { env } from '@/config/env';

/** Simple page frame for the public (no login) admission pages. */
export function PublicLayout({ schoolName, logo, title, subtitle, children }: { schoolName?: string; logo?: string | null; title: string; subtitle?: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
          {logo ? (
            <img src={logo} alt="" className="h-9 w-9 rounded-lg border border-slate-200 object-cover" />
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary-600 to-violet-600 text-white">
              <GraduationCap className="h-5 w-5" />
            </span>
          )}
          <span className="min-w-0 flex-1 truncate font-semibold text-slate-900">{schoolName || env.appName}</span>
          <Link to="/enquiry-status" className="text-sm font-medium text-primary-600 hover:underline">
            Check status
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </main>
      <footer className="pb-8 text-center text-xs text-slate-400">
        {env.appName} · <Link to="/login" className="hover:underline">Staff login</Link>
      </footer>
    </div>
  );
}
