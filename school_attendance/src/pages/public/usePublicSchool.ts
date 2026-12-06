import { useParams } from 'react-router';
import { admissionsApi } from '@/api/admissions';
import { useAsync } from '@/hooks/useAsync';
import { mediaUrl } from '@/utils/media';

/** School of the public page, from the :schoolId in the link (public school list endpoint). */
export function usePublicSchool() {
  const { schoolId } = useParams();
  const id = Number(schoolId);
  const query = useAsync(async () => (Number.isInteger(id) && id > 0 ? (await admissionsApi.publicSchool(id)) ?? null : null), [id]);
  return {
    id: Number.isInteger(id) && id > 0 ? id : null,
    school: query.data ?? null,
    name: query.data?.school_name ?? '',
    logo: mediaUrl(query.data?.school_logo),
    loading: query.loading,
    error: query.error,
  };
}
