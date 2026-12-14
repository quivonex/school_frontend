import { useState } from 'react';
import { feesApi, type ClassFeeRow, type FeeStructure } from '@/api/fees';
import { errorMessage } from '@/api/errors';
import { Button, Combobox, FormField, Modal, useToast } from '@/components/ui';
import { formatCurrency } from '@/utils/format';

interface Props {
  schoolId: number;
  classroomId: number;
  yearId: number;
  classLabel: string;
  rows: ClassFeeRow[];
  structures: FeeStructure[];
  onClose: () => void;
  onAssigned: () => void;
}

export function BulkFeeDialog({ schoolId, classroomId, yearId, classLabel, rows, structures, onClose, onAssigned }: Props) {
  const toast = useToast();
  const [structureId, setStructureId] = useState(String(structures[0]?.id ?? ''));
  const [selected, setSelected] = useState<number[]>([]);
  const [remark, setRemark] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const structure = structures.find((s) => s.id === Number(structureId));
  // The bulk endpoint writes only active students currently mapped to this room.
  const roster = rows.filter((r) => r.student.is_active && r.student.classroom === classroomId);
  const eligible = roster.filter((r) => !r.fee_records.some((f) => f.fee_structure === Number(structureId)));
  const ids = eligible.map((r) => r.student.id);
  const selection = selected.filter((id) => ids.includes(id));
  const all = ids.length > 0 && selection.length === ids.length;
  const submit = async () => {
    if (busy || !structure || !selection.length) return;
    setBusy(true);
    setError('');
    try {
      // Explicit IDs preserve exactly the reviewed selection, including Select all.
      const result = await feesApi.bulkAssign({ school: schoolId, classroom_id: classroomId,
        Year: yearId, fee_structure: structure.id, student_ids: selection, remark: remark.trim() });
      toast.success('Bulk fee assignment completed', `${result.data.assigned_count} assigned, ${result.data.skipped_count} already assigned.`);
      onAssigned();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open title="Bulk fee assignment" description={classLabel} busy={busy} onClose={onClose} size="lg"
      footer={<><Button variant="outline" disabled={busy} onClick={onClose}>Cancel</Button><Button loading={busy} disabled={!structure || !selection.length} onClick={submit}>Assign fee to {selection.length} students</Button></>}>
      <div className="space-y-4">
        <FormField label="Fee structure">
          <Combobox value={structureId} onChange={(v) => { if (!busy) { setStructureId(v); setSelected([]); } }}
            options={structures.map((s) => ({ value: String(s.id), label: `${s.standard} · ${formatCurrency(s.Total_amount)}` }))} />
        </FormField>
        <div className="rounded-lg border border-slate-200">
          <label className="flex items-center gap-3 border-b border-slate-200 p-3 text-sm font-medium">
            <input type="checkbox" checked={all} disabled={busy || !ids.length} onChange={(e) => setSelected(e.target.checked ? ids : [])} />
            Select all eligible students ({ids.length})
          </label>
          <div className="max-h-64 overflow-y-auto">
            {roster.map((r) => {
              const id = r.student.id;
              const assigned = !ids.includes(id);
              return <label key={id} className="flex items-center gap-3 border-b border-slate-100 p-3 text-sm last:border-0">
                <input type="checkbox" checked={selection.includes(id)} disabled={busy || assigned} onChange={(e) => setSelected((prev) => e.target.checked ? [...prev, id] : prev.filter((x) => x !== id))} />
                <span className="flex-1">{[r.student.first_name, r.student.middle_name, r.student.last_name].filter(Boolean).join(' ')}</span>
                <span className="text-xs text-slate-500">{assigned ? 'Already assigned' : 'Not assigned'}</span>
              </label>;
            })}
            {!roster.length && <p className="p-3 text-sm text-slate-500">No active students currently mapped to this classroom.</p>}
          </div>
        </div>
        <FormField label="Remark (optional)">
          <textarea className="w-full rounded-lg border border-slate-300 p-2 text-sm" maxLength={200} disabled={busy} value={remark} onChange={(e) => setRemark(e.target.value)} rows={2} />
        </FormField>
        <p className="text-sm text-slate-600">{selection.length} selected · Total assigned fee: {formatCurrency(Number(structure?.Total_amount ?? 0) * selection.length)}. No payments will be recorded.</p>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      </div>
    </Modal>
  );
}
