import { useState } from 'react';
import { RouterProvider } from 'react-router';
import { AuthProvider } from '@/auth/AuthProvider';
import { TabAccessProvider } from '@/auth/TabAccess';
import { SchoolProvider } from '@/school/SchoolProvider';
import { ToastProvider } from '@/components/ui';
import { createAppRouter } from './router';

export function App() {
  const [router] = useState(createAppRouter);
  return (
    <ToastProvider>
      <AuthProvider>
        <SchoolProvider>
          <TabAccessProvider>
            <RouterProvider router={router} />
          </TabAccessProvider>
        </SchoolProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
