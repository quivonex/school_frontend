import { useMemo, useState } from 'react';
import { LogOut, UserCheck, Users } from 'lucide-react';
import { nowHHMM, officeApi, type Visitor } from '@/api/office';
import { Badge, Button, Input, useToast } from '@/components/ui';
import { CrudPage } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDate } from '@/utils/format';
import { errorMessage } from '@/api/errors';
import { SummaryCards } from '../attendance/AttendanceBits';
import { todayIso } from '../attendance/attendanceCodes';
import { OfficeTabs } from './OfficeBits';

export function VisitorsPage() {
  useDocumentTitle('Visitors');
  return <RequireSchool>{(schoolId) => <Visitors schoolId={schoolId} />}</RequireSchool>;
}

const PHONE = (v: string) => (!v.trim() || /^\+?\d{10,15}$/.test(v.trim()) ? null : 'Enter 10 to 15 digits.');
const hm = (t: string | null) => (t ? t.slice(0, 5) : '');

/**
 * Visitor register. The visit date is set by the server (today); check-out stores time_out.
 * The list is complete; date filters run in the browser.
 */
function Visitors({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const { can } = usePermissions();
  const today = todayIso();
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [busyId, setBusyId] = useState<number | null>(null);
  const all = useAsync(() => officeApi.visitors(schoolId), [schoolId]);
  const todays = (all.data ?? []).filter((v) => v.visit_date === today);
  const inside = todays.filter((v) => !v.time_out).length;
  const filter = useMemo(() => (v: Visitor) => (!from || v.visit_date >= from) && (!to || v.visit_date <= to), [from, to]);

  const checkOut = async (v: Visitor, reload: () => void) => {
    setBusyId(v.id);
    try {
      const now = nowHHMM();
      if (now < hm(v.time_in)) throw new Error('The check-out time is before the check-in time.');
      await officeApi.updateVisitor({ id: v.id, school: schoolId, time_out: now });
      toast.success('Visitor checked out', `${v.full_name} at ${now}`);
      reload();
      all.reload();
    } catch (err) {
      toast.error('Could not check out', errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <CrudPage<Visitor>
      title="Visitors"
      description="Register visitors at the gate and check them out when they leave."
      noun="visitor"
      deps={[schoolId, from, to]}
      load={async () => (await officeApi.visitors(schoolId)).filter(filter)}
      rowKey={(v) => v.id}
      sort={(a, b) => b.visit_date.localeCompare(a.visit_date) || b.time_in.localeCompare(a.time_in)}
      searchText={(v) => `${v.full_name} ${v.contact_number ?? ''} ${v.visiting_person} ${v.purpose_of_visit}`}
      intro={
        <>
          <OfficeTabs />
          <SummaryCards
            items={[
              { label: 'Visitors today', value: todays.length, icon: <Users className="h-5 w-5" /> },
              { label: 'Still inside', value: inside, tone: 'amber', icon: <UserCheck className="h-5 w-5" /> },
              { label: 'Checked out today', value: todays.length - inside, tone: 'emerald', icon: <LogOut className="h-5 w-5" /> },
            ]}
          />
        </>
      }
      toolbar={
        <div className="flex items-center gap-2">
          <Input type="date" aria-label="From" value={from} max={today} onChange={(e) => setFrom(e.target.value)} className="w-40" />
          <span className="text-xs text-slate-400">to</span>
          <Input type="date" aria-label="To" value={to} max={today} onChange={(e) => setTo(e.target.value)} className="w-40" />
        </div>
      }
      columns={[
        {
          key: 'full_name',
          header: 'Visitor',
          sortValue: (v) => v.full_name,
          render: (v) => (
            <div>
              <p className="font-medium text-slate-900">{v.full_name}</p>
              <p className="text-xs text-slate-500">{v.contact_number ?? ''}</p>
            </div>
          ),
        },
        { key: 'purpose_of_visit', header: 'Purpose' },
        { key: 'visiting_person', header: 'To meet' },
        { key: 'visit_date', header: 'Date', sortValue: (v) => v.visit_date, render: (v) => formatDate(v.visit_date) },
        { key: 'time', header: 'In / out', render: (v) => `${hm(v.time_in)} – ${hm(v.time_out) || '…'}` },
        { key: 'status', header: 'Status', render: (v) => (v.time_out ? <Badge tone="success">Left</Badge> : <Badge tone="warning">Inside</Badge>) },
      ]}
      fields={() => [
        { name: 'full_name', label: 'Full name', required: true, maxLength: 255 },
        { name: 'contact_number', label: 'Mobile', inputMode: 'tel', check: PHONE },
        { name: 'email', label: 'E-mail', type: 'email' },
        { name: 'purpose_of_visit', label: 'Purpose of visit', required: true, maxLength: 50 },
        { name: 'visiting_person', label: 'Person / department to meet', required: true, maxLength: 255 },
        { name: 'time_in', label: 'Check-in time', type: 'time', required: true },
        { name: 'time_out', label: 'Check-out time', type: 'time', check: (o, all) => (o && all.time_in && o < all.time_in ? 'Before the check-in time.' : null) },
        { name: 'id_proof_type', label: 'ID proof type', maxLength: 50, placeholder: 'Aadhaar, licence…' },
        { name: 'id_proof_number', label: 'ID proof number', maxLength: 100 },
        { name: 'address', label: 'Address', type: 'textarea', wide: true },
        { name: 'remarks', label: 'Remarks', type: 'textarea', wide: true },
      ]}
      toValues={(v) => ({
        full_name: v?.full_name ?? '',
        contact_number: v?.contact_number ?? '',
        email: v?.email ?? '',
        purpose_of_visit: v?.purpose_of_visit ?? '',
        visiting_person: v?.visiting_person ?? '',
        time_in: v ? hm(v.time_in) : nowHHMM(),
        time_out: hm(v?.time_out ?? null),
        id_proof_type: v?.id_proof_type ?? '',
        id_proof_number: v?.id_proof_number ?? '',
        address: v?.address ?? '',
        remarks: v?.remarks ?? '',
      })}
      create={
        can('school/visitor/create/')
          ? async (v) => {
              await officeApi.createVisitor({ school: schoolId, ...toVisitor(v) });
              all.reload();
            }
          : undefined
      }
      update={
        can('school/visitor/update/')
          ? async (row, v) => {
              await officeApi.updateVisitor({ id: row.id, school: schoolId, ...toVisitor(v) });
              all.reload();
            }
          : undefined
      }
      rowActions={(v, reload) =>
        can('school/visitor/update/') &&
        !v.time_out && (
          <Button size="sm" variant="outline" leftIcon={<LogOut className="h-4 w-4" />} loading={busyId === v.id} disabled={busyId !== null} onClick={() => checkOut(v, reload)}>
            Check out
          </Button>
        )
      }
    />
  );
}

function toVisitor(v: Record<string, string>) {
  const opt = (s: string) => s.trim() || null;
  return {
    full_name: v.full_name.trim(),
    contact_number: opt(v.contact_number),
    email: opt(v.email),
    purpose_of_visit: v.purpose_of_visit.trim(),
    visiting_person: v.visiting_person.trim(),
    time_in: v.time_in,
    time_out: v.time_out || null,
    id_proof_type: opt(v.id_proof_type),
    id_proof_number: opt(v.id_proof_number),
    address: opt(v.address),
    remarks: opt(v.remarks),
  };
}
