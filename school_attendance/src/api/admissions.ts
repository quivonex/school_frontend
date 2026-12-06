/**
 * Admissions: student_addmission (admission forms) and school_brochure (enquiries / brochure
 * applications with approval, brochure fees, payments, e-mail OTP, school UPI QR).
 * The approval workflow (Pending / Approved / Rejected) belongs to brochure applications;
 * admission forms have no status field on the backend.
 */
import { api } from './client';
import { first, listOrEmpty } from './lists';
import { fetchImageUrl } from './pdf';
import type { Filters, PageParams } from './schools';

export type AdmissionForm = Record<string, unknown> & {
  id: number;
  school: number | null;
  first_name: string;
  middle_name: string;
  last_name: string;
  class_for_admission: string;
  academic_year: string;
  admission_type: string;
  parent_full_name: string;
  parent_mobile: string;
  date_of_application: string;
};

export type BrochureStatus = 'Pending' | 'Approved' | 'Rejected';

export type Brochure = Record<string, unknown> & {
  id: number;
  brochure_id: string;
  school_id: number;
  status: BrochureStatus;
  rejection_reason: string | null;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  class_applying_for: string;
  contact_number: string;
  email: string | null;
  is_paydone: boolean;
  payment: string | null;
  created_at: string | null;
  is_active: boolean;
};

export interface BrochureFee {
  id: number;
  school: number;
  standard: string;
  fee: string;
}

export interface Payment {
  id: number;
  school: number | null;
  broucher: string | null;
  fee_amount: string | null;
  payment_amount: string | null;
  payment_date: string;
  payment_method: string;
  transaction_id: string | null;
  payment_status: string;
}

export const PAYMENT_STATUSES = ['Pending', 'Completed', 'Failed'] as const;
export const ADMISSION_TYPES = ['General Admission', 'RTE', 'Minority', 'Management Quota'] as const;

export const admissionsApi = {
  // ---- admission forms
  /** Public (no login needed). Multipart: documents. Reply data: [{form_id, form_details}]. */
  createForm: (fields: Record<string, unknown>, opts: { public?: boolean } = {}) =>
    api.upload<Array<{ form_id: number; form_details: AdmissionForm }>>('student_addmission/admission_create/', fields, { anonymous: !!opts.public }),
  forms: (school: number) => listOrEmpty<AdmissionForm>('student_addmission/admission_retrieve_All/', { school_id: school }),
  getForm: async (id: number) => first<AdmissionForm>((await api.post<AdmissionForm[]>('student_addmission/admission_retrieve/', { id })).data),
  updateForm: (fields: Record<string, unknown>) => api.upload<AdmissionForm[]>('student_addmission/admission_update/', fields),
  /** Hard delete. */
  deleteForm: (id: number) => api.post('student_addmission/admission_delete/', { id }),

  // ---- brochure applications (enquiries)
  /** Public. Multipart (marksheet, TC, photo, signature). Reply data: [{brochure_id, brochure_details}]. */
  createBrochure: (fields: Record<string, unknown>, opts: { public?: boolean } = {}) =>
    api.upload<Array<{ brochure_id: string; brochure_details: Brochure }>>('school_brochure/create_brochure/', fields, { anonymous: !!opts.public }),
  brochures: (school: number) => listOrEmpty<Brochure>('school_brochure/retrieve_brochure_all/', { school_id: school }),
  filterBrochures: (filters: Filters, params?: PageParams) => api.post<Brochure[]>('school_brochure/brochure_filter/', { filters }, { params }),
  /** Every school's pending rows for the super admin; filter by school on the caller side. */
  pending: () => listOrEmpty<Brochure>('school_brochure/add_brochure_adm_pending/'),
  getBrochure: (id: number) => api.post<Brochure>('school_brochure/retrieve_single/', { id }),
  updateBrochure: (fields: Record<string, unknown>) => api.upload<Brochure>('school_brochure/update_brochure/', fields),
  deleteBrochure: (id: number) => api.post('school_brochure/delete_brochure/', { id }),
  approve: (id: number, action: 'approve' | 'reject', rejectionReason = '') =>
    api.post('school_brochure/add_brochure_adm_approve/', { id, action, rejection_reason: rejectionReason }),
  approveMany: (ids: number[], action: 'approve' | 'reject', rejectionReason = '') =>
    api.post<unknown>('school_brochure/add_brochure_adm_approve_list/', { ids, action, rejection_reason: rejectionReason }),

  // ---- public status tracking
  statusById: (brochureId: string) => api.post<Brochure>('school_brochure/add_brochure_status/', { brochure_id: brochureId }, { anonymous: true }),
  idsByContact: (contactNumber: string) =>
    api.post<string[]>('school_brochure/retrieve_brochure_id/', { contact_number: contactNumber }, { anonymous: true }),
  sendOtp: (email: string) => api.post('school_brochure/send-otp/', { email }, { anonymous: true }),
  /** Reply: {message, brochures?: Brochure[]} (not wrapped in "data"). */
  verifyOtp: (email: string, otp: string) =>
    api.post<{ message: string; brochures?: Brochure[] }>('school_brochure/verify-otp/', { email, otp }, { anonymous: true }),

  // ---- brochure fees (one fee per standard)
  fees: (school: number) => listOrEmpty<BrochureFee>('school_brochure/broucherFee_retrieveAll/', { school }),
  feeForStandard: (standard: string) => api.post<BrochureFee>('school_brochure/broucherFee_retrieve_std/', { standard }, { anonymous: true, allowError: true }),
  createFee: (payload: { school: number; standard: string; fee: string }) => api.post<BrochureFee>('school_brochure/broucherFee_create/', payload),
  updateFee: (payload: { id: number; school: number; standard: string; fee: string }) =>
    api.post<BrochureFee>('school_brochure/broucherFee_update', payload),

  // ---- payments (only an admin may set "Completed")
  payments: async (school: number) => (await api.post<Payment[]>('school_brochure/payment_retrieveAll/', { school })).data ?? [],
  paymentForBrochure: (school: number, brochureId: string) =>
    api.post<Payment>('school_brochure/payment_retrieve_BID/', { school, broucher: brochureId }, { allowError: true, anonymous: true }),
  /** Public: parents submit with status Pending; only an admin may send Completed. */
  createPayment: (payload: Record<string, unknown>, opts: { public?: boolean } = {}) =>
    api.post<Payment>('school_brochure/payment_create/', payload, { anonymous: !!opts.public }),
  updatePayment: (payload: Record<string, unknown> & { id: number; school: number }) => api.post<Payment>('school_brochure/payment_update', payload),
  updatePayments: (payments: Array<{ id: number; payment_status: string }>) => api.post('school_brochure/payment_update_list/', { payments }),

  /** Public school list endpoint, used by the public pages to show the school's name. */
  publicSchool: async (id: number) =>
    first<{ id: number; school_name: string; school_logo?: string | null } | undefined>(
      (await api.post<unknown[]>('school/school_filter/', { filters: { id } }, { anonymous: true })).data,
    ),

  /** PNG QR for the school's UPI ID (optional amount). Returns an object URL. */
  schoolUpiQr: (school: number, amount?: string) => fetchImageUrl('school_brochure/school_qr/', { school_id: school, ...(amount ? { amount } : {}) }),
};
