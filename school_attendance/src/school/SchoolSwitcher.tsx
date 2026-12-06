import { Building2 } from 'lucide-react';
import { Badge, Combobox } from '@/components/ui';
import { useSchool } from './SchoolContext';

/** Navbar control: the super admin chooses the school to work on; others see their school name. */
export function SchoolSwitcher() {
  const { canSwitch, schools, schoolId, setSchoolId, loading, school } = useSchool();
  if (!canSwitch) {
    return school ? (
      <Badge tone="primary" className="hidden max-w-[14rem] truncate md:inline-flex">
        {school.school_name}
      </Badge>
    ) : null;
  }
  return (
    <div className="flex min-w-0 items-center gap-2">
      <Building2 className="hidden h-4 w-4 shrink-0 text-slate-400 md:block" aria-hidden />
      <Combobox
        className="w-44 sm:w-64"
        value={schoolId ? String(schoolId) : ''}
        onChange={(value) => setSchoolId(value ? Number(value) : null)}
        options={schools.map((s) => ({ value: String(s.id), label: s.school_name, description: s.register_number }))}
        placeholder="All schools: pick one"
        loading={loading}
        aria-describedby={undefined}
      />
    </div>
  );
}
