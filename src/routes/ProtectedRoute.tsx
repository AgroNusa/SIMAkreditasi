import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { ROUTES } from '../constants/accreditation';
import { LoadingState } from '../components/common/FeedbackBanner';
import type { UserRole } from '../types';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRoles,
  children,
}) => {
  const { authReady, firebaseUser, effectiveRole } = useApp();
  const location = useLocation();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="max-w-sm w-full">
          <LoadingState label="Memverifikasi sesi autentikasi..." />
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(effectiveRole)) {
    return (
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-10 text-center max-w-lg mx-auto my-8">
        <div className="w-12 h-12 rounded-xl bg-red-50 text-[#DC2626] flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-semibold text-[#0F172A]">Akses Halaman Dibatasi</h2>
        <p className="text-sm text-[#64748B] mt-2">
          Peran aktif Anda (<strong>{effectiveRole}</strong>) tidak memiliki hak akses untuk membuka modul ini sesuai matriks RBAC SIM Akreditasi.
        </p>
      </div>
    );
  }

  return <>{children}</>;
};
