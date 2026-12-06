import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { Bug } from 'lucide-react';
import { Button } from '@/components/ui';
import { NotFoundPage } from './NotFoundPage';

/** A lazily loaded page could not be fetched (new deployment or lost connection). */
function isChunkLoadError(error: unknown): boolean {
  const text = error instanceof Error ? `${error.name} ${error.message}` : String(error ?? '');
  return /dynamically imported module|Importing a module script failed|ChunkLoadError|Loading chunk/i.test(text);
}

/** Shown when a page crashes while rendering (instead of a blank screen). */
export function RouteErrorPage() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />;
  if (import.meta.env.DEV) console.error(error);
  const chunk = isChunkLoadError(error);
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
        <Bug className="h-7 w-7" />
      </span>
      <h1 className="mt-4 text-xl font-semibold text-slate-900">{chunk ? 'This page could not be loaded' : 'Something went wrong'}</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        {chunk
          ? 'A newer version of the app may be available, or the connection dropped. Reload to continue.'
          : 'This page could not be displayed. Reload the page; if it keeps happening, tell your administrator.'}
      </p>
      <div className="mt-6 flex gap-2">
        <Button variant="outline" onClick={() => window.location.reload()}>
          Reload
        </Button>
        <Link to="/">
          <Button>Dashboard</Button>
        </Link>
      </div>
    </div>
  );
}
