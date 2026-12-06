import { Link, useParams } from 'react-router';
import { ArrowRightLeft, Building2, Mail, MapPin, Pencil, Phone, UserCog } from 'lucide-react';
import type { ReactNode } from 'react';
import { schoolsApi } from '@/api/schools';
import { Badge, Button, Card, CardBody, CardHeader, ErrorState, PageHeader, PageLoader, useToast } from '@/components/ui';
import { DataTable } from '@/components/data';
import { useAuth, usePermissions } from '@/auth/useAuth';
import { useSchool } from '@/school/SchoolContext';
import { useAsync } from '@/hooks/useAsync';
import { useGeography } from '@/hooks/useGeography';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { formatDateTime, hhmm } from '@/utils/format';
import { ForbiddenPage } from '@/pages/errors/ForbiddenPage';

function Item({ label, value, wide }: { label: string; value: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? 'sm:col-span-2 lg:col-span-3' : undefined}>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-0.5 break-words text-sm text-slate-800">{value || <span className="text-slate-400">-</span>}</dd>
    </div>
  );
}

/** One school: profile details and its admins. */
export function SchoolDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { can } = usePermissions();
  const toast = useToast();
  const { schoolId, setSchoolId } = useSchool();
  const geo = useGeography(false);
  const schoolQuery = useAsync(() => schoolsApi.getSchool(Number(id)), [id]);
  const admins = useAsync(
    async () => (can('school/adm_filter/') ? (await schoolsApi.filterAdmins({ school: Number(id) })).data : []),
    [id],
  );
  const school = schoolQuery.data;
  useDocumentTitle(school?.school_name ?? 'School');

  if (user?.role !== 'SUPERADMIN' && String(user?.school) !== id) return <ForbiddenPage />;
  if (schoolQuery.loading) return <PageLoader />;
  if (schoolQuery.error || !school) return <ErrorState message={schoolQuery.error ?? 'School not found.'} onRetry={schoolQuery.reload} />;

  const canEdit = can('school/school_update/');

  return (
    <>
      <PageHeader
        title={school.school_name}
        description={`Register number ${school.register_number} · ID ${school.id}`}
        actions={
          <>
            {user?.role === 'SUPERADMIN' && school.id !== schoolId && (
              <Button
                variant="outline"
                leftIcon={<ArrowRightLeft className="h-4 w-4" />}
                onClick={() => {
                  setSchoolId(school.id);
                  toast.success('School selected', `School screens now show ${school.school_name}.`);
                }}
              >
                Work on this school
              </Button>
            )}
            {canEdit && (
              <Link to={`/platform/schools/${school.id}/edit`}>
                <Button leftIcon={<Pencil className="h-4 w-4" />}>Edit</Button>
              </Link>
            )}
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex items-center gap-4 rounded-t-xl bg-gradient-to-r from-primary-50 via-white to-violet-50 px-5 py-4">
            {school.school_logo ? (
              <img src={school.school_logo_url ?? school.school_logo} alt="" className="h-14 w-14 rounded-lg border border-slate-200 bg-white object-contain" />
            ) : (
              <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-primary-100 text-primary-600">
                <Building2 className="h-7 w-7" />
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm text-slate-500">{school.slogan || school.trust_name}</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <Badge tone={school.is_active ? 'success' : 'neutral'}>{school.is_active ? 'Active' : 'Inactive'}</Badge>
                <Badge tone="primary">{school.school_type}</Badge>
                {school.board_name && <Badge>{school.board_name}</Badge>}
              </div>
            </div>
          </div>
          <CardBody>
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              <Item label="Principal" value={school.principle_name} />
              <Item label="Established" value={school.school_establish_year} />
              <Item label="Grades" value={school.school_grade} />
              <Item label="Affiliation number" value={school.affilation_number} />
              <Item label="Index number" value={school.school_index_number} />
              <Item label="Trust" value={school.trust_name} />
              <Item label="Timings" value={school.school_start_time ? `${hhmm(school.school_start_time)} – ${hhmm(school.school_end_time)}` : null} />
              <Item label="UPI ID" value={school.upi_id} />
              <Item label="Last updated" value={formatDateTime(school.updated_at)} />
              <Item label="About the trust" value={school.trust_description} wide />
            </dl>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Contact & location" />
          <CardBody className="space-y-3 text-sm text-slate-700">
            <p className="flex gap-2">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <span className="break-all">{school.email_id}</span>
            </p>
            <p className="flex gap-2">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <span>
                {school.contact_number}
                {school.telephone_number ? ` · ${school.telephone_number}` : ''}
              </span>
            </p>
            <p className="flex gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <span>
                {[school.address, geo.talukaName(school.taluka), geo.districtName(school.district), geo.stateName(school.state)]
                  .filter(Boolean)
                  .join(', ')}{' '}
                {school.pin_code}
              </span>
            </p>
            {school.website && (
              <a href={school.website} target="_blank" rel="noreferrer" className="block truncate text-primary-600 hover:underline">
                {school.website}
              </a>
            )}
          </CardBody>
        </Card>
      </div>

      {can('school/adm_filter/') && (
        <Card className="mt-5">
          <CardHeader
            icon={<UserCog className="h-5 w-5" />}
            title="School admins"
            actions={
              <Link to="/platform/admins">
                <Button variant="outline" size="sm">
                  Manage admins
                </Button>
              </Link>
            }
          />
          <DataTable
            columns={[
              { key: 'name', header: 'Name', render: (a) => `${a.first_name} ${a.last_name}`.trim() },
              { key: 'username', header: 'Username' },
              { key: 'email', header: 'E-mail' },
            ]}
            rows={admins.data ?? []}
            rowKey={(a) => a.id}
            loading={admins.loading}
            error={admins.error}
            onRetry={admins.reload}
            emptyTitle="No admin for this school yet"
          />
        </Card>
      )}
    </>
  );
}
