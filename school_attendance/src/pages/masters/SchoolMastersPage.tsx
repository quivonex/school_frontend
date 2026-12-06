import { useState } from 'react';
import { Ban } from 'lucide-react';
import { mastersApi, type SchoolMaster, type SchoolMasterKind } from '@/api/masters';
import { ConfirmDialog, IconButton, useToast } from '@/components/ui';
import { CrudPage, runAction } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { formatDate } from '@/utils/format';

const TITLES: Record<SchoolMasterKind, { title: string; noun: string; hint: string }> = {
  cast: { title: 'Castes', noun: 'caste', hint: 'Caste options for student admission and profiles.' },
  religion: { title: 'Religions', noun: 'religion', hint: 'Religion options for student admission and profiles.' },
  category: { title: 'Categories', noun: 'category', hint: 'Category options (e.g. OPEN, OBC, SC, ST) for students.' },
};

/**
 * Caste / religion / category of the selected school (superuser app). The list endpoint returns
 * active entries only; "Deactivate" sets is_active = false through the update endpoint (no delete API).
 */
export function SchoolMastersPage({ kind }: { kind: SchoolMasterKind }) {
  const { can } = usePermissions();
  const toast = useToast();
  const text = TITLES[kind];
  const [target, setTarget] = useState<{ row: SchoolMaster; reload: () => void } | null>(null);

  return (
    <RequireSchool>
      {(schoolId) => (
        <>
          <CrudPage<SchoolMaster>
            key={kind}
            title={text.title}
            description={text.hint}
            noun={text.noun}
            deps={[schoolId, kind]}
            load={() => mastersApi.schoolMasters(kind, schoolId)}
            rowKey={(m) => m.id}
            sort={(a, b) => a.name.localeCompare(b.name)}
            searchText={(m) => m.name}
            columns={[
              { key: 'name', header: 'Name', sortValue: (m) => m.name, render: (m) => <span className="font-medium text-slate-900">{m.name}</span> },
              { key: 'created_at', header: 'Added', render: (m) => formatDate(m.created_at), hideOnMobile: true },
            ]}
            fields={() => [{ name: 'name', label: 'Name', required: true, maxLength: 100, wide: true }]}
            toValues={(m) => ({ name: m?.name ?? '' })}
            formSize="md"
            create={can(`superuser/${kind}/create/`) ? (v) => mastersApi.createSchoolMaster(kind, { school: schoolId, name: v.name.trim() }) : undefined}
            update={can(`superuser/${kind}/update/`) ? (m, v) => mastersApi.updateSchoolMaster(kind, { id: m.id, name: v.name.trim() }) : undefined}
            rowActions={(row, reload) =>
              can(`superuser/${kind}/update/`) && (
                <IconButton label="Deactivate" tone="danger" icon={<Ban className="h-4 w-4" />} onClick={() => setTarget({ row, reload })} />
              )
            }
          />
          <ConfirmDialog
            open={target !== null}
            title={`Deactivate ${target?.row.name ?? ''}?`}
            message={`It will no longer be offered as a ${text.noun}. Students who already have it keep it. The backend has no screen to list inactive entries, so re-activating needs the database admin.`}
            confirmLabel="Deactivate"
            onCancel={() => setTarget(null)}
            onConfirm={async () => {
              if (!target) return;
              if (await runAction(toast, () => mastersApi.updateSchoolMaster(kind, { id: target.row.id, is_active: false }), 'Deactivated', 'Could not deactivate')) {
                target.reload();
              }
              setTarget(null);
            }}
          />
        </>
      )}
    </RequireSchool>
  );
}
