import type { Role } from '@/config/roles';

/** Opt-in pagination block added by the backend when page / page_size are sent (batch 6). */
export interface Pagination {
  count: number;
  page: number;
  page_size: number;
  total_pages: number;
}

/** Every backend reply, whatever its app's format, normalized to this shape. */
export interface ApiResult<T = unknown> {
  ok: boolean;
  status: number;
  message: string;
  data: T;
  /** First message per field, from serializer errors ("non_field_errors" -> "_form"). */
  fieldErrors: Record<string, string>;
  /** Machine-readable code when the backend sends one (e.g. account_locked, invalid_otp). */
  code: string | null;
  pagination: Pagination | null;
  raw: unknown;
}

/** accounts.serializers.UserSerializer */
export interface User {
  id: number;
  username: string;
  role: Role;
  email: string | null;
  first_name: string;
  last_name: string;
  full_name: string;
  contact_number: string | null;
  address: string | null;
  school: number | null;
  school_name: string | null;
  profile_id: number | null;
  is_active: boolean;
  flag: boolean;
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
}

export interface LoginData extends TokenPair {
  user: User;
}

export type ConsentPurpose = 'data_processing' | 'notifications' | 'face_attendance' | 'photo_publication';
export type ConsentGivenBy = 'SELF' | 'PARENT' | 'GUARDIAN';

export interface ConsentEntry {
  label: string;
  granted: boolean | null;
  given_by: ConsentGivenBy | null;
  guardian_name: string;
  updated_at: string | null;
}

export interface ConsentHistoryRow {
  id: number;
  purpose: ConsentPurpose;
  granted: boolean;
  given_by: ConsentGivenBy;
  guardian_name: string;
  policy_version: string;
  created_at: string;
}

/** GET /auth/consent/ */
export interface ConsentStatus {
  policy_version: string;
  purposes: Record<ConsentPurpose, ConsentEntry>;
  history: ConsentHistoryRow[];
}

export type DataRow = Record<string, unknown>;

/** GET /auth/my-data/ (accounts.compliance.export_user_data) */
export interface MyData {
  account: DataRow;
  profile: DataRow | null;
  records: Record<string, DataRow[]>;
  consent: ConsentStatus;
}

/** POST /auth/data-deletion/ (DataErasureRequestSerializer) */
export interface ErasureRequest {
  id: number;
  user: number;
  username: string;
  role: Role;
  school: number | null;
  reason: string;
  status: 'PENDING' | 'REJECTED' | 'COMPLETED';
  processed_by: number | null;
  processed_at: string | null;
  note: string;
  created_at: string;
}
