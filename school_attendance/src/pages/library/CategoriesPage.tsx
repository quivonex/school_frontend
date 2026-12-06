import { Trash2 } from 'lucide-react';
import { libraryApi, type BookCategory } from '@/api/library';
import { ConfirmIconButton, CrudPage } from '@/components/data';
import { usePermissions } from '@/auth/useAuth';
import { RequireSchool } from '@/school/RequireSchool';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { LibraryTabs } from './LibraryBits';

export function LibraryCategoriesPage() {
  useDocumentTitle('Book categories');
  const { can } = usePermissions();
  return (
    <RequireSchool>
      {(schoolId) => (
        <CrudPage<BookCategory>
          title="Book categories"
          description="Every book belongs to one category."
          noun="category"
          deps={[schoolId]}
          load={() => libraryApi.categories(schoolId)}
          rowKey={(c) => c.id}
          sort={(a, b) => a.name.localeCompare(b.name)}
          searchText={(c) => c.name}
          intro={<LibraryTabs />}
          columns={[{ key: 'name', header: 'Name', sortValue: (c) => c.name, render: (c) => <span className="font-medium text-slate-900">{c.name}</span> }]}
          fields={() => [{ name: 'name', label: 'Name', required: true, maxLength: 100, wide: true }]}
          toValues={(c) => ({ name: c?.name ?? '' })}
          create={can('library/category/create/') ? (v) => libraryApi.createCategory(schoolId, v.name.trim()) : undefined}
          update={can('library/category/update/') ? (row, v) => libraryApi.updateCategory(row.id, v.name.trim()) : undefined}
          rowActions={(c, reload) =>
            can('library/category/delete/') && (
              <ConfirmIconButton
                label="Remove category"
                icon={<Trash2 className="h-4 w-4" />}
                title="Remove this category?"
                message={`${c.name} will be hidden. Its books keep the category.`}
                confirmLabel="Remove"
                success="Category removed"
                action={() => libraryApi.deleteCategory(c.id)}
                onDone={reload}
              />
            )
          }
        />
      )}
    </RequireSchool>
  );
}
