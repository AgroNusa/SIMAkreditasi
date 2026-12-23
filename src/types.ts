export type UserRole =
  | 'Super Admin'
  | 'Admin Prodi'
  | 'Tim Akreditasi'
  | 'Dosen/Staff'
  | 'Viewer/Pimpinan';

export type AccountStatus = 'Aktif' | 'Nonaktif';

export type InstrumentStatus = 'Aktif' | 'Arsip';

export type MandatoryType = 'Wajib' | 'Opsional';

export type FileType = 'PDF' | 'DOCX' | 'XLSX';

export type DocumentStatus =
  | 'Belum Tersedia'
  | 'Menunggu Pemeriksaan'
  | 'Perlu Revisi'
  | 'Lulus Pemeriksaan Awal'
  | 'Tervalidasi';

export type AuditActionType =
  | 'Validasi Akhir'
  | 'Pemeriksaan Awal'
  | 'Unggah Dokumen'
  | 'Minta Revisi'
  | 'Kelola Pengguna'
  | 'Pembaruan Metadata'
  | 'Kelola Instrumen';

export interface UserProfile {
  id?: number;
  uid: string;
  email: string;
  displayName: string;
  initials: string;
  unit: string;
  role: UserRole;
  status: AccountStatus;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface ManagedStaffUser {
  id: string;
  fullName: string;
  email: string;
  unit: string;
  role: UserRole;
  status: AccountStatus;
  ownerUid?: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface AccreditationInstrument {
  id: string;
  code: string;
  name: string;
  year: string;
  status: InstrumentStatus;
  description: string;
  ownerUid?: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface Criterion {
  id: string;
  instrumentId: string;
  code: string;
  name: string;
  order: number;
  ownerUid?: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface DocumentRequirement {
  id: string;
  instrumentId: string;
  criterionId: string;
  criterionCode: string;
  indicatorCode: string;
  indicatorTitle: string;
  title: string;
  mandatory: MandatoryType;
  period: string;
  picName: string;
  status: DocumentStatus;
  ownerUid?: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface AccreditationDocument {
  id: string;
  title: string;
  fileName: string;
  fileType: FileType;
  fileSizeKb: number;
  instrumentId: string;
  criterionId: string;
  criterionCode: string;
  indicatorCode: string;
  requirementId: string;
  period: string;
  picName: string;
  keywords: string;
  notes: string;
  status: DocumentStatus;
  isLocked: boolean;
  initialReviewerName: string;
  initialReviewNote: string;
  initialReviewedAt: string;
  finalValidatorName: string;
  finalValidationNote: string;
  finalValidatedAt: string;
  uploadedByUid: string;
  uploadedByName: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorName: string;
  actorRole: UserRole;
  actionType: AuditActionType;
  targetName: string;
  description: string;
  dateStr: string;
  createdAt?: string | Date;
}
