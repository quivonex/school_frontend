import { useState } from 'react';
import { CircleCheck } from 'lucide-react';
import { admissionsApi } from '@/api/admissions';
import { Card, CardBody, ErrorState, PageLoader } from '@/components/ui';
import { SteppedForm } from '@/components/form/SteppedForm';
import { PublicLayout } from '@/layout/PublicLayout';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { admissionSections, admissionToValues, toPayload } from '@/pages/admissions/admissionFields';
import { usePublicSchool } from './usePublicSchool';

/** Public full admission form for one school (student_addmission/admission_create/). */
export function PublicAdmissionPage() {
  useDocumentTitle('Admission form');
  const school = usePublicSchool();
  const [formId, setFormId] = useState<number | null>(null);

  if (school.loading) return <PageLoader />;
  if (!school.id || !school.school)
    return (
      <PublicLayout title="Admission form">
        <ErrorState message={school.error ?? 'This admission link is not valid. Ask the school for the correct link.'} />
      </PublicLayout>
    );

  if (formId !== null)
    return (
      <PublicLayout schoolName={school.name} logo={school.logo} title="Admission form submitted">
        <Card>
          <CardBody className="flex items-start gap-3">
            <CircleCheck className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
            <div>
              <p className="font-medium text-slate-900">The admission form has been sent to the school.</p>
              <p className="mt-1 text-sm text-slate-600">
                Form number <span className="font-mono font-semibold text-slate-900">{formId}</span>. The school office will contact you.
              </p>
            </div>
          </CardBody>
        </Card>
      </PublicLayout>
    );

  return (
    <PublicLayout schoolName={school.name} logo={school.logo} title="Admission form" subtitle="Fill in all steps. Fields marked * are required.">
      <SteppedForm
        sections={(values, setValue) => admissionSections(values, setValue, { isNew: true })}
        initialValues={admissionToValues(null)}
        submitLabel="Submit admission form"
        onSubmit={async (values, files) => {
          const res = await admissionsApi.createForm({ ...toPayload(values, files), school: school.id }, { public: true });
          setFormId(res.data?.[0]?.form_id ?? 0);
          window.scrollTo({ top: 0 });
        }}
      />
    </PublicLayout>
  );
}
