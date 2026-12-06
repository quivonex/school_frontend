import { useState } from 'react';
import { Link } from 'react-router';
import { FilePlus2, FileText } from 'lucide-react';
import { studentsApi, type BonafideEntry, type FormerBonafide } from '@/api/students';
import type { Filters } from '@/api/schools';
import { Button, Input, PageHeader } from '@/components/ui';
import { DataTable, Pagination, SearchInput, TableCard, useClientTable } from '@/components/data';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useAcademicYears, useSchoolMasterOptions } from '@/hooks/useSchoolData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate, formatDateTime } from '@/utils/format';
import { StudentTabs } from './StudentTabs';

export function CertificatesPage() {
  useDocumentTitle('Certificates');
  return <RequireSchool>{(schoolId) => <Certificates schoolId={schoolId} />}</RequireSchool>;
}

/**
 * Bonafide register (certificates issued to current students, from the student page) and
 * former-student bonafide certificates (created here from the old record, ADMIN only).
 */
function Certificates({ schoolId }: { schoolId: number }) {
  const { can } = usePermissions();
  const [view, setView] = useState<'current' | 'former'>('current');
  const showFormer = can('student_prof/former_bonafide_filter/') || can('student_prof/create-bonafide/');
  return (
    <>
      <PageHeader title="Certificates" description="Bonafide certificates issued by the school. Transfer certificates are issued from each student's page." />
      <StudentTabs />
      {showFormer && (
        <div className="mb-4 flex gap-2">
          <Button size="sm" variant={view === 'current' ? 'secondary' : 'ghost'} onClick={() => setView('current')}>
            Current students
          </Button>
          <Button size="sm" variant={view === 'former' ? 'secondary' : 'ghost'} onClick={() => setView('former')}>
            Former students
          </Button>
        </div>
      )}
      {view === 'current' ? <BonafideRegister schoolId={schoolId} /> : <FormerRegister schoolId={schoolId} />}
    </>
  );
}

function DateRange({ from, to, setFrom, setTo }: { from: string; to: string; setFrom: (v: string) => void; setTo: (v: string) => void }) {
  return (
    <div className="flex items-center gap-2">
      <Input type="date" aria-label="From date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
      <span className="text-xs text-slate-400">to</span>
      <Input type="date" aria-label="To date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
    </div>
  );
}

function BonafideRegister({ schoolId }: { schoolId: number }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const { data, loading, error, reload } = useAsync(async () => {
    const filters: Filters = { school: schoolId };
    if (from) filters.date_taken__gte = from;
    if (to) filters.date_taken__lte = to;
    return ((await studentsApi.bonafideRegister(filters)).data ?? []).slice().sort((a, b) => b.date_taken.localeCompare(a.date_taken));
  }, [schoolId, from, to]);
  const table = useClientTable<BonafideEntry>(data, (r) => `${r.student} ${r.reason}`);
  return (
    <TableCard
      toolbar={
        <>
          <SearchInput value={table.search} onChange={table.setSearch} placeholder="Search student ID or reason" className="w-full sm:w-64" />
          <DateRange from={from} to={to} setFrom={setFrom} setTo={setTo} />
        </>
      }
      footer={<Pagination meta={table.meta} onPageChange={table.setPage} onPageSizeChange={table.setPageSize} />}
    >
      <DataTable
        columns={[
          { key: 'date_taken', header: 'Issued on', render: (r) => formatDate(r.date_taken), sortValue: (r) => r.date_taken },
          {
            key: 'student',
            header: 'Student',
            render: (r) => (
              <Link to={`/students/${r.student}`} className="text-primary-600 hover:underline">
                Student #{r.student}
              </Link>
            ),
          },
          { key: 'reason', header: 'Reason' },
        ]}
        rows={table.pageRows}
        rowKey={(r) => r.id}
        loading={loading}
        error={error}
        onRetry={reload}
        emptyTitle="No bonafide certificates issued"
        emptyDescription="Issue one from a student's page (Certificates tab)."
      />
    </TableCard>
  );
}

function FormerRegister({ schoolId }: { schoolId: number }) {
  const { can } = usePermissions();
  const years = useAcademicYears(schoolId);
  const masters = useSchoolMasterOptions(schoolId);
  const [open, setOpen] = useState(false);
  const { data, loading, error, reload } = useAsync(
    async () =>
      can('student_prof/former_bonafide_filter/')
        ? ((await studentsApi.formerBonafideRegister({ school: schoolId })).data ?? []).slice().sort((a, b) => b.created_at.localeCompare(a.created_at))
        : [],
    [schoolId],
  );
  const table = useClientTable<FormerBonafide>(data, (r) => `${r.first_name} ${r.middle_name ?? ''} ${r.last_name} ${r.register_number ?? ''} ${r.academic_year}`);

  return (
    <>
      <TableCard
        toolbar={
          <>
            <SearchInput value={table.search} onChange={table.setSearch} placeholder="Search name, register no. or year" className="w-full sm:w-72" />
            {can('student_prof/create-bonafide/') && (
              <Button className="sm:ml-auto" leftIcon={<FilePlus2 className="h-4 w-4" />} onClick={() => setOpen(true)}>
                New certificate
              </Button>
            )}
          </>
        }
        footer={<Pagination meta={table.meta} onPageChange={table.setPage} onPageSizeChange={table.setPageSize} />}
      >
        <DataTable
          columns={[
            { key: 'name', header: 'Name', render: (r) => [r.first_name, r.middle_name, r.last_name].filter(Boolean).join(' ') },
            { key: 'register_number', header: 'Register no.' },
            { key: 'class', header: 'Last class', render: (r) => `${r.last_standard}${r.division ? ` - ${r.division}` : ''} (${r.academic_year})` },
            { key: 'reason', header: 'Reason', hideOnMobile: true },
            { key: 'created_at', header: 'Issued', render: (r) => formatDateTime(r.created_at), hideOnMobile: true },
          ]}
          rows={table.pageRows}
          rowKey={(r) => r.id}
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle="No former-student certificates"
        />
      </TableCard>
      <EntityFormModal
        open={open}
        title="Former student bonafide"
        description="For students no longer in the system. The PDF downloads when saved and the entry is added to the register."
        submitLabel="Create PDF"
        initialValues={{ first_name: '', middle_name: '', last_name: '', register_number: '', date_of_birth: '', last_standard: '', division: '', academic_year: '', cast: '', reason: '' }}
        fields={[
          { name: 'first_name', label: 'First name', required: true },
          { name: 'middle_name', label: 'Middle name' },
          { name: 'last_name', label: 'Last name', required: true },
          { name: 'register_number', label: 'Register no.', required: true },
          { name: 'date_of_birth', label: 'Date of birth', type: 'date', required: true },
          { name: 'academic_year', label: 'Last academic year', type: 'combobox', required: true, options: years.options, hint: 'Year the student last studied here.' },
          { name: 'last_standard', label: 'Last standard', required: true, maxLength: 20 },
          { name: 'division', label: 'Division', required: true, maxLength: 20 },
          { name: 'cast', label: 'Caste', type: 'combobox', options: masters.caste() },
          { name: 'reason', label: 'Reason', type: 'textarea', required: true, wide: true },
        ]}
        onClose={() => setOpen(false)}
        onSubmit={async (v) => {
          await studentsApi.formerBonafidePdf({ ...v, school: schoolId });
          setOpen(false);
          reload();
        }}
      />
      {!can('student_prof/former_bonafide_filter/') && (
        <p className="mt-3 flex items-center gap-2 text-xs text-slate-500">
          <FileText className="h-3.5 w-3.5" /> Your role cannot see the former-student register.
        </p>
      )}
    </>
  );
}
