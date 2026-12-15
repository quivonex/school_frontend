/**
 * feeStucture app (feeStucture/views.py, serializers.py, models.py).
 *
 * - FeeStructure: fee heads of a standard for an academic year (AcademicYear id). The backend
 *   includes all fee heads and recalculates unassigned structures. Assigned totals are protected.
 * - FeeRecordDetail: a student's fee for one structure ("assigned fee"); paying_amount and
 *   pending_fee are kept by the backend.
 * - FeeInstallment: a payment against a fee record. Saving one recalculates the record:
 *   paying_amount = sum of installments, pending_fee = Total_amount - paid, status complete when 0.
 * Payment method choices: online, offline. There is no payment gateway.
 */
import { api } from './client';
import { ApiError } from './errors';
import { isEmptyListReply, listData } from './lists';
import { downloadPdf } from './pdf';
import type { ApiResult } from './types';

export const FEE_HEADS = [
  { key: 'Tution', label: 'Tuition' },
  { key: 'Exam_fee', label: 'Exam fee' },
  { key: 'Donation', label: 'Donation' },
  { key: 'books', label: 'Books' },
  { key: 'notebook', label: 'Notebooks' },
  { key: 'uniform', label: 'Uniform' },
  { key: 'shoes', label: 'Shoes' },
  { key: 'bus', label: 'Bus' },
] as const;
export type FeeHead = (typeof FEE_HEADS)[number]['key'];
/** All fee heads included in new and unassigned structures. */
export const TOTAL_HEADS: FeeHead[] = ['Donation', 'Exam_fee', 'Tution', 'shoes', 'books', 'notebook', 'uniform', 'bus'];

export const PAYMENT_METHODS = [
  { value: 'offline', label: 'Offline (cash / cheque / at the office)' },
  { value: 'online', label: 'Online (UPI / bank transfer)' },
] as const;

export type FeeStructure = Record<FeeHead, string | null> & {
  id: number;
  year: number | null;
  school: number | null;
  standard: string | null;
  Total_amount: string | null;
  remark: string | null;
  created_at: string;
  updated_at: string;
};

export interface FeeInstallment {
  id: number;
  school: number | null;
  fee_record: number;
  amount_paid: string;
  paid_on: string;
  paid_via: 'online' | 'offline';
  transaction_id: string | null;
  remark: string | null;
  created_at: string;
}

export interface FeeRecord {
  id: number;
  student: number;
  fee_structure: number;
  Year: number | null;
  is_paid: boolean;
  paid_on: string | null;
  paid_via: 'online' | 'offline' | null;
  school: number | null;
  paying_amount: string | null;
  pending_fee: string;
  transaction_id: string | null;
  status: 'complete' | 'incomplete';
  remark: string | null;
  installments: FeeInstallment[];
  created_at: string;
  updated_at: string;
}

/** fee-history reply row: a student of the class with their fee records of the year. */
export interface ClassFeeRow {
  student: { id: number; first_name: string; middle_name?: string | null; last_name: string; roll_number: string | null; standard: string; division: string; is_active: boolean; [k: string]: unknown };
  fee_records: FeeRecord[];
}

export const feesApi = {
  // ---- Fee structures ---------------------------------------------------------------------
  /** Every structure of the school (all years). 404 when none: returned as []. */
  structures: async (school: number) => {
    const res = await api.post<FeeStructure[]>('feeStucture/fee-structure-retrieve-all/', { school }, { allowError: true });
    if (res.ok) return listData<FeeStructure>(res);
    if (isEmptyListReply(res)) return [];
    throw ApiError.fromResult(res as ApiResult);
  },
  getStructure: async (school: number, id: number) => (await api.post<FeeStructure>('feeStucture/fee-structure-retrieve-id/', { school, id })).data,
  createStructure: (payload: Partial<Record<FeeHead, string>> & { school: number; year: number; standard: string; remark?: string }) =>
    api.post<FeeStructure>('feeStucture/fee-structure-create/', payload),
  updateStructure: (payload: Partial<Record<FeeHead, string | null>> & { id: number; school: number; year?: number; standard?: string; remark?: string }) =>
    api.post<FeeStructure>('feeStucture/update-fee-structure/', payload),

  // ---- Student fee records ----------------------------------------------------------------
  /** Students of a class with their fee records (and installments) for a year. Complete for the class. */
  classFees: async (school: number, standard: string, division: string, year: number) =>
    ((await api.post<ClassFeeRow[]>('feeStucture/fee-history/', { school, standard, division, Year: year })).data ?? []) as ClassFeeRow[],
  /** All fee records of a student (with installments). 404 when none: returned as []. */
  studentFees: async (school: number, student: number) => {
    const res = await api.post<FeeRecord[]>('feeStucture/fee-record/retrieve_student/', { school, student_id: student }, { allowError: true });
    if (res.ok) return listData<FeeRecord>(res);
    if (isEmptyListReply(res)) return [];
    throw ApiError.fromResult(res as ApiResult);
  },
  getRecord: async (school: number, id: number) => (await api.post<FeeRecord & { standard?: string }>('feeStucture/fee-record/retrieveId/', { school, id })).data,
  /**
   * Assign a fee structure to a student (creates the fee record). Payments are recorded as
   * installments afterwards, so the record starts with nothing paid. Refused when the fee is already fully paid.
   */
  assign: (payload: { school: number; student: number; fee_structure: number; Year: number; remark?: string }) =>
    api.post<FeeRecord>('feeStucture/fee-record/create/', { ...payload, paying_amount: 0 }),

  bulkAssign: (payload: { school: number; classroom_id: number; Year: number; fee_structure: number; assign_all?: boolean; student_ids?: number[]; remark?: string }) =>
    api.post<{ assigned_count: number; skipped_count: number; total_students: number; assigned_student_ids: number[]; skipped_student_ids: number[] }>('feeStucture/fee-record/bulk-assign/', payload),

  autoSync: (school: number, classroom_id: number, Year: number) =>
    api.post<{ created_count: number; ambiguous: boolean }>('feeStucture/fee-record/auto-sync/', { school, classroom_id, Year }),

  // ---- Payments (installments) ------------------------------------------------------------
  /** Record a payment; the backend recalculates paid / pending / status of the fee record. */
  pay: (payload: { school: number; fee_record: number; amount_paid: string; paid_on: string; paid_via: string; transaction_id?: string; remark?: string }) =>
    api.post<FeeInstallment>('feeStucture/installment/create/', payload),
  /** Correct a payment; the backend finds it by its transaction id. */
  updatePayment: (payload: { transaction_id: string; school?: number; amount_paid?: string; paid_on?: string; paid_via?: string; remark?: string }) =>
    api.post<FeeInstallment>('feeStucture/installment/update/', payload),

  /** Fee record PDF of a student. */
  recordsPdf: (school: number, student: number) => downloadPdf('feeStucture/fee-records-pdf/', { school, student_id: student }, { filename: `fee_record_${student}.pdf` }),
};

const num = (v: string | number | null | undefined) => (v === null || v === undefined || v === '' ? 0 : Number(v));

/** Sum of the heads the backend counts into Total_amount, to show when a stored total is out of date. */
export function headsTotal(s: Partial<Record<FeeHead, string | null>>): number {
  return TOTAL_HEADS.reduce((sum, k) => sum + num(s[k]), 0);
}

export { num as amount };
