import type { DocumentStatus, UserRole } from '../types';

export const USER_ROLES: readonly UserRole[] = [
  'Super Admin',
  'Admin Prodi',
  'Tim Akreditasi',
  'Dosen/Staff',
  'Viewer/Pimpinan',
];

export const DOCUMENT_STATUSES: readonly DocumentStatus[] = [
  'Belum Tersedia',
  'Menunggu Pemeriksaan',
  'Perlu Revisi',
  'Lulus Pemeriksaan Awal',
  'Tervalidasi',
];

export const ROUTES = {
  LOGIN: '/login',
  DASHBOARD: '/dashboard',
  PENGGUNA: '/pengguna',
  INSTRUMEN: '/instrumen',
  KRITERIA: '/kriteria',
  DOKUMEN: '/dokumen',
  UPLOAD_DOKUMEN: '/dokumen/unggah',
  PEMERIKSAAN_AWAL: '/pemeriksaan-awal',
  VALIDASI_AKHIR: '/validasi-akhir',
  MONITORING: '/monitoring',
  LAPORAN: '/laporan',
  AUDIT_TRAIL: '/audit-trail',
} as const;

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES];

export interface RolePermissions {
  canManageUsers: boolean;
  canManageInstruments: boolean;
  canUploadDocuments: boolean;
  canEditDocuments: boolean;
  canInitialReview: boolean;
  canFinalValidate: boolean;
  canViewAuditTrail: boolean;
  canExportReports: boolean;
}

export const ROLE_PERMISSIONS: Record<UserRole, RolePermissions> = {
  'Super Admin': {
    canManageUsers: true,
    canManageInstruments: true,
    canUploadDocuments: true,
    canEditDocuments: true,
    canInitialReview: true,
    canFinalValidate: true,
    canViewAuditTrail: true,
    canExportReports: true,
  },
  'Admin Prodi': {
    canManageUsers: true,
    canManageInstruments: true,
    canUploadDocuments: true,
    canEditDocuments: true,
    canInitialReview: true,
    canFinalValidate: true,
    canViewAuditTrail: true,
    canExportReports: true,
  },
  'Tim Akreditasi': {
    canManageUsers: false,
    canManageInstruments: false,
    canUploadDocuments: true,
    canEditDocuments: true,
    canInitialReview: true,
    canFinalValidate: false,
    canViewAuditTrail: true,
    canExportReports: true,
  },
  'Dosen/Staff': {
    canManageUsers: false,
    canManageInstruments: false,
    canUploadDocuments: true,
    canEditDocuments: true,
    canInitialReview: false,
    canFinalValidate: false,
    canViewAuditTrail: false,
    canExportReports: false,
  },
  'Viewer/Pimpinan': {
    canManageUsers: false,
    canManageInstruments: false,
    canUploadDocuments: false,
    canEditDocuments: false,
    canInitialReview: false,
    canFinalValidate: false,
    canViewAuditTrail: true,
    canExportReports: true,
  },
};

export interface NavItemConfig {
  id: string;
  path: RoutePath;
  label: string;
  section: 'Utama' | 'Instrumen & Dokumen' | 'Verifikasi & Validasi' | 'Pelaporan & Audit';
  allowedRoles: UserRole[];
  badgeKey?: 'stage1' | 'stage2';
}

export const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'dashboard',
    path: ROUTES.DASHBOARD,
    label: 'Dashboard Akreditasi',
    section: 'Utama',
    allowedRoles: [...USER_ROLES],
  },
  {
    id: 'monitoring',
    path: ROUTES.MONITORING,
    label: 'Monitoring Kelengkapan',
    section: 'Utama',
    allowedRoles: [...USER_ROLES],
  },
  {
    id: 'instrumen',
    path: ROUTES.INSTRUMEN,
    label: 'Manajemen Instrumen',
    section: 'Instrumen & Dokumen',
    allowedRoles: ['Super Admin', 'Admin Prodi', 'Tim Akreditasi', 'Viewer/Pimpinan'],
  },
  {
    id: 'kriteria',
    path: ROUTES.KRITERIA,
    label: 'Kriteria & Indikator',
    section: 'Instrumen & Dokumen',
    allowedRoles: [...USER_ROLES],
  },
  {
    id: 'dokumen',
    path: ROUTES.DOKUMEN,
    label: 'Manajemen Dokumen',
    section: 'Instrumen & Dokumen',
    allowedRoles: [...USER_ROLES],
  },
  {
    id: 'upload-dokumen',
    path: ROUTES.UPLOAD_DOKUMEN,
    label: 'Upload Dokumen',
    section: 'Instrumen & Dokumen',
    allowedRoles: ['Super Admin', 'Admin Prodi', 'Tim Akreditasi', 'Dosen/Staff'],
  },
  {
    id: 'pemeriksaan-awal',
    path: ROUTES.PEMERIKSAAN_AWAL,
    label: 'Pemeriksaan Awal',
    section: 'Verifikasi & Validasi',
    allowedRoles: ['Super Admin', 'Admin Prodi', 'Tim Akreditasi'],
    badgeKey: 'stage1',
  },
  {
    id: 'validasi-akhir',
    path: ROUTES.VALIDASI_AKHIR,
    label: 'Validasi Akhir',
    section: 'Verifikasi & Validasi',
    allowedRoles: ['Super Admin', 'Admin Prodi'],
    badgeKey: 'stage2',
  },
  {
    id: 'laporan',
    path: ROUTES.LAPORAN,
    label: 'Laporan Akreditasi',
    section: 'Pelaporan & Audit',
    allowedRoles: ['Super Admin', 'Admin Prodi', 'Tim Akreditasi', 'Viewer/Pimpinan'],
  },
  {
    id: 'pengguna',
    path: ROUTES.PENGGUNA,
    label: 'Manajemen Pengguna',
    section: 'Pelaporan & Audit',
    allowedRoles: ['Super Admin', 'Admin Prodi'],
  },
  {
    id: 'audit-trail',
    path: ROUTES.AUDIT_TRAIL,
    label: 'Audit Trail',
    section: 'Pelaporan & Audit',
    allowedRoles: ['Super Admin', 'Admin Prodi', 'Tim Akreditasi', 'Viewer/Pimpinan'],
  },
];

export const ROUTE_TITLES: Record<string, { title: string; breadcrumb: string }> = {
  [ROUTES.DASHBOARD]: { title: 'Dashboard Akreditasi', breadcrumb: 'Utama / Dashboard' },
  [ROUTES.PENGGUNA]: { title: 'Manajemen Pengguna', breadcrumb: 'Administrasi / Pengguna' },
  [ROUTES.INSTRUMEN]: { title: 'Manajemen Instrumen', breadcrumb: 'Instrumen / Versi LAM INFOKOM' },
  [ROUTES.KRITERIA]: { title: 'Kriteria dan Indikator', breadcrumb: 'Instrumen / Kriteria & Indikator' },
  [ROUTES.DOKUMEN]: { title: 'Manajemen Dokumen', breadcrumb: 'Repositori / Dokumen Akreditasi' },
  [ROUTES.UPLOAD_DOKUMEN]: { title: 'Upload Dokumen', breadcrumb: 'Repositori / Upload Dokumen' },
  [ROUTES.PEMERIKSAAN_AWAL]: { title: 'Pemeriksaan Awal', breadcrumb: 'Verifikasi / Tahap 1 (Tim Akreditasi)' },
  [ROUTES.VALIDASI_AKHIR]: { title: 'Validasi Akhir', breadcrumb: 'Verifikasi / Tahap 2 (Admin Prodi)' },
  [ROUTES.MONITORING]: { title: 'Monitoring Kelengkapan', breadcrumb: 'Utama / Monitoring Kelengkapan' },
  [ROUTES.LAPORAN]: { title: 'Laporan Akreditasi', breadcrumb: 'Pelaporan / Laporan Progres' },
  [ROUTES.AUDIT_TRAIL]: { title: 'Audit Trail', breadcrumb: 'Pelaporan / Jejak Audit' },
};
