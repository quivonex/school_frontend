/** DPDP endpoints of the accounts app (batch 7 of the backend). */
import { api } from './client';
import type { ConsentGivenBy, ConsentPurpose, ConsentStatus, ErasureRequest, MyData } from './types';

export interface ConsentPayload {
  purpose: ConsentPurpose;
  granted: boolean;
  given_by?: ConsentGivenBy;
  guardian_name?: string;
}

export const privacyApi = {
  /** GET auth/consent/ */
  consent: () => api.get<ConsentStatus>('auth/consent/'),
  /** POST auth/consent/ -> 201 with the updated status. Students: given_by PARENT/GUARDIAN + name. */
  saveConsent: (payload: ConsentPayload) => api.post<ConsentStatus>('auth/consent/', payload),
  /** GET auth/my-data/: everything stored about the user (not masked). */
  myData: () => api.get<MyData>('auth/my-data/'),
  /** POST auth/data-deletion/ {reason}: 201 new request, 200 when one is already pending. */
  requestDeletion: (reason: string) => api.post<ErasureRequest>('auth/data-deletion/', { reason }),
  /** GET auth/data-deletion/requests/?status=pending|rejected|completed (admin: own school; super admin: all). */
  deletionRequests: async (status?: 'pending' | 'rejected' | 'completed') =>
    (await api.get<ErasureRequest[]>('auth/data-deletion/requests/', { params: status ? { status } : undefined })).data ?? [],
  /** POST auth/data-deletion/process/ {id, action, note}. Approve erases the personal data and disables the login. */
  processDeletion: (id: number, action: 'approve' | 'reject', note: string) =>
    api.post<ErasureRequest>('auth/data-deletion/process/', { id, action, note }),
};
