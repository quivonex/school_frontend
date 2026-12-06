import type { ReactNode } from 'react';
import { Building2 } from 'lucide-react';
import { Card, CardBody, Combobox } from '@/components/ui';
import { useSchool } from './SchoolContext';

/**
 * School-specific screens need a school. Other roles always have theirs; the super admin is
 * asked to pick one here (same choice as the navbar switcher).
 */
export function RequireSchool({ children }: { children: (schoolId: number) => ReactNode }) {
  const { schoolId, canSwitch, schools, setSchoolId, loading } = useSchool();
  if (schoolId) return <>{children(schoolId)}</>;
  return (
    <Card>
      <CardBody className="flex flex-col items-center py-12 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
          <Building2 className="h-6 w-6" />
        </span>
        <h2 className="mt-3 text-base font-semibold text-slate-900">{canSwitch ? 'Choose a school' : 'No school linked to your account'}</h2>
        <p className="mt-1 max-w-md text-sm text-slate-500">
          {canSwitch
            ? 'This screen works on one school at a time. Pick the school to manage.'
            : 'Ask the super admin to link your account to a school.'}
        </p>
        {canSwitch && (
          <Combobox
            className="mt-4 w-full max-w-sm text-left"
            value=""
            onChange={(value) => value && setSchoolId(Number(value))}
            options={schools.map((s) => ({ value: String(s.id), label: s.school_name, description: s.register_number }))}
            placeholder="Select a school"
            loading={loading}
          />
        )}
      </CardBody>
    </Card>
  );
}
