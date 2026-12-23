import { authFetch } from '../lib/firebase';
import type {
  AccountStatus,
  AccreditationDocument,
  AccreditationInstrument,
  AuditLog,
  Criterion,
  DocumentRequirement,
  FileType,
  InstrumentStatus,
  ManagedStaffUser,
  MandatoryType,
  UserProfile,
  UserRole,
} from '../types';

export interface WorkspaceResponse {
  isSeeded: boolean;
  instruments: AccreditationInstrument[];
  criteria: Criterion[];
  requirements: DocumentRequirement[];
  documents: AccreditationDocument[];
  auditLogs: AuditLog[];
  staffUsers: ManagedStaffUser[];
}

async function parseResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof (data as { error?: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Permintaan gagal (HTTP ${res.status}).`;
    throw new Error(message);
  }
  return data as T;
}

export async function fetchCurrentUserProfile(): Promise<UserProfile> {
  const res = await authFetch('/api/me');
  const data = await parseResponse<{ user: UserProfile }>(res);
  return data.user;
}

export async function fetchWorkspaceData(): Promise<WorkspaceResponse> {
  const res = await authFetch('/api/workspace');
  return parseResponse<WorkspaceResponse>(res);
}

export async function triggerWorkspaceSeed(): Promise<void> {
  const res = await authFetch('/api/workspace/seed', { method: 'POST' });
  await parseResponse(res);
}

export async function createStaffApi(input: {
  fullName: string;
  email: string;
  unit: string;
  role: UserRole;
}): Promise<void> {
  const res = await authFetch('/api/staff', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  await parseResponse(res);
}

export async function updateStaffApi(
  staffId: string,
  input: {
    fullName: string;
    email: string;
    unit: string;
    role: UserRole;
    status: AccountStatus;
  },
): Promise<void> {
  const res = await authFetch(`/api/staff/${encodeURIComponent(staffId)}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
  await parseResponse(res);
}

export async function createInstrumentApi(input: {
  code: string;
  name: string;
  year: string;
  description: string;
}): Promise<void> {
  const res = await authFetch('/api/instruments', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  await parseResponse(res);
}

export async function updateInstrumentApi(
  instrumentId: string,
  input: {
    code: string;
    name: string;
    year: string;
    status: InstrumentStatus;
    description: string;
  },
): Promise<void> {
  const res = await authFetch(`/api/instruments/${encodeURIComponent(instrumentId)}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
  await parseResponse(res);
}

export async function createCriterionApi(input: {
  instrumentId: string;
  code: string;
  name: string;
  order: number;
}): Promise<void> {
  const res = await authFetch('/api/criteria', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  await parseResponse(res);
}

export async function createRequirementApi(input: {
  instrumentId: string;
  criterionId: string;
  criterionCode: string;
  indicatorCode: string;
  indicatorTitle: string;
  title: string;
  mandatory: MandatoryType;
  period: string;
  picName: string;
}): Promise<void> {
  const res = await authFetch('/api/requirements', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  await parseResponse(res);
}

export async function updateRequirementApi(
  requirementId: string,
  input: {
    title: string;
    mandatory: MandatoryType;
    period: string;
    picName: string;
    indicatorCode: string;
    indicatorTitle: string;
  },
): Promise<void> {
  const res = await authFetch(`/api/requirements/${encodeURIComponent(requirementId)}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
  await parseResponse(res);
}

export async function uploadDocumentApi(input: {
  title: string;
  fileName: string;
  fileType: FileType;
  fileSizeKb: number;
  requirementId: string;
  period: string;
  picName: string;
  keywords: string;
  notes: string;
}): Promise<void> {
  const res = await authFetch('/api/documents', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  await parseResponse(res);
}

export async function updateDocumentMetadataApi(
  docId: string,
  input: { title: string; period: string; keywords: string; notes: string },
): Promise<void> {
  const res = await authFetch(`/api/documents/${encodeURIComponent(docId)}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
  await parseResponse(res);
}

export async function submitInitialReviewApi(
  docId: string,
  decision: 'Lulus Pemeriksaan Awal' | 'Perlu Revisi',
  reviewNote: string,
): Promise<void> {
  const res = await authFetch(`/api/documents/${encodeURIComponent(docId)}/initial-review`, {
    method: 'POST',
    body: JSON.stringify({ decision, reviewNote }),
  });
  await parseResponse(res);
}

export async function submitFinalValidationApi(
  docId: string,
  decision: 'Tervalidasi' | 'Perlu Revisi',
  validationNote: string,
): Promise<void> {
  const res = await authFetch(`/api/documents/${encodeURIComponent(docId)}/final-validation`, {
    method: 'POST',
    body: JSON.stringify({ decision, validationNote }),
  });
  await parseResponse(res);
}

export async function resubmitDocumentApi(docId: string, notes: string): Promise<void> {
  const res = await authFetch(`/api/documents/${encodeURIComponent(docId)}/resubmit`, {
    method: 'POST',
    body: JSON.stringify({ notes }),
  });
  await parseResponse(res);
}
