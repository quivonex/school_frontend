/** school_classroom app: classrooms and events (checked against school_classroom/views.py). */
import { api } from './client';
import { first, listOrEmpty } from './lists';
import type { Filters, PageParams } from './schools';

export interface Classroom {
  id: number;
  school: number | null;
  academic_year: string;
  standard: string;
  division: string;
  total_students: number;
  class_teacher: number | null;
  class_teacher_name: string | null;
}

export interface EventImage {
  id: number;
  image: string;
  uploaded_at: string;
}

export interface SchoolEvent {
  event_id: number;
  event_name: string;
  school: number | null;
  event_description: string;
  event_date: string;
  remarks: string | null;
  gallery_images: EventImage[];
}

export const classroomsApi = {
  /** All classrooms of a school (every year). */
  all: (school: number) => listOrEmpty<Classroom>('school_class/retrieve_all_classroom/', { school_id: school }),
  /** Django lookups, e.g. {school: 1, academic_year: '2025-2026'}; server pagination. */
  filter: (filters: Filters, params?: PageParams) => api.post<Classroom[]>('school_class/classroom_filter/', { filters }, { params }),
  get: async (id: number) => first<Classroom>((await api.post<Classroom[]>('school_class/retrieve_classroom/', { id })).data),
  /** One classroom per call; the view refuses a duplicate standard + division in the same year. */
  create: (payload: Omit<Classroom, 'id' | 'class_teacher_name'>) => api.post('school_class/create_classroom/', payload),
  update: (payload: Partial<Classroom> & { id: number }) => api.post<Classroom[]>('school_class/update_classroom/', payload),
  /** Roll numbers already used in a class. */
  rollNumbers: (school: number, standard: string, division: string, academic_year?: string) =>
    listOrEmpty<string>('school_class/retrive_roll_num/', { school_id: school, standard, division, academic_year }),

  // ---- events (multipart: several "images" files)
  events: (school: number) => listOrEmpty<SchoolEvent>('school_class/event_retrieveAll/', { school_id: school }),
  createEvent: (fields: Record<string, unknown>, images: File[]) => api.upload<SchoolEvent>('school_class/event_create/', { ...fields, images }),
  /** delete_images must always be sent (comma separated ids, may be empty): the view splits it. */
  updateEvent: (fields: Record<string, unknown>, images: File[], deleteImageIds: number[]) =>
    api.upload<SchoolEvent>('school_class/event_update/', { ...fields, images, delete_images: deleteImageIds.join(',') }),
  deleteEvent: (id: number) => api.post('school_class/event_softdelete/', { id }),
};
