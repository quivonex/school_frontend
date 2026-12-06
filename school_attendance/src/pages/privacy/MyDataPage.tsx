import { useState } from 'react';
import { ChevronDown, Database, Download, FileJson, UserRound } from 'lucide-react';
import { Alert, Badge, Button, Card, CardBody, CardHeader, ErrorState, PageLoader } from '@/components/ui';
import { privacyApi } from '@/api/privacy';
import type { DataRow } from '@/api/types';
import { useAsync } from '@/hooks/useAsync';
import { useAuth } from '@/auth/useAuth';
import { humanize } from '@/utils/format';
import { cn } from '@/utils/cn';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

function display(value: unknown): string {
  if (value === null || value === undefined || value === '') return '-';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function KeyValues({ row }: { row: DataRow }) {
  return (
    <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
      {Object.entries(row).map(([key, value]) => (
        <div key={key} className="min-w-0">
          <dt className="text-xs font-medium text-slate-500">{humanize(key)}</dt>
          <dd className="break-words text-sm text-slate-800">{display(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

/** "app.ModelName" -> "Model name" */
function sectionTitle(label: string): string {
  const model = label.split('.').pop() ?? label;
  return humanize(model.replace(/([a-z])([A-Z])/g, '$1_$2'));
}

/** GET auth/my-data/: a full copy of the user's data (right to access). Not masked: it is their own data. */
export function MyDataPage() {
  useDocumentTitle('My data');
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(async () => (await privacyApi.myData()).data, []);
  const [open, setOpen] = useState<string | null>('profile');

  const download = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = `my-data-${user?.username ?? 'account'}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(href), 30_000);
  };

  if (loading && !data) return <PageLoader label="Collecting your data..." />;
  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  const sections: Array<{ key: string; title: string; rows: DataRow[]; icon: typeof Database }> = [
    { key: 'account', title: 'Login account', rows: [data.account], icon: UserRound },
    ...(data.profile ? [{ key: 'profile', title: 'School profile', rows: [data.profile], icon: UserRound }] : []),
    ...Object.entries(data.records).map(([label, rows]) => ({ key: label, title: sectionTitle(label), rows, icon: Database })),
  ];

  return (
    <div className="space-y-5">
      <Alert tone="warning" title="This copy is not masked">
        It contains your full personal details (including ID numbers). Keep the downloaded file safe.
      </Alert>
      <Card>
        <CardHeader
          icon={<FileJson className="h-5 w-5" />}
          title="Your data"
          description={`${sections.length} sections, as stored right now`}
          actions={
            <Button leftIcon={<Download className="h-4 w-4" />} onClick={download}>
              Download (JSON)
            </Button>
          }
        />
        <ul className="divide-y divide-slate-100">
          {sections.map((section) => {
            const Icon = section.icon;
            const expanded = open === section.key;
            return (
              <li key={section.key}>
                <button
                  type="button"
                  onClick={() => setOpen(expanded ? null : section.key)}
                  aria-expanded={expanded}
                  className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-slate-50"
                >
                  <Icon className="h-4 w-4 text-slate-400" />
                  <span className="flex-1 text-sm font-medium text-slate-800">{section.title}</span>
                  <Badge>{section.rows.length}</Badge>
                  <ChevronDown className={cn('h-4 w-4 text-slate-400 transition-transform', expanded && 'rotate-180')} />
                </button>
                {expanded && (
                  <CardBody className="space-y-4 bg-slate-50/50">
                    {section.rows.map((row, index) => (
                      <div key={index} className={cn(index > 0 && 'border-t border-slate-200 pt-4')}>
                        <KeyValues row={row} />
                      </div>
                    ))}
                  </CardBody>
                )}
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
