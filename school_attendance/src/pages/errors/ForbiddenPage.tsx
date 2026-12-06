import { Link } from 'react-router';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function ForbiddenPage() {
  useDocumentTitle('Access denied');
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-500">
        <ShieldAlert className="h-7 w-7" />
      </span>
      <p className="mt-4 text-sm font-semibold text-amber-600">403</p>
      <h1 className="mt-1 text-xl font-semibold text-slate-900">You don't have access to this page</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        Your role is not allowed to use this module. If you need access, ask your school admin.
      </p>
      <Link to="/" className="mt-6">
        <Button variant="outline">Back to dashboard</Button>
      </Link>
    </div>
  );
}
