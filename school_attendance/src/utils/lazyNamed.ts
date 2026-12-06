import { lazy, type ComponentType } from 'react';

/**
 * React.lazy for a named export: `const Page = lazyNamed(() => import('@/pages/x/Page'), 'Page')`.
 * Each page module becomes its own chunk, loaded the first time its route opens. The pages are
 * rendered inside the <Suspense> of AppLayout, which shows the page loader meanwhile.
 * The result has the exact type of the export, so its props are still checked.
 */
export function lazyNamed<M, K extends keyof M>(loader: () => Promise<M>, name: K): M[K] {
  return lazy(() => loader().then((module) => ({ default: module[name] as unknown as ComponentType<never> }))) as unknown as M[K];
}
