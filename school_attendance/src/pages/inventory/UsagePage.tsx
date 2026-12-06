import { useMemo, useState } from 'react';
import { inventoryApi } from '@/api/inventory';
import { Card, CardBody, CardHeader, FormField, Input, PageHeader } from '@/components/ui';
import { DataTable } from '@/components/data';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { thisMonth } from '../attendance/attendanceCodes';
import { InventoryTabs } from './InventoryBits';

export function InventoryUsagePage() {
  useDocumentTitle('Inventory usage');
  return <RequireSchool>{(schoolId) => <Usage schoolId={schoolId} />}</RequireSchool>;
}

/**
 * Usage records (item_use). Usage rows are saved without a school, so the lists are limited
 * here to this school's items.
 */
function Usage({ schoolId }: { schoolId: number }) {
  const [month, setMonth] = useState(thisMonth());
  const items = useAsync(() => inventoryApi.items(schoolId), [schoolId]);
  const today = useAsync(() => inventoryApi.todayUsage(), []);
  const monthly = useAsync(() => inventoryApi.monthUsage(month), [month]);
  const mine = useMemo(() => new Set((items.data ?? []).map((i) => i.id)), [items.data]);
  const todayRows = (today.data ?? []).filter((r) => mine.has(r.item_id));
  const monthRows = (monthly.data ?? []).filter((r) => mine.has(r.item_id)).sort((a, b) => b.total_used_kg - a.total_used_kg);

  return (
    <>
      <PageHeader title="Inventory usage" description="What was used today and in a month (kg for weighed items)." />
      <InventoryTabs />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Used today" />
          <DataTable
            columns={[
              { key: 'item_name', header: 'Item' },
              { key: 'quantity_used', header: 'Quantity', align: 'right', render: (r) => Math.round(r.quantity_used * 1000) / 1000 },
              { key: 'time', header: 'Time' },
            ]}
            rows={todayRows}
            rowKey={(r) => `${r.item_id}-${r.time}-${r.quantity_used}`}
            loading={today.loading || items.loading}
            error={today.error ?? items.error}
            onRetry={today.reload}
            emptyTitle="Nothing used today"
          />
        </Card>
        <Card>
          <CardHeader title="Monthly total" />
          <CardBody>
            <FormField label="Month">
              <Input type="month" value={month} max={thisMonth()} onChange={(e) => e.target.value && setMonth(e.target.value)} className="sm:w-48" />
            </FormField>
          </CardBody>
          <DataTable
            columns={[
              { key: 'item_name', header: 'Item' },
              { key: 'total_used_kg', header: 'Used', align: 'right' },
            ]}
            rows={monthRows}
            rowKey={(r) => r.item_id}
            loading={monthly.loading || items.loading}
            error={monthly.error}
            onRetry={monthly.reload}
            emptyTitle="No usage this month"
          />
        </Card>
      </div>
    </>
  );
}
