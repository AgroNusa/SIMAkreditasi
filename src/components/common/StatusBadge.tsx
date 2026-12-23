import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileSearch,
  Lock,
  MinusCircle,
} from 'lucide-react';
import type {
  AccountStatus,
  AuditActionType,
  DocumentStatus,
  InstrumentStatus,
  MandatoryType,
  UserRole,
} from '../../types';

export const DocumentStatusBadge: React.FC<{
  status: DocumentStatus;
  isLocked?: boolean;
}> = ({ status, isLocked }) => {
  const styles: Record<DocumentStatus, { cls: string; icon: React.ReactNode }> = {
    Tervalidasi: {
      cls: 'bg-green-50 text-[#16A34A] border-green-200',
      icon: isLocked ? <Lock className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />,
    },
    'Lulus Pemeriksaan Awal': {
      cls: 'bg-blue-50 text-[#2563EB] border-blue-200',
      icon: <FileSearch className="w-3.5 h-3.5" />,
    },
    'Menunggu Pemeriksaan': {
      cls: 'bg-amber-50 text-[#D97706] border-amber-200',
      icon: <Clock className="w-3.5 h-3.5" />,
    },
    'Perlu Revisi': {
      cls: 'bg-red-50 text-[#DC2626] border-red-200',
      icon: <AlertCircle className="w-3.5 h-3.5" />,
    },
    'Belum Tersedia': {
      cls: 'bg-slate-100 text-[#64748B] border-[#E2E8F0]',
      icon: <MinusCircle className="w-3.5 h-3.5" />,
    },
  };

  const config = styles[status] ?? styles['Belum Tersedia'];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap ${config.cls}`}
    >
      {config.icon}
      <span>{status}</span>
    </span>
  );
};

export const RoleBadge: React.FC<{ role: UserRole }> = ({ role }) => {
  const map: Record<UserRole, string> = {
    'Super Admin': 'bg-slate-900 text-white border-slate-900',
    'Admin Prodi': 'bg-blue-50 text-[#2563EB] border-blue-200',
    'Tim Akreditasi': 'bg-emerald-50 text-[#16A34A] border-emerald-200',
    'Dosen/Staff': 'bg-amber-50 text-[#D97706] border-amber-200',
    'Viewer/Pimpinan': 'bg-slate-100 text-[#475569] border-[#E2E8F0]',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-xs font-medium whitespace-nowrap ${
        map[role] ?? map['Viewer/Pimpinan']
      }`}
    >
      {role}
    </span>
  );
};

export const AccountStatusBadge: React.FC<{ status: AccountStatus }> = ({ status }) => (
  <span
    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-medium ${
      status === 'Aktif'
        ? 'bg-green-50 text-[#16A34A] border-green-200'
        : 'bg-slate-100 text-[#64748B] border-[#E2E8F0]'
    }`}
  >
    <span
      className={`w-1.5 h-1.5 rounded-full ${
        status === 'Aktif' ? 'bg-[#16A34A]' : 'bg-[#64748B]'
      }`}
    />
    {status}
  </span>
);

export const InstrumentStatusBadge: React.FC<{ status: InstrumentStatus }> = ({ status }) => (
  <span
    className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-xs font-medium ${
      status === 'Aktif'
        ? 'bg-green-50 text-[#16A34A] border-green-200'
        : 'bg-slate-100 text-[#64748B] border-[#E2E8F0]'
    }`}
  >
    {status}
  </span>
);

export const MandatoryBadge: React.FC<{ mandatory: MandatoryType }> = ({ mandatory }) => (
  <span
    className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${
      mandatory === 'Wajib'
        ? 'bg-blue-50 text-[#2563EB] border-blue-200'
        : 'bg-slate-50 text-[#64748B] border-[#E2E8F0]'
    }`}
  >
    {mandatory}
  </span>
);

export const AuditActionBadge: React.FC<{ action: AuditActionType }> = ({ action }) => {
  const styles: Record<AuditActionType, string> = {
    'Validasi Akhir': 'bg-green-50 text-[#16A34A] border-green-200',
    'Pemeriksaan Awal': 'bg-blue-50 text-[#2563EB] border-blue-200',
    'Unggah Dokumen': 'bg-sky-50 text-sky-700 border-sky-200',
    'Minta Revisi': 'bg-red-50 text-[#DC2626] border-red-200',
    'Kelola Pengguna': 'bg-slate-100 text-[#0F172A] border-[#E2E8F0]',
    'Pembaruan Metadata': 'bg-amber-50 text-[#D97706] border-amber-200',
    'Kelola Instrumen': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-xs font-medium whitespace-nowrap ${
        styles[action] ?? 'bg-slate-100 text-[#475569] border-[#E2E8F0]'
      }`}
    >
      {action}
    </span>
  );
};
