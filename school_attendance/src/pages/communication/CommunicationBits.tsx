import { useState } from 'react';
import { BadgeCheck, Megaphone, Send, Smartphone } from 'lucide-react';
import { Checkbox, Input, TabLinks, type TabLink } from '@/components/ui';
import { usePermissions } from '@/auth/useAuth';

export function CommunicationTabs() {
  const { can, role } = usePermissions();
  const tabs: TabLink[] = [{ to: '/communication', label: role === 'STUDENT' || role === 'TEACHER' ? 'My notices' : 'School notices', icon: <Megaphone className="h-4 w-4" />, end: true }];
  if (can('superuser/school_notice/retrieve/') || can('superuser/school_notice/create/'))
    tabs.push({ to: '/communication/platform', label: role === 'SUPERADMIN' ? 'Notices to schools' : 'From the platform', icon: <Send className="h-4 w-4" /> });
  if (can('superuser/Treporting-retrieveAll/')) tabs.push({ to: '/communication/reporting', label: 'Teacher reporting', icon: <BadgeCheck className="h-4 w-4" /> });
  if (can('update_app/create/')) tabs.push({ to: '/communication/app-versions', label: 'App versions', icon: <Smartphone className="h-4 w-4" /> });
  return tabs.length > 1 ? <TabLinks tabs={tabs} className="mb-5" /> : null;
}

/** Searchable checklist for choosing several people (selected teachers / students, schools). */
export function MultiPick({ options, value, onChange, emptyText = 'Nothing to choose.' }: { options: Array<{ value: string; label: string; description?: string }>; value: string[]; onChange: (v: string[]) => void; emptyText?: string }) {
  const [q, setQ] = useState('');
  const shown = options.filter((o) => `${o.label} ${o.description ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="rounded-lg border border-slate-200">
      <div className="flex items-center gap-2 border-b border-slate-100 p-2">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search people" className="flex-1" />
        <span className="shrink-0 text-xs text-slate-500">{value.length} selected</span>
      </div>
      <div className="max-h-52 space-y-2 overflow-y-auto p-3">
        {shown.length === 0 ? (
          <p className="text-sm text-slate-500">{emptyText}</p>
        ) : (
          shown.map((o) => (
            <Checkbox
              key={o.value}
              label={o.label}
              description={o.description}
              checked={value.includes(o.value)}
              onChange={(e) => onChange(e.target.checked ? [...value, o.value] : value.filter((x) => x !== o.value))}
            />
          ))
        )}
      </div>
    </div>
  );
}
