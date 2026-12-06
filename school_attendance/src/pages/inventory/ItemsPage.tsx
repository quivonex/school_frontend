import { inventoryApi, type Item } from '@/api/inventory';
import { CrudPage } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { InventoryTabs } from './InventoryBits';

/** Item names (the backend item has only a name; duplicates are refused, case-insensitive). */
export function InventoryItemsPage() {
  useDocumentTitle('Inventory items');
  const { can } = usePermissions();
  return (
    <RequireSchool>
      {(schoolId) => (
        <CrudPage<Item>
          title="Inventory items"
          description="Items whose stock is tracked month by month (food, stationery, cleaning…)."
          noun="item"
          deps={[schoolId]}
          load={() => inventoryApi.items(schoolId)}
          rowKey={(i) => i.id}
          sort={(a, b) => a.name.localeCompare(b.name)}
          searchText={(i) => i.name}
          intro={<InventoryTabs />}
          columns={[{ key: 'name', header: 'Item', sortValue: (i) => i.name, render: (i) => <span className="font-medium text-slate-900">{i.name}</span> }]}
          fields={() => [{ name: 'name', label: 'Item name', required: true, maxLength: 100, wide: true }]}
          toValues={(i) => ({ name: i?.name ?? '' })}
          create={can('item/items_create/') ? (v) => inventoryApi.createItem(schoolId, v.name.trim()) : undefined}
          update={can('item/item_update/') ? (row, v) => inventoryApi.renameItem(row.id, v.name.trim()) : undefined}
        />
      )}
    </RequireSchool>
  );
}
