import { useMemo, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Download, PackageCheck, PackageX, Pencil, Trash } from 'lucide-react';
import { inventoryApi, stockPeriod, usageStamp, type Item } from '@/api/inventory';
import { errorMessage } from '@/api/errors';
import { Badge, Button, Card, CardBody, FormField, IconButton, Input, PageHeader, useToast } from '@/components/ui';
import { DataTable, Pagination, SearchInput, TableCard, useClientTable, type Column } from '@/components/data';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { wholeNumber } from '@/utils/validators';
import { SummaryCards } from '../attendance/AttendanceBits';
import { thisMonth } from '../attendance/attendanceCodes';
import { InventoryTabs } from './InventoryBits';
import { quantityError } from './stockRules';

export function StockPage() {
  useDocumentTitle('Inventory');
  return <RequireSchool>{(schoolId) => <Stock schoolId={schoolId} />}</RequireSchool>;
}

type Action = 'in' | 'use' | 'waste' | 'set';
interface Row {
  item: Item;
  quantity: number | null;
}

const ACTION_TITLE: Record<Action, string> = { in: 'Stock in', use: 'Record use', waste: 'Record damage / waste', set: 'Adjust stock' };

/**
 * Monthly stock per item. The backend keeps one balance per item and month: stock-in adds to it,
 * use and waste subtract (refused when there is not enough), and an adjustment sets it.
 * Quantities are in kg for "g"/"kg" entries (grams are divided by 1000 by the server).
 */
function Stock({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const { can } = usePermissions();
  const [month, setMonth] = useState(thisMonth());
  const period = stockPeriod(month);
  const items = useAsync(() => inventoryApi.items(schoolId), [schoolId]);
  // Stock rows have no school of their own, so filter on the item's school.
  const stock = useAsync(() => inventoryApi.monthlyStock({ month: period.month, year: period.year, item__school: schoolId }), [schoolId, month]);
  const [action, setAction] = useState<{ kind: Action; row: Row } | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);

  const rows: Row[] = useMemo(() => {
    const byItem = new Map((stock.data ?? []).map((s) => [s.item, s.quantity]));
    return (items.data ?? []).map((item) => ({ item, quantity: byItem.has(item.id) ? (byItem.get(item.id) as number) : null })).sort((a, b) => a.item.name.localeCompare(b.item.name));
  }, [items.data, stock.data]);
  const table = useClientTable(rows, (r) => r.item.name, 25);
  const withStock = rows.filter((r) => (r.quantity ?? 0) > 0).length;

  const columns: Column<Row>[] = [
    { key: 'name', header: 'Item', render: (r) => <span className="font-medium text-slate-900">{r.item.name}</span>, sortValue: (r) => r.item.name },
    { key: 'qty', header: `Balance (${period.month} ${period.year})`, align: 'right', sortValue: (r) => r.quantity ?? -1, render: (r) => (r.quantity === null ? <span className="text-slate-400">No stock row</span> : <span className="font-semibold">{round(r.quantity)}</span>) },
    { key: 'state', header: 'Status', render: (r) => (r.quantity === null || r.quantity <= 0 ? <Badge tone="danger">Out of stock</Badge> : <Badge tone="success">In stock</Badge>) },
  ];

  const canEdit = can('item/stock_create/');
  return (
    <>
      <PageHeader
        title="Inventory"
        description="Monthly stock of each item: stock in, use, damage / waste and adjustments."
        actions={
          can('item/monthly_stock_pdf/') && (
            <Button
              variant="outline"
              leftIcon={<Download className="h-4 w-4" />}
              loading={pdfBusy}
              onClick={async () => {
                setPdfBusy(true);
                try {
                  await inventoryApi.stockPdf(month);
                } catch (err) {
                  toast.error('Could not download the PDF', errorMessage(err));
                } finally {
                  setPdfBusy(false);
                }
              }}
            >
              Monthly PDF
            </Button>
          )
        }
      />
      <InventoryTabs />
      <Card className="mb-5">
        <CardBody className="grid gap-4 sm:grid-cols-3">
          <FormField label="Month">
            <Input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
          </FormField>
        </CardBody>
      </Card>
      <SummaryCards
        items={[
          { label: 'Items', value: rows.length, icon: <PackageCheck className="h-5 w-5" /> },
          { label: 'In stock', value: withStock, tone: 'emerald', icon: <PackageCheck className="h-5 w-5" /> },
          { label: 'Out of stock', value: rows.length - withStock, tone: 'rose', icon: <PackageX className="h-5 w-5" />, hint: 'No minimum levels in the backend' },
        ]}
      />
      <TableCard toolbar={<SearchInput value={table.search} onChange={table.setSearch} placeholder="Search item" className="w-full sm:w-60" />} footer={<Pagination meta={table.meta} onPageChange={table.setPage} onPageSizeChange={table.setPageSize} />}>
        <DataTable
          columns={columns}
          rows={table.pageRows}
          rowKey={(r) => r.item.id}
          loading={items.loading || stock.loading}
          error={items.error ?? stock.error}
          onRetry={() => {
            items.reload();
            stock.reload();
          }}
          emptyTitle="No items yet"
          emptyDescription="Add items in the Items tab."
          actions={
            canEdit
              ? (r) => (
                  <div className="flex gap-1">
                    <IconButton label="Stock in" icon={<ArrowDownToLine className="h-4 w-4" />} tone="primary" onClick={() => setAction({ kind: 'in', row: r })} />
                    {can('item/item_use/') && r.quantity !== null && r.quantity > 0 && <IconButton label="Record use" icon={<ArrowUpFromLine className="h-4 w-4" />} onClick={() => setAction({ kind: 'use', row: r })} />}
                    {can('item/waste_create/') && r.quantity !== null && r.quantity > 0 && <IconButton label="Record damage / waste" icon={<Trash className="h-4 w-4" />} onClick={() => setAction({ kind: 'waste', row: r })} />}
                    {can('item/item_update/') && <IconButton label="Adjust stock" icon={<Pencil className="h-4 w-4" />} onClick={() => setAction({ kind: 'set', row: r })} />}
                  </div>
                )
              : undefined
          }
        />
      </TableCard>
      <EntityFormModal
        open={action !== null}
        title={action ? `${ACTION_TITLE[action.kind]} · ${action.row.item.name}` : ''}
        description={action ? `${period.month} ${period.year} · balance ${action.row.quantity === null ? 'none' : round(action.row.quantity)}` : undefined}
        size="md"
        initialValues={{ quantity: '', unit: 'kg' }}
        fields={(v) => {
          const kind = action?.kind;
          const needsUnit = kind === 'use' || kind === 'waste';
          return [
            {
              name: 'quantity',
              label: kind === 'set' ? 'New balance' : 'Quantity',
              required: true,
              inputMode: kind === 'in' ? 'numeric' : 'decimal',
              validators: kind === 'in' ? [wholeNumber] : [],
              hint: kind === 'in' ? 'Whole numbers only (backend rule).' : undefined,
              check: (q) => quantityError(q, kind ?? 'in', v.unit, action?.row.quantity ?? null),
            },
            { name: 'unit', label: 'Unit', type: 'select', options: [{ value: 'kg', label: 'kg' }, { value: 'g', label: 'g' }], hidden: !needsUnit },
          ];
        }}
        onClose={() => setAction(null)}
        onSubmit={async (v) => {
          if (!action) return;
          const q = Number(v.quantity);
          const id = action.row.item.id;
          let res;
          if (action.kind === 'in') res = await inventoryApi.addStock(id, period.month, period.year, q);
          else if (action.kind === 'set') res = await inventoryApi.setStock(id, action.row.item.name, period.month, period.year, q);
          else if (action.kind === 'use') res = await inventoryApi.use({ id, quantity: q, unit: v.unit as 'kg' | 'g', month: period.month, year: period.year, ...usageStamp() });
          else res = await inventoryApi.waste({ id, quantity: q, unit: v.unit as 'kg' | 'g', month: period.month, year: period.year });
          toast.success(ACTION_TITLE[action.kind], res.message);
          setAction(null);
          stock.reload();
        }}
      />
    </>
  );
}

const round = (n: number) => Math.round(n * 1000) / 1000;
