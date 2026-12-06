import { useState } from 'react';
import { Link } from 'react-router';
import { CircleCheck } from 'lucide-react';
import { admissionsApi } from '@/api/admissions';
import { Alert, Card, CardBody, ErrorState, PageLoader } from '@/components/ui';
import { SteppedForm } from '@/components/form/SteppedForm';
import { PublicLayout } from '@/layout/PublicLayout';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { brochureSections, brochureToValues, toPayload } from '@/pages/admissions/admissionFields';
import { BrochurePaymentPanel } from './BrochurePaymentPanel';
import { usePublicSchool } from './usePublicSchool';

/** Public enquiry (brochure application) for one school, followed by the brochure-fee payment. */
export function PublicEnquiryPage() {
  useDocumentTitle('Admission enquiry');
  const school = usePublicSchool();
  const [created, setCreated] = useState<{ brochureId: string; standard: string } | null>(null);

  if (school.loading) return <PageLoader />;
  if (!school.id || !school.school)
    return (
      <PublicLayout title="Admission enquiry">
        <ErrorState message={school.error ?? 'This enquiry link is not valid. Ask the school for the correct link.'} />
      </PublicLayout>
    );

  if (created)
    return (
      <PublicLayout schoolName={school.name} logo={school.logo} title="Enquiry submitted">
        <div className="space-y-5">
          <Card>
            <CardBody className="flex items-start gap-3">
              <CircleCheck className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
              <div>
                <p className="font-medium text-slate-900">Thank you. Your application is waiting for the school's approval.</p>
                <p className="mt-1 text-sm text-slate-600">
                  Your application ID is <span className="font-mono font-semibold text-slate-900">{created.brochureId}</span>. Keep it to{' '}
                  <Link to="/enquiry-status" className="text-primary-600 hover:underline">
                    check the status
                  </Link>
                  .
                </p>
              </div>
            </CardBody>
          </Card>
          <BrochurePaymentPanel schoolId={school.id} brochureId={created.brochureId} standard={created.standard} />
        </div>
      </PublicLayout>
    );

  return (
    <PublicLayout schoolName={school.name} logo={school.logo} title="Admission enquiry" subtitle="Fill in the details of the student. Fields marked * are required.">
      <Alert tone="info" className="mb-5">
        After submitting you get an application ID. The school reviews the application and you can follow it on the status page.
      </Alert>
      <SteppedForm
        sections={() => brochureSections({ isNew: true })}
        initialValues={brochureToValues(null)}
        submitLabel="Submit enquiry"
        onSubmit={async (values, files) => {
          const res = await admissionsApi.createBrochure({ ...toPayload(values, files), school_id: school.id }, { public: true });
          const first = res.data?.[0];
          setCreated({ brochureId: first?.brochure_id ?? '', standard: values.class_applying_for });
          window.scrollTo({ top: 0 });
        }}
      />
    </PublicLayout>
  );
}
