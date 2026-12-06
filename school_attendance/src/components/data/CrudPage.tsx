import { useEffect, useState, type ReactNode } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { errorMessage } from '@/api/errors';
import { Button, IconButton, PageHeader, useToast } from '../ui';
import { EntityFormModal } from '../form/EntityFormModal';
import type { FieldsInput } from '../form/EntityForm';
import { useAsync } from '@/hooks/useAsync';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import type { Column } from './DataTable';
import { DataTable } from './DataTable';
import { Pagination } from './Pagination';
import { SearchInput } from './SearchInput';
import { TableCard } from './TableCard';
import { useClientTable } from './useClientTable';

export interface CrudPageProps<T> {
  title: string;
  description?: ReactNode;
  /** Singular name used in buttons and messages ("period"). */
  noun: string;
  load: () => Promise<T[]>;
  /** Reload when these change (e.g. the selected school). */
  deps?: unknown[];
  rowKey: (row: T) => number | string;
  columns: Column<T>[];
  searchText: (row: T) => string;
  /** Field definitions; may depend on the row being edited (null = new) and on the form values. */
  fields: (row: T | null) => FieldsInput;
  toValues: (row: T | null) => Record<string, string>;
  create?: (values: Record<string, string>) => Promise<unknown>;
  update?: (row: T, values: Record<string, string>) => Promise<unknown>;
  /** More row actions (set current, deactivate...). `reload` refreshes the list. */
  rowActions?: (row: T, reload: () => void) => ReactNode;
  /** Content above the table (notes, filters). */
  intro?: ReactNode;
  toolbar?: ReactNode;
  emptyDescription?: ReactNode;
  formSize?: 'md' | 'lg' | 'xl';
  formChildren?: ReactNode;
  /** Called when the form opens (null = new), e.g. to load nested editors. */
  onOpenForm?: (row: T | null) => void;
  /** Sort applied before display. */
  sort?: (a: T, b: T) => number;
}

/**
 * Standard list + create / edit dialog page for small backend lists: search and pagination
 * in the browser, server validation errors under the form fields, toasts on success.
 * Create / edit buttons appear only when the matching callback is given (permission-checked by the caller).
 */
export function CrudPage<T>({
  title,
  description,
  noun,
  load,
  deps = [],
  rowKey,
  columns,
  searchText,
  fields,
  toValues,
  create,
  update,
  rowActions,
  intro,
  toolbar,
  emptyDescription,
  formSize = 'lg',
  formChildren,
  onOpenForm,
  sort,
}: CrudPageProps<T>) {
  useDocumentTitle(title);
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(async () => {
    const rows = await load();
    return sort ? [...rows].sort(sort) : rows;
  }, deps);
  const table = useClientTable(data, searchText);
  const [editing, setEditing] = useState<T | 'new' | null>(null);
  const current = editing && editing !== 'new' ? editing : null;

  useEffect(() => {
    if (editing !== null) onOpenForm?.(editing === 'new' ? null : editing);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing]);

  const submit = async (values: Record<string, string>) => {
    if (editing === 'new' && create) {
      await create(values);
      toast.success(`${capitalize(noun)} created`);
    } else if (current && update) {
      await update(current, values);
      toast.success(`${capitalize(noun)} updated`);
    }
    setEditing(null);
    reload();
  };

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        actions={
          create && (
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setEditing('new')}>
              New {noun}
            </Button>
          )
        }
      />
      {intro}
      <TableCard
        toolbar={
          <>
            <SearchInput value={table.search} onChange={table.setSearch} placeholder={`Search ${title.toLowerCase()}`} className="w-full sm:w-64" />
            {toolbar}
          </>
        }
        footer={<Pagination meta={table.meta} onPageChange={table.setPage} onPageSizeChange={table.setPageSize} />}
      >
        <DataTable
          columns={columns}
          rows={table.pageRows}
          rowKey={rowKey}
          loading={loading}
          error={error}
          onRetry={reload}
          emptyTitle={table.search ? `No ${title.toLowerCase()} match your search` : `No ${title.toLowerCase()} yet`}
          emptyDescription={!table.search ? emptyDescription : undefined}
          actions={
            update || rowActions
              ? (row) => (
                  <>
                    {rowActions?.(row, reload)}
                    {update && <IconButton label="Edit" tone="primary" icon={<Pencil className="h-4 w-4" />} onClick={() => setEditing(row)} />}
                  </>
                )
              : undefined
          }
        />
      </TableCard>

      <EntityFormModal
        open={editing !== null}
        title={editing === 'new' ? `New ${noun}` : `Edit ${noun}`}
        fields={fields(current)}
        initialValues={toValues(current)}
        onSubmit={submit}
        onClose={() => setEditing(null)}
        size={formSize}
      >
        {formChildren}
      </EntityFormModal>
    </>
  );
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Runs an action with toasts; returns true on success (for row actions like "set current"). */
export async function runAction(
  toast: { success: (t: string, m?: string) => void; error: (t: string, m?: string) => void },
  action: () => Promise<unknown>,
  success: string,
  failure: string,
): Promise<boolean> {
  try {
    await action();
    toast.success(success);
    return true;
  } catch (err) {
    toast.error(failure, errorMessage(err));
    return false;
  }
}
