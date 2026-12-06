import { Outlet } from 'react-router';
import { Download, ShieldCheck, Trash2 } from 'lucide-react';
import { PageHeader, TabLinks } from '@/components/ui';

/** Privacy area (DPDP): consents, a copy of my data, data deletion. */
export function PrivacyLayout() {
  return (
    <>
      <PageHeader title="Privacy" description="Control how the school uses your personal data, as required by the DPDP Act." />
      <TabLinks
        className="mb-5"
        tabs={[
          { to: '/privacy', label: 'Consents', icon: <ShieldCheck className="h-4 w-4" />, end: true },
          { to: '/privacy/my-data', label: 'My data', icon: <Download className="h-4 w-4" /> },
          { to: '/privacy/delete', label: 'Delete my data', icon: <Trash2 className="h-4 w-4" /> },
        ]}
      />
      <Outlet />
    </>
  );
}
