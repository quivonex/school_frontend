import { useState } from 'react';
import { Check, ClipboardList, Copy, CreditCard, Globe, Inbox, Search, ThumbsUp, Timer } from 'lucide-react';
import { admissionsApi } from '@/api/admissions';
import { Badge, Card, CardBody, CardHeader, IconButton, PageHeader, StatCard, Skeleton, useToast } from '@/components/ui';
import { DataTable } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDateTime } from '@/utils/format';
import { AdmissionTabs } from './AdmissionTabs';
import { STATUS_TONE, fullName } from './labels';

export function AdmissionsOverviewPage() {
  useDocumentTitle('Admissions');
  return <RequireSchool>{(schoolId) => <Overview schoolId={schoolId} />}</RequireSchool>;
}

/** Counts from the real lists of the school, latest enquiries and the public links to share. */
function Overview({ schoolId }: { schoolId: number }) {
  const { can } = usePermissions();
  const { data, loading } = useAsync(async () => {
    const [brochures, forms, payments] = await Promise.all([
      can('school_brochure/retrieve_brochure_all/') ? admissionsApi.brochures(schoolId).catch(() => null) : null,
      can('student_addmission/admission_retrieve_All/') ? admissionsApi.forms(schoolId).catch(() => null) : null,
      can('school_brochure/payment_retrieveAll/') ? admissionsApi.payments(schoolId).catch(() => null) : null,
    ]);
    return { brochures, forms, payments };
  }, [schoolId]);

  const active = (data?.brochures ?? []).filter((b) => b.is_active !== false);
  const count = (status: string) => active.filter((b) => b.status === status).length;
  const latest = active.slice().sort((a, b) => String(b.created_at ?? '').localeCompare(String(a.created_at ?? ''))).slice(0, 6);
  const value = (n: number | null) => (loading ? <Skeleton className="h-7 w-12" /> : n === null ? '-' : n);

  return (
    <>
      <PageHeader title="Admissions" description="Enquiries (brochure applications), admission forms, brochure fees and payments." />
      <AdmissionTabs />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Enquiries" value={value(data?.brochures ? active.length : null)} icon={<Inbox className="h-5 w-5" />} to="/admissions/enquiries" />
        <StatCard label="Pending approval" tone="amber" value={value(data?.brochures ? count('Pending') : null)} icon={<Timer className="h-5 w-5" />} to="/admissions/enquiries?status=Pending" />
        <StatCard
          label="Approved"
          tone="emerald"
          value={value(data?.brochures ? count('Approved') : null)}
          hint={data?.brochures ? `${count('Rejected')} rejected` : undefined}
          icon={<ThumbsUp className="h-5 w-5" />}
          to="/admissions/enquiries?status=Approved"
        />
        <StatCard
          label="Admission forms"
          tone="sky"
          value={value(data?.forms ? data.forms.length : null)}
          icon={<ClipboardList className="h-5 w-5" />}
          to="/admissions/applications"
        />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_24rem]">
        <Card>
          <CardHeader icon={<Inbox className="h-5 w-5" />} title="Latest enquiries" />
          <DataTable
            columns={[
              { key: 'brochure_id', header: 'Application ID' },
              { key: 'name', header: 'Student', render: (b) => fullName(b) },
              { key: 'class_applying_for', header: 'Class' },
              { key: 'status', header: 'Status', render: (b) => <Badge tone={STATUS_TONE[b.status]}>{b.status}</Badge> },
              { key: 'paid', header: 'Fee', render: (b) => (b.is_paydone ? <Badge tone="success">Paid</Badge> : <Badge>Unpaid</Badge>), hideOnMobile: true },
              { key: 'created_at', header: 'Received', render: (b) => formatDateTime(b.created_at), hideOnMobile: true },
            ]}
            rows={latest}
            rowKey={(b) => b.id}
            loading={loading}
            emptyTitle="No enquiries yet"
          />
        </Card>
        <div className="space-y-5">
          <PublicLinks schoolId={schoolId} />
          {data?.payments && (
            <Card>
              <CardHeader icon={<CreditCard className="h-5 w-5" />} title="Brochure payments" />
              <CardBody className="grid grid-cols-3 gap-3 text-center">
                {(['Pending', 'Completed', 'Failed'] as const).map((s) => (
                  <div key={s} className="rounded-lg bg-slate-50 p-3">
                    <p className="text-lg font-semibold text-slate-900">{data.payments!.filter((p) => p.payment_status === s).length}</p>
                    <p className="text-xs text-slate-500">{s}</p>
                  </div>
                ))}
              </CardBody>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

/** Links of the public pages (no login), to put on the school website or share with parents. */
function PublicLinks({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const [copied, setCopied] = useState<string | null>(null);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const links = [
    { key: 'enquiry', label: 'Enquiry / brochure form', icon: <Inbox className="h-4 w-4" />, url: `${origin}/enquiry/${schoolId}` },
    { key: 'apply', label: 'Admission form', icon: <ClipboardList className="h-4 w-4" />, url: `${origin}/apply/${schoolId}` },
    { key: 'status', label: 'Application status', icon: <Search className="h-4 w-4" />, url: `${origin}/enquiry-status` },
  ];
  return (
    <Card>
      <CardHeader icon={<Globe className="h-5 w-5" />} title="Public pages" description="Parents open these without logging in." />
      <CardBody className="space-y-2">
        {links.map((l) => (
          <div key={l.key} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
            <span className="text-slate-400">{l.icon}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-800">{l.label}</p>
              <a href={l.url} target="_blank" rel="noreferrer" className="block truncate text-xs text-primary-600 hover:underline">
                {l.url}
              </a>
            </div>
            <IconButton
              label="Copy link"
              icon={copied === l.key ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(l.url);
                  setCopied(l.key);
                  setTimeout(() => setCopied(null), 1500);
                } catch {
                  toast.error('Could not copy', 'Copy the link by hand.');
                }
              }}
            />
          </div>
        ))}
      </CardBody>
    </Card>
  );
}
