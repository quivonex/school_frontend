import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { mastersApi, type District, type State, type Taluka } from '@/api/masters';
import { Badge, Combobox, ConfirmDialog, IconButton, useToast } from '@/components/ui';
import { CrudPage, runAction } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { useGeography } from '@/hooks/useGeography';
import { bool, str } from '@/utils/format';
import { pattern } from '@/utils/validators';

const statusColumn = <T extends { is_active: boolean }>() => ({
  key: 'is_active',
  header: 'Status',
  render: (row: T) => <Badge tone={row.is_active ? 'success' : 'neutral'}>{row.is_active ? 'Active' : 'Inactive'}</Badge>,
});

/** Delete confirmation shared by the three geography pages (soft delete on the backend). */
function useDelete() {
  const toast = useToast();
  const [target, setTarget] = useState<{ label: string; run: () => Promise<unknown>; reload: () => void } | null>(null);
  const dialog = (
    <ConfirmDialog
      open={target !== null}
      title={`Delete ${target?.label ?? ''}?`}
      message="It will no longer appear in lists and pickers. Records that already use it are kept."
      confirmLabel="Delete"
      onCancel={() => setTarget(null)}
      onConfirm={async () => {
        if (!target) return;
        if (await runAction(toast, target.run, 'Deleted', 'Could not delete')) target.reload();
        setTarget(null);
      }}
    />
  );
  return { ask: setTarget, dialog };
}

export function StatesPage() {
  const { can } = usePermissions();
  const del = useDelete();
  return (
    <>
      <CrudPage<State>
        title="States"
        description="State master used in addresses and school locations."
        noun="state"
        load={mastersApi.states}
        rowKey={(s) => s.id}
        searchText={(s) => `${s.state_name} ${s.state_code}`}
        columns={[
          { key: 'state_name', header: 'State', sortValue: (s) => s.state_name, render: (s) => <span className="font-medium text-slate-900">{s.state_name}</span> },
          { key: 'state_code', header: 'Code', sortValue: (s) => s.state_code },
          statusColumn<State>(),
        ]}
        fields={() => [
          { name: 'state_name', label: 'State name', required: true, maxLength: 100 },
          { name: 'state_code', label: 'Code', required: true, maxLength: 5, upper: true, hint: 'e.g. MH', validators: [pattern(/^[A-Z0-9]+$/, 'Use letters and numbers only.')] },
          { name: 'is_active', label: 'Active', type: 'checkbox' },
        ]}
        toValues={(s) => ({ state_name: s?.state_name ?? '', state_code: s?.state_code ?? '', is_active: s ? str(s.is_active) : 'true' })}
        create={can('state/state_create/') ? (v) => mastersApi.createState({ state_name: v.state_name.trim(), state_code: v.state_code.trim(), is_active: bool(v.is_active) }) : undefined}
        update={can('state/state_update/') ? (s, v) => mastersApi.updateState({ id: s.id, state_name: v.state_name.trim(), state_code: v.state_code.trim(), is_active: bool(v.is_active) }) : undefined}
        rowActions={(s, reload) =>
          can('state/state_delete/') && (
            <IconButton label="Delete" tone="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => del.ask({ label: s.state_name, run: () => mastersApi.deleteState(s.id), reload })} />
          )
        }
      />
      {del.dialog}
    </>
  );
}

export function DistrictsPage() {
  const { can } = usePermissions();
  const del = useDelete();
  const geo = useGeography(false);
  const [stateFilter, setStateFilter] = useState('');
  return (
    <>
      <CrudPage<District>
        title="Districts"
        description="Districts of each state."
        noun="district"
        deps={[stateFilter]}
        load={async () => (await mastersApi.districts()).filter((d) => !stateFilter || String(d.state) === stateFilter)}
        rowKey={(d) => d.id}
        searchText={(d) => `${d.district_name} ${geo.stateName(d.state)}`}
        toolbar={<Combobox className="w-full sm:w-56" value={stateFilter} onChange={setStateFilter} options={geo.stateOptions} placeholder="All states" />}
        columns={[
          { key: 'district_name', header: 'District', sortValue: (d) => d.district_name, render: (d) => <span className="font-medium text-slate-900">{d.district_name}</span> },
          { key: 'state', header: 'State', render: (d) => geo.stateName(d.state) || `#${d.state}` },
          statusColumn<District>(),
        ]}
        fields={() => [
          { name: 'state', label: 'State', type: 'combobox', required: true, options: geo.stateOptions, loading: geo.loading },
          { name: 'district_name', label: 'District name', required: true, maxLength: 100 },
          { name: 'is_active', label: 'Active', type: 'checkbox' },
        ]}
        toValues={(d) => ({ state: d ? str(d.state) : stateFilter, district_name: d?.district_name ?? '', is_active: d ? str(d.is_active) : 'true' })}
        create={can('state/distict_create/') ? (v) => mastersApi.createDistrict({ state: Number(v.state), district_name: v.district_name.trim(), is_active: bool(v.is_active) }) : undefined}
        update={can('state/distict_update/') ? (d, v) => mastersApi.updateDistrict({ id: d.id, state: Number(v.state), district_name: v.district_name.trim(), is_active: bool(v.is_active) }) : undefined}
        rowActions={(d, reload) =>
          can('state/distict_delete/') && (
            <IconButton label="Delete" tone="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => del.ask({ label: d.district_name, run: () => mastersApi.deleteDistrict(d.id), reload })} />
          )
        }
      />
      {del.dialog}
    </>
  );
}

export function TalukasPage() {
  const { can } = usePermissions();
  const del = useDelete();
  const geo = useGeography(false);
  const [stateFilter, setStateFilter] = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  return (
    <>
      <CrudPage<Taluka>
        title="Talukas"
        description="Talukas of each district."
        noun="taluka"
        deps={[stateFilter, districtFilter]}
        load={async () =>
          (await mastersApi.talukas()).filter(
            (t) => (!stateFilter || String(t.state) === stateFilter) && (!districtFilter || String(t.district) === districtFilter),
          )
        }
        rowKey={(t) => t.id}
        searchText={(t) => `${t.taluka_name} ${geo.districtName(t.district)} ${geo.stateName(t.state)}`}
        toolbar={
          <>
            <Combobox
              className="w-full sm:w-48"
              value={stateFilter}
              onChange={(v) => {
                setStateFilter(v);
                setDistrictFilter('');
              }}
              options={geo.stateOptions}
              placeholder="All states"
            />
            <Combobox
              className="w-full sm:w-48"
              value={districtFilter}
              onChange={setDistrictFilter}
              options={stateFilter ? geo.districtOptions(stateFilter) : []}
              placeholder={stateFilter ? 'All districts' : 'Pick a state first'}
              disabled={!stateFilter}
            />
          </>
        }
        columns={[
          { key: 'taluka_name', header: 'Taluka', sortValue: (t) => t.taluka_name, render: (t) => <span className="font-medium text-slate-900">{t.taluka_name}</span> },
          { key: 'district', header: 'District', render: (t) => geo.districtName(t.district) || `#${t.district}` },
          { key: 'state', header: 'State', render: (t) => geo.stateName(t.state) || `#${t.state}`, hideOnMobile: true },
          statusColumn<Taluka>(),
        ]}
        toValues={(t) => ({
          state: t ? str(t.state) : stateFilter,
          district: t ? str(t.district) : districtFilter,
          taluka_name: t?.taluka_name ?? '',
          is_active: t ? str(t.is_active) : 'true',
        })}
        create={
          can('state/taluka_create/')
            ? (v) => mastersApi.createTaluka({ state: Number(v.state), district: Number(v.district), taluka_name: v.taluka_name.trim(), is_active: bool(v.is_active) })
            : undefined
        }
        update={
          can('state/taluka_update/')
            ? (t, v) => mastersApi.updateTaluka({ id: t.id, state: Number(v.state), district: Number(v.district), taluka_name: v.taluka_name.trim(), is_active: bool(v.is_active) })
            : undefined
        }
        rowActions={(t, reload) =>
          can('state/taluka_delete/') && (
            <IconButton label="Delete" tone="danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => del.ask({ label: t.taluka_name, run: () => mastersApi.deleteTaluka(t.id), reload })} />
          )
        }
        fields={() => (values, setValue) => [
          { name: 'state', label: 'State', type: 'combobox', required: true, options: geo.stateOptions, loading: geo.loading, onValueChange: () => setValue('district', '') },
          {
            name: 'district',
            label: 'District',
            type: 'combobox',
            required: true,
            options: geo.districtOptions(values.state ?? ''),
            disabled: !values.state,
            placeholder: values.state ? 'Select district' : 'Select state first',
          },
          { name: 'taluka_name', label: 'Taluka name', required: true, maxLength: 100 },
          { name: 'is_active', label: 'Active', type: 'checkbox' },
        ]}
      />
      {del.dialog}
    </>
  );
}
