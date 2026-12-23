import React from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FolderOpen,
  Info,
  Loader2,
  X,
} from 'lucide-react';
import type { ToastNotice } from '../../contexts/AppContext';

export const ToastBar: React.FC<{
  toast: ToastNotice | null;
  onClose: () => void;
}> = ({ toast, onClose }) => {
  if (!toast) return null;

  const tone =
    toast.type === 'success'
      ? 'bg-green-50 border-green-200 text-[#16A34A]'
      : toast.type === 'error'
        ? 'bg-red-50 border-red-200 text-[#DC2626]'
        : 'bg-blue-50 border-blue-200 text-[#2563EB]';

  const Icon =
    toast.type === 'success'
      ? CheckCircle2
      : toast.type === 'error'
        ? AlertCircle
        : Info;

  return (
    <div
      role="status"
      className={`fixed bottom-5 right-5 z-50 max-w-md flex items-start gap-3 px-4 py-3 rounded-xl border shadow-lg ${tone}`}
    >
      <Icon className="w-5 h-5 shrink-0 mt-0.5" />
      <p className="text-sm font-medium text-[#0F172A] flex-1">{toast.message}</p>
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup notifikasi"
        className="text-[#64748B] hover:text-[#0F172A]"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

export const LoadingState: React.FC<{ label?: string }> = ({
  label = 'Memuat data akreditasi...',
}) => (
  <div className="bg-white border border-[#E2E8F0] rounded-xl p-10 flex flex-col items-center justify-center text-center">
    <Loader2 className="w-7 h-7 text-[#2563EB] animate-spin mb-3" />
    <p className="text-sm font-medium text-[#0F172A]">{label}</p>
    <p className="text-xs text-[#64748B] mt-1">Mengambil data terbaru dari database.</p>
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ title, description, action }) => (
  <div className="bg-white border border-dashed border-[#CBD5E1] rounded-xl p-10 flex flex-col items-center justify-center text-center">
    <div className="w-11 h-11 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center text-[#64748B] mb-3">
      <FolderOpen className="w-5 h-5" />
    </div>
    <h3 className="text-sm font-semibold text-[#0F172A]">{title}</h3>
    <p className="text-xs text-[#64748B] max-w-md mt-1">{description}</p>
    {action ? <div className="mt-4">{action}</div> : null}
  </div>
);

export const ErrorAlert: React.FC<{ message: string; onRetry?: () => void }> = ({
  message,
  onRetry,
}) => (
  <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start justify-between gap-4">
    <div className="flex items-start gap-3">
      <AlertCircle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-semibold text-[#DC2626]">Terjadi Kesalahan</p>
        <p className="text-xs text-red-700 mt-0.5">{message}</p>
      </div>
    </div>
    {onRetry ? (
      <button
        type="button"
        onClick={onRetry}
        className="px-3 py-1.5 rounded-lg bg-white border border-red-200 text-xs font-medium text-[#DC2626] hover:bg-red-100 transition-colors shrink-0"
      >
        Coba Lagi
      </button>
    ) : null}
  </div>
);
