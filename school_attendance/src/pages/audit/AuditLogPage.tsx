import { useEffect, useState } from 'react';
import { Eye, RotateCcw } from 'lucide-react';
import { auditApi, auditOutcome, moduleOf, type AuditLogEntry } from '@/api/audit';
import { errorMessage, isCancelled } from '@/api/errors';
import type { Pagination as PageMeta } from '@/api/types';
import { Badge, Button, Combobox, IconButton, Input, Modal, PageHeader, Select } from '@/components/ui';
import { DataTable, PAGE_SIZES, Pagination, TableCard, type Column } from '@/components/data';
import { useAuth } from '@/auth/useAuth';
import { ROLES, ROLE_LABELS } from '@/config/roles';
import { useSchool } from '@/school/SchoolContext';
import { useDebouncedValue } from '@/hooks/useDebounce';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDateTime } from '@/utils/format';
import { AuditTabs } from './AuditBits';

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const EMPTY = { username: '', role: '', method: '', path: '', status_code: '', date_from: '', date_to: '', school: '' };

/**
 * Read-only audit log (GET auth/audit-logs/) with server filters and server paging.
 * A school admin sees only their school (backend rule); the super admin can pick a school.
 */
export function AuditLogPage() {
  useDocumentTitle('Audit log');
  const { user } = useAuth();
  const { schools } = useSchool();
  const isSuper = user?.role === 'SUPERADMIN';
  const [f, setF] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[1]);
  const [rows, setRows] = useState<AuditLogEntry[]>([]);
  const [meta, setMeta] = useState<PageMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const [detail, setDetail] = useState<AuditLogEntry | null>(null);
  // Text filters wait for typing to stop; selects apply at once.
  const username = useDebouncedValue(f.username);
  const path = useDebouncedValue(f.path);
  const statusCode = useDebouncedValue(f.status_code);
  const dateError = f.date_from && f.date_to && f.date_to < f.date_from ? 'The end date is before the start date.' : null;

  const set = (key: keyof typeof EMPTY) => (value: string) => {
    setF((v) => ({ ...v, [key]: value }));
    setPage(1);
  };

  useEffect(() => {
    if (dateError) return;
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    auditApi
      .list(
        {
          username,
          role: f.role,
          method: f.method,
          path,
          status_code: /^\d{3}$/.test(statusCode) ? statusCode : '',
          date_from: f.date_from,
          date_to: f.date_to,
          ...(isSuper && f.school ? { school: Number(f.school) } : {}),
          page,
          page_size: pageSize,
        },
        controller.signal,
      )
      .then((res) => {
        setRows(res.data ?? []);
        setMeta(res.pagination);
        setLoading(false);
      })
      .catch((err) => {
        if (isCancelled(err)) return;
        setError(errorMessage(err));
        setLoading(false);
      });
    return () => controller.abort();
  }, [username, path, statusCode, f.role, f.method, f.date_from, f.date_to, f.school, isSuper, page, pageSize, dateError, tick]);

  const schoolName = (id: number | null) => (id ? (schools.find((s) => s.id === id)?.school_name ?? `School #${id}`) : '-');
  const columns: Column<AuditLogEntry>[] = [
    { key: 'created_at', header: 'Time', render: (e) => <span className="whitespace-nowrap">{formatDateTime(e.created_at)}</span> },
    {
      key: 'user',
      header: 'User',
      render: (e) => (
        <div>
          <p className="font-medium text-slate-900">{e.username || 'Anonymous'}</p>
          <p className="text-xs text-slate-500">{e.role ? ROLE_LABELS[e.role] : '-'}</p>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (e) => (
        <div className="min-w-0">
          <span className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-700">{e.method}</span>
          <span className="break-all font-mono text-xs text-slate-600">{e.path}</span>
        </div>
      ),
    },
    { key: 'module', header: 'Module', hideOnMobile: true, render: (e) => moduleOf(e.path) || '-' },
    {
      key: 'status',
      header: 'Result',
      render: (e) => {
        const o = auditOutcome(e);
        return <Badge tone={o === 'ok' ? 'success' : o === 'denied' ? 'warning' : o === 'error' ? 'danger' : 'neutral'}>{e.status_code}</Badge>;
      },
    },
    { key: 'ip', header: 'IP', hideOnMobile: true, render: (e) => e.ip_address ?? '-' },
    ...(isSuper ? [{ key: 'school', header: 'School', hideOnMobile: true, render: (e: AuditLogEntry) => schoolName(e.school) } as Column<AuditLogEntry>] : []),
  ];

  return (
    <>
      <PageHeader title="Audit log" description="Every API call: who, what, when and the result. Read-only; request bodies are never stored." />
      <AuditTabs />
      <TableCard
        toolbar={
          <div className="grid w-full gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <Input aria-label="Username" placeholder="Username (exact)" value={f.username} onChange={(e) => set('username')(e.target.value)} />
            <Input aria-label="Path" placeholder="Path contains, e.g. student_prof" value={f.path} onChange={(e) => set('path')(e.target.value)} />
            <Select aria-label="Role" value={f.role} onChange={(e) => set('role')(e.target.value)} placeholder="Any role" options={ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r] }))} />
            <Select aria-label="Method" value={f.method} onChange={(e) => set('method')(e.target.value)} placeholder="Any action" options={METHODS.map((m) => ({ value: m, label: m }))} />
            <Input aria-label="Status code" placeholder="Status code, e.g. 403" inputMode="numeric" maxLength={3} value={f.status_code} onChange={(e) => set('status_code')(e.target.value.replace(/\D/g, ''))} />
            <Input aria-label="From" type="date" value={f.date_from} onChange={(e) => set('date_from')(e.target.value)} />
            <Input aria-label="To" type="date" value={f.date_to} invalid={!!dateError} onChange={(e) => set('date_to')(e.target.value)} />
            <div className="flex gap-2">
              {isSuper && (
                <Combobox
                  className="min-w-0 flex-1"
                  value={f.school}
                  onChange={set('school')}
                  options={schools.map((s) => ({ value: String(s.id), label: s.school_name }))}
                  placeholder="All schools"
                  clearable
                />
              )}
              <Button
                variant="outline"
                leftIcon={<RotateCcw className="h-4 w-4" />}
                onClick={() => {
                  setF(EMPTY);
                  setPage(1);
                }}
              >
                Clear
              </Button>
            </div>
            {dateError && <p className="text-sm text-red-600 sm:col-span-2">{dateError}</p>}
          </div>
        }
        footer={
          <Pagination
            meta={meta}
            onPageChange={setPage}
            onPageSizeChange={(n) => {
              setPageSize(n);
              setPage(1);
            }}
            disabled={loading}
          />
        }
      >
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(e) => e.id}
          loading={loading}
          error={error}
          onRetry={() => setTick((n) => n + 1)}
          emptyTitle="No audit entries match"
          onRowClick={setDetail}
          actions={(e) => <IconButton label="Details" icon={<Eye className="h-4 w-4" />} onClick={() => setDetail(e)} />}
        />
      </TableCard>
      <Modal open={detail !== null} onClose={() => setDetail(null)} title="Audit entry" size="md">
        {detail && (
          <dl className="grid grid-cols-3 gap-x-4 gap-y-3 text-sm">
            {(
              [
                ['Time', formatDateTime(detail.created_at)],
                ['User', `${detail.username || 'Anonymous'}${detail.user ? ` (#${detail.user})` : ''}`],
                ['Role', detail.role ? ROLE_LABELS[detail.role] : '-'],
                ['School', schoolName(detail.school)],
                ['Method', detail.method],
                ['Path', detail.path],
                ['Module', moduleOf(detail.path) || '-'],
                ['Status', String(detail.status_code)],
                ['Duration', `${detail.duration_ms} ms`],
                ['IP address', detail.ip_address ?? '-'],
                ['Device', detail.user_agent || '-'],
              ] as Array<[string, string]>
            ).map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-slate-500">{k}</dt>
                <dd className="col-span-2 break-all text-slate-900">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </Modal>
    </>
  );
}
