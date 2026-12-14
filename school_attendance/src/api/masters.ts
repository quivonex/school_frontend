/**
 * Masters: state / district / taluka (state app, super admin writes, public lists) and
 * caste / religion / category (superuser app, per school, admins write).
 * Deletes are soft deletes (flag = false) on the backend.
 */
import { api } from './client';
import { listOrEmpty } from './lists';

export interface PincodeLocation {
  id: number;
  pincode: string;
  office_name: string | null;
  locality: string | null;
  office_type: string | null;
  country: string;
  state_id: number | null;
  state_name: string | null;
  district_id: number | null;
  district_name: string | null;
  taluka_id: number | null;
  taluka_name: string | null;
  latitude: string | null;
  longitude: string | null;
}

export interface State {
  id: number;
  state_code: string;
  state_name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface District {
  id: number;
  district_name: string;
  state: number;
  is_active: boolean;
  flag: boolean;
}

export interface Taluka {
  id: number;
  taluka_name: string;
  state: number;
  district: number;
  is_active: boolean;
  flag: boolean;
}

/** Caste, religion and category share the same shape. */
export interface SchoolMaster {
  id: number;
  school: number;
  name: string;
  is_active: boolean;
  flag: boolean;
  created_at: string;
}

export type SchoolMasterKind = 'cast' | 'religion' | 'category';

export const mastersApi = {
  createLocation: async (payload: { pincode: string; locality: string; state_id: string; district_name: string; taluka_name: string }) =>
    (await api.post<PincodeLocation>('state/location/create/', payload)).data,
  lookupPincode: async (pincode: string, signal?: AbortSignal, query = '') =>
    (await api.post<PincodeLocation[]>('state/pincode/', { pincode, ...(query ? { query } : {}) }, { signal })).data ?? [],
  lookupPincodePage: async (pincode: string, signal?: AbortSignal, query = '', offset = 0) => {
    const res = await api.post<PincodeLocation[]>('state/pincode/', { pincode, query, offset }, { signal });
    if (!Array.isArray(res.data)) throw new Error('Unexpected location response.');
    const meta = res.raw as { next_offset?: number | null; has_more?: boolean };
    return { rows: res.data, nextOffset: meta.has_more && typeof meta.next_offset === 'number' ? meta.next_offset : null };
  },

  // ---- geography (lists include inactive rows; "Active" lists exclude them)
  states: () => listOrEmpty<State>('state/state_retrieveAll/'),
  activeStates: () => listOrEmpty<State>('state/state_retrieveAll_Active/'),
  createState: (payload: Pick<State, 'state_code' | 'state_name' | 'is_active'>) => api.post<State>('state/state_create/', payload),
  updateState: (payload: Partial<State> & { id: number }) => api.post<State>('state/state_update/', payload),
  deleteState: (id: number) => api.post('state/state_delete/', { id }),

  districts: () => listOrEmpty<District>('state/distict_retrieveAll/'),
  activeDistricts: () => listOrEmpty<District>('state/distict_retrieveAll_Active/'),
  createDistrict: (payload: Pick<District, 'district_name' | 'state' | 'is_active'>) =>
    api.post<District>('state/distict_create/', payload),
  updateDistrict: (payload: Partial<District> & { id: number }) => api.post<District>('state/distict_update/', payload),
  deleteDistrict: (id: number) => api.post('state/distict_delete/', { id }),

  talukas: () => listOrEmpty<Taluka>('state/taluka_retrieveAll/'),
  activeTalukas: () => listOrEmpty<Taluka>('state/taluka_retrieveAll_Active/'),
  createTaluka: (payload: Pick<Taluka, 'taluka_name' | 'state' | 'district' | 'is_active'>) =>
    api.post<Taluka>('state/taluka_create/', payload),
  updateTaluka: (payload: Partial<Taluka> & { id: number }) => api.post<Taluka>('state/taluka_update/', payload),
  deleteTaluka: (id: number) => api.post('state/taluka_delete/', { id }),

  // ---- caste / religion / category of one school (lists return active rows only)
  schoolMasters: (kind: SchoolMasterKind, school: number) => listOrEmpty<SchoolMaster>(`superuser/${kind}/list/`, { school }),
  createSchoolMaster: (kind: SchoolMasterKind, payload: { school: number; name: string }) =>
    api.post<SchoolMaster>(`superuser/${kind}/create/`, payload),
  updateSchoolMaster: (kind: SchoolMasterKind, payload: Partial<SchoolMaster> & { id: number }) =>
    api.post<SchoolMaster>(`superuser/${kind}/update/`, payload),
};
