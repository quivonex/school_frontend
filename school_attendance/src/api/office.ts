/**
 * Front office (school_profile/views.py): visitors, staff tours, donations; plus the school's
 * contact details (school_contact_us/) and help-line numbers (school_help/).
 *
 * - Visitors: visit_date is set by the server (today); time_in is required; check-out is an
 *   update with time_out. There is no photo field.
 * - Staff tours: a teacher (or an admin for a teacher) records an official trip; the return is
 *   an update with actual_return_time.
 * - Donations: admins only; donation_date is set by the server.
 * - Help numbers must look like "+91 9876543210" (model validator).
 */
import { api } from './client';
import { listOrEmpty } from './lists';

export interface Visitor {
  id: number;
  school: number;
  full_name: string;
  contact_number: string | null;
  email: string | null;
  address: string | null;
  purpose_of_visit: string;
  visiting_person: string;
  visit_date: string;
  time_in: string;
  time_out: string | null;
  id_proof_type: string | null;
  id_proof_number: string | null;
  remarks: string | null;
}

export const TOUR_ROLES = ['Teacher', 'Principal', 'Admin', 'Other'] as const;

export interface StaffTour {
  id: number;
  school: number;
  teacher: number;
  full_name: string | null;
  role: (typeof TOUR_ROLES)[number];
  contact_number: string | null;
  purpose_of_tour: string;
  location: string;
  tour_date: string;
  time_out: string;
  expected_return_time: string;
  actual_return_time: string | null;
  vehicle_details: string | null;
  remarks: string | null;
}

export const DONATION_TYPES = [
  { value: 'cash', label: 'Cash' },
  { value: 'item', label: 'Item' },
  { value: 'service', label: 'Service' },
  { value: 'other', label: 'Other' },
] as const;

export interface Donation {
  id: number;
  school: number;
  donor_name: string;
  contact_number: string | null;
  email: string | null;
  address: string | null;
  donation_type: 'cash' | 'item' | 'service' | 'other';
  donation_details: string;
  donation_date: string;
  estimated_value: string | null;
  received_by: string;
  remarks: string | null;
}

export interface ContactDetails {
  id: number;
  school: number;
  school_name: string;
  school_logo: string | null;
  address: string | null;
  phone_no: string;
  email: string | null;
  website: string | null;
  instagram: string | null;
  facebook: string | null;
  twitter: string | null;
  linkedin: string | null;
}

export interface HelpNumber {
  id: number;
  school: number;
  phone_number: string;
}

export const officeApi = {
  visitors: (school: number) => listOrEmpty<Visitor>('school/visitor/list/', { school }),
  createVisitor: (payload: Omit<Visitor, 'id' | 'visit_date'>) => api.post<Visitor>('school/visitor/create/', payload),
  updateVisitor: (payload: Partial<Visitor> & { id: number; school: number }) => api.post<Visitor>('school/visitor/update/', payload),

  tours: (school: number) => listOrEmpty<StaffTour>('school/tour-list/', { school }),
  teacherTours: (school: number, teacher: number) => listOrEmpty<StaffTour>('school/tour-list-teacher/', { school, teacher }),
  createTour: (payload: Omit<StaffTour, 'id'>) => api.post<StaffTour>('school/tour-create/', payload),
  updateTour: (payload: Partial<StaffTour> & { id: number; school: number; teacher: number }) => api.post<StaffTour>('school/tour-update/', payload),

  donations: (school: number) => listOrEmpty<Donation>('school/donation/list/', { school }),
  createDonation: (payload: Omit<Donation, 'id' | 'donation_date'>) => api.post<Donation>('school/donation/create/', payload),
  updateDonation: (payload: Partial<Donation> & { id: number; school: number }) => api.post<Donation>('school/donation/update/', payload),

  /** Public read (404 when the school has none yet). */
  contact: async (school: number) => (await listOrEmpty<ContactDetails>('school_contact_us/contact_us_retrieve/', { school_id: school }))[0] ?? null,
  createContact: (fields: Record<string, unknown>) => api.upload<ContactDetails>('school_contact_us/contact_us_create/', fields),
  updateContact: (fields: Record<string, unknown>) => api.upload<ContactDetails>('school_contact_us/contact_us_update/', fields),

  helpNumbers: (school: number) => listOrEmpty<HelpNumber>('school_help/help_num_retrive/', { school_id: school }),
  addHelpNumber: (school: number, phone_number: string) => api.post<HelpNumber>('school_help/help_num_create/', { school_id: school, phone_number }),
  updateHelpNumber: (id: number, phone_number: string) => api.post<HelpNumber>('school_help/help_num_update/', { phone_id: id, phone_number }),
  deleteHelpNumber: (id: number) => api.post('school_help/help_num_delete/', { phone_id: id }),
};

/** "+91 9876543210" (the model's validator). */
export const HELP_NUMBER_RE = /^\+\d{1,3} \d{10}$/;

/** Current local time as "HH:MM" (time inputs and TimeFields). */
export function nowHHMM(d = new Date()): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
