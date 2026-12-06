import { useMemo, useState } from 'react';
import { Pencil, UtensilsCrossed } from 'lucide-react';
import { MENU_DAYS, inventoryApi, type DayMenu, type MenuDay } from '@/api/inventory';
import { Alert, Badge, Card, CardBody, ErrorState, IconButton, PageHeader, PageLoader, useToast } from '@/components/ui';
import { EntityFormModal } from '@/components/form/EntityFormModal';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/utils/cn';

export function MessMenuPage() {
  useDocumentTitle('Mess menu');
  return <RequireSchool>{(schoolId) => <Menu schoolId={schoolId} />}</RequireSchool>;
}

/**
 * Weekly mess menu (item/Daymenu): one English and one Hindi text per weekday, Monday to Saturday.
 * This is the only mess data in the backend; meal registration, attendance, subscriptions and
 * charges have no endpoints. Food stock is tracked under Inventory.
 */
function Menu({ schoolId }: { schoolId: number }) {
  const toast = useToast();
  const { can } = usePermissions();
  const query = useAsync(() => inventoryApi.menus(schoolId), [schoolId]);
  const [editing, setEditing] = useState<MenuDay | null>(null);
  const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const byDay = useMemo(() => {
    const m = new Map<MenuDay, DayMenu>();
    // Prefer this school's row; a row without a school is shown only when there is none.
    for (const r of query.data ?? []) if (r.school === schoolId || (!m.has(r.day) && r.school === null)) m.set(r.day, r);
    return m;
  }, [query.data, schoolId]);
  const canEdit = can('item/Daymenu/create/') && can('item/Daymenu/update/');
  const current = editing ? byDay.get(editing) ?? null : null;

  if (query.loading) return <PageLoader />;
  if (query.error) return <ErrorState message={query.error} onRetry={query.reload} />;

  return (
    <>
      <PageHeader title="Mess menu" description="The weekly menu shown to students and staff." />
      <Alert tone="info" className="mb-5">
        Meal registration, meal attendance, subscriptions and mess charges are not available in the backend yet. Food stock and usage are under Inventory.
      </Alert>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {MENU_DAYS.map((day) => {
          const m = byDay.get(day);
          const isToday = day === todayName;
          return (
            <Card key={day} className={cn('p-0', isToday && 'ring-2 ring-primary-500')}>
              <CardBody className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-2 font-semibold text-slate-900">
                    <UtensilsCrossed className="h-4 w-4 text-primary-600" /> {day}
                  </p>
                  <div className="flex items-center gap-1">
                    {isToday && <Badge tone="primary">Today</Badge>}
                    {!m && <Badge>Not set</Badge>}
                    {canEdit && <IconButton label={`Edit ${day}`} icon={<Pencil className="h-4 w-4" />} onClick={() => setEditing(day)} />}
                  </div>
                </div>
                {m ? (
                  <>
                    <p className="whitespace-pre-line text-sm text-slate-700">{m.english_menu || '-'}</p>
                    {m.hindi_menu && <p className="whitespace-pre-line text-sm text-slate-500">{m.hindi_menu}</p>}
                  </>
                ) : (
                  <p className="text-sm text-slate-400">No menu for this day.</p>
                )}
              </CardBody>
            </Card>
          );
        })}
      </div>
      <EntityFormModal
        open={editing !== null}
        title={`Menu · ${editing ?? ''}`}
        size="md"
        initialValues={{ english_menu: current?.english_menu ?? '', hindi_menu: current?.hindi_menu ?? '' }}
        fields={[
          { name: 'english_menu', label: 'Menu (English)', type: 'textarea', required: true, wide: true, hint: 'One dish per line, e.g. "Breakfast: Poha".' },
          { name: 'hindi_menu', label: 'Menu (Hindi)', type: 'textarea', wide: true },
        ]}
        onClose={() => setEditing(null)}
        onSubmit={async (v) => {
          if (!editing) return;
          const fields = { english_menu: v.english_menu.trim(), hindi_menu: v.hindi_menu.trim() || null };
          if (current) await inventoryApi.updateMenu({ id: current.id, school: schoolId, ...fields });
          else await inventoryApi.createMenu({ school: schoolId, day: editing, ...fields });
          toast.success('Menu saved');
          setEditing(null);
          query.reload();
        }}
      />
    </>
  );
}
