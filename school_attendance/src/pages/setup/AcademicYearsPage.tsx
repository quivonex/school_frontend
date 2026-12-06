import { useState } from 'react';
import { Star, Trash2 } from 'lucide-react';
import { setupApi, type AcademicYear } from '@/api/setup';
import { Alert, Badge, ConfirmDialog, IconButton, useToast } from '@/components/ui';
import { CrudPage, runAction } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { academicYear } from '@/utils/validators';
import { formatDateTime } from '@/utils/format';

/** marksheet app: academic years of the selected school, the current year, soft delete. */
export function AcademicYearsPage() {
  return <RequireSchool>{(schoolId) => <AcademicYears schoolId={schoolId} />}</RequireSchool>;
}

function AcademicYears({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const { can } = usePermissions();
  const current = useAsync(async () => (await setupApi.currentYear(schoolId)).data, [schoolId]);
  const [pending, setPending] = useState<{ action: 'delete' | 'current'; row: AcademicYear; reload: () => void } | null>(null);

  return (
    <>
      <CrudPage<AcademicYear>
        title="Academic years"
        description="The current year is used by promotion, rollover, classrooms and reports."
        noun="academic year"
        deps={[schoolId]}
        load={() => setupApi.years(schoolId)}
        rowKey={(y) => y.id}
        sort={(a, b) => b.year_range.localeCompare(a.year_range)}
        searchText={(y) => y.year_range}
        intro={
          <Alert tone={current.data ? 'success' : 'warning'} className="mb-4">
            {current.loading
              ? 'Checking the current academic year...'
              : current.data
                ? `Current academic year: ${current.data.year_range}`
                : 'No current academic year is set. Mark one as current with the star button.'}
          </Alert>
        }
        columns={[
          {
            key: 'year_range',
            header: 'Year',
            sortValue: (y) => y.year_range,
            render: (y) => (
              <span className="flex items-center gap-2 font-medium text-slate-900">
                {y.year_range}
                {y.is_current && <Badge tone="primary">Current</Badge>}
              </span>
            ),
          },
          { key: 'created_at', header: 'Created', render: (y) => formatDateTime(y.created_at), hideOnMobile: true },
        ]}
        fields={() => [
          { name: 'year_range', label: 'Academic year', required: true, placeholder: '2025-2026', maxLength: 9, validators: [academicYear], wide: true },
        ]}
        toValues={(row) => ({ year_range: row?.year_range ?? '' })}
        create={can('marksheet/year_create/') ? (v) => setupApi.createYear({ school: schoolId, year_range: v.year_range.trim(), is_active: true }) : undefined}
        update={can('marksheet/year_update/') ? (row, v) => setupApi.updateYear({ id: row.id, year_range: v.year_range.trim() }) : undefined}
        rowActions={(row, reload) => (
          <>
            {can('marksheet/year_set_current/') && !row.is_current && (
              <IconButton label="Make current" tone="primary" icon={<Star className="h-4 w-4" />} onClick={() => setPending({ action: 'current', row, reload })} />
            )}
            {can('marksheet/year_delete/') && !row.is_current && (
              <IconButton label="Delete" tone="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => setPending({ action: 'delete', row, reload })} />
            )}
          </>
        )}
      />

      <ConfirmDialog
        open={pending?.action === 'current'}
        tone="primary"
        title="Change the current academic year?"
        message={`${pending?.row.year_range} becomes the current year for this school. Screens that use the current year will switch to it.`}
        confirmLabel="Make current"
        onCancel={() => setPending(null)}
        onConfirm={async () => {
          if (!pending) return;
          if (await runAction(toast, () => setupApi.setCurrentYear(pending.row.id), `${pending.row.year_range} is now current`, 'Could not change the current year')) {
            pending.reload();
            current.reload();
          }
          setPending(null);
        }}
      />
      <ConfirmDialog
        open={pending?.action === 'delete'}
        title="Delete this academic year?"
        message={`${pending?.row.year_range} will be hidden from lists (soft delete). Records that use it are kept.`}
        confirmLabel="Delete"
        onCancel={() => setPending(null)}
        onConfirm={async () => {
          if (!pending) return;
          if (await runAction(toast, () => setupApi.deleteYear(pending.row.id), 'Academic year deleted', 'Could not delete the year')) pending.reload();
          setPending(null);
        }}
      />
    </>
  );
}
