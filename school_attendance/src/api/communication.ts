/**
 * Notices and messages.
 *
 * School notices (school/notice/*, school_profile): title, message, optional file and an
 * audience: All, Students, Teachers, Parents, SelectedTeachers (teachers: ids) or
 * SelectedStudents (students: ids). Creating one also sends a push notification to the mobile
 * apps of the audience (FCM, when a device token is registered) — the web cannot see delivery.
 *
 * Important (school/notice/update/): when the request contains title, message AND audience,
 * the view first saves them as a NEW notice and then updates the old one, so every full edit
 * makes a duplicate. The edit form therefore sends only id, title, message (and file) — the
 * audience can't be changed — and "unpublish" sends only {id, is_active: false}.
 *
 * Platform notices (superuser/school_notice/*): from the super admin to one or more schools.
 * Teacher reporting requests (superuser/Treporting-*): super admin approves a new teacher's
 * reporting. App versions (update_app/create*): super admin saves the mobile app update flags.
 */
import { api } from './client';
import { listOrEmpty } from './lists';

export const NOTICE_AUDIENCES = ['All', 'Students', 'Teachers', 'Parents', 'SelectedTeachers', 'SelectedStudents'] as const;
export type NoticeAudience = (typeof NOTICE_AUDIENCES)[number];
export const AUDIENCE_LABELS: Record<NoticeAudience, string> = {
  All: 'Everyone',
  Students: 'All students',
  Teachers: 'All teachers',
  Parents: 'Parents',
  SelectedTeachers: 'Selected teachers',
  SelectedStudents: 'Selected students',
};

export interface Notice {
  id: number;
  school: number | null;
  title: string;
  message: string;
  file: string | null;
  audience: NoticeAudience;
  students: number[];
  teachers: number[];
  created_at: string;
  is_active: boolean;
  flag: boolean;
}

export interface PlatformNotice {
  id: number;
  school: number[];
  user: number | null;
  title: string;
  message: string;
  file: string | null;
  created_at: string;
  is_active: boolean;
  flag: boolean;
}

export interface ReportingRequest {
  id: number;
  teacher: string | number;
  school: number | null;
  status: 'Pending' | 'Approved' | 'Rejected';
  requested_at: string;
  reviewed_by: number | null;
  reviewed_at: string | null;
  remarks: string | null;
}

export type AppKind = 'teacher' | 'student' | 'driver';
export interface AppUpdateInput {
  school: number;
  version_code: string;
  is_force_update: string;
  mandatory_update: string;
  is_under_maintenance: string;
  clear_cache_version_code?: string;
}

const APP_UPDATE_URL: Record<AppKind, string> = {
  teacher: 'update_app/create/',
  student: 'update_app/create_student_update/',
  driver: 'update_app/create_driver_update/',
};

export const communicationApi = {
  /** All active notices of the school (staff). */
  notices: (school: number) => listOrEmpty<Notice>('school/notice/list/', { school }),
  /** Notices for a student or a teacher (All / their group / selected). Plain list reply. */
  myNotices: (who: { student_id: number } | { teacher_id: number }) => listOrEmpty<Notice>('school/notice/retrive_id/', who),
  /** JSON without a file; multipart (repeated keys for the id lists) with one. */
  createNotice: (fields: { school: number; title: string; message: string; audience: NoticeAudience; teachers?: number[]; students?: number[] }, file: File | null) =>
    file ? api.upload<Notice>('school/notice/create/', { ...fields, file }) : api.post<Notice>('school/notice/create/', fields),
  /** Title / message / file only (see the note above). */
  editNotice: (fields: { id: number; school: number; title: string; message: string }, file: File | null) =>
    file ? api.upload<Notice>('school/notice/update/', { ...fields, file }) : api.post<Notice>('school/notice/update/', fields),
  setNoticeActive: (id: number, active: boolean) => api.post<Notice>('school/notice/update/', { id, is_active: active }),

  /** Super admin: every platform notice. */
  platformNotices: () => listOrEmpty<PlatformNotice>('superuser/school_notice/retrieveAll/', {}),
  /** Platform notices sent to a school (404 when none). */
  schoolPlatformNotices: (school: number) => listOrEmpty<PlatformNotice>('superuser/school_notice/retrieve/', { school }),
  createPlatformNotice: (fields: { title: string; message: string; school: number[] }, file: File | null) =>
    file ? api.upload<PlatformNotice>('superuser/school_notice/create/', { ...fields, file }) : api.post<PlatformNotice>('superuser/school_notice/create/', fields),
  updatePlatformNotice: (fields: { id: number; title: string; message: string; school: number[] }, file: File | null) =>
    file ? api.upload<PlatformNotice>('superuser/school_notice/update/', { ...fields, file }) : api.post<PlatformNotice>('superuser/school_notice/update/', fields),
  deletePlatformNotice: (id: number) => api.post('superuser/school_notice/delete/', { id }),

  reportingRequests: () => listOrEmpty<ReportingRequest>('superuser/Treporting-retrieveAll/', {}),
  reviewReporting: (id: number, status: 'Approved' | 'Rejected', remarks: string) => api.post<ReportingRequest>('superuser/Treporting-request/update/', { id, status, remarks }),

  saveAppUpdate: (kind: AppKind, payload: AppUpdateInput) => api.post(APP_UPDATE_URL[kind], payload),
};
