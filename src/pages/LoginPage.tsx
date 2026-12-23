import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { ROUTES } from '../constants/accreditation';

export const LoginPage: React.FC = () => {
  const { authReady, firebaseUser, authError, handleSignIn } = useApp();
  const [signingIn, setSigningIn] = useState(false);

  if (authReady && firebaseUser) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  const onLoginClick = async () => {
    setSigningIn(true);
    try {
      await handleSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-between p-6">
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between py-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#2563EB] text-white flex items-center justify-center">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#0F172A]">SIM Akreditasi</p>
            <p className="text-xs text-[#64748B]">Program Studi Teknik Informatika</p>
          </div>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] bg-white border border-[#E2E8F0] px-3 py-1.5 rounded-lg">
          <Lock className="w-3.5 h-3.5 text-[#2563EB]" />
          Portal Internal Terproteksi
        </span>
      </div>

      <main className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center my-8">
        <div className="lg:col-span-6 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-blue-50 border border-blue-200 text-[#2563EB] text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" />
            <span>Persiapan Akreditasi LAM INFOKOM</span>
          </div>
          <h1 className="text-3xl lg:text-4xl font-bold text-[#0F172A] tracking-tight leading-tight">
            Sistem Informasi Manajemen Akreditasi Program Studi Teknik Informatika
          </h1>
          <p className="text-sm text-[#64748B] leading-relaxed">
            Kelola instrumen IAPS LAM INFOKOM, kriteria dan indikator, unggah bukti pendukung,
            verifikasi dua tahap oleh Tim Akreditasi dan Admin Prodi, hingga laporan kesiapan
            akreditasi secara terstruktur.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {[
              'Verifikasi 2 tahap terstruktur',
              'Hak akses berbasis 5 peran resmi',
              'Pemantauan kelengkapan per periode',
              'Jejak audit aktivitas permanen',
            ].map((item) => (
              <div
                key={item}
                className="flex items-center gap-2 text-xs font-medium text-[#334155] bg-white border border-[#E2E8F0] rounded-lg px-3 py-2.5"
              >
                <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl p-8 shadow-sm max-w-md mx-auto">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-[#0F172A]">Masuk ke SIM Akreditasi</h2>
              <p className="text-xs text-[#64748B] mt-1">
                Gunakan akun institusi/Google terverifikasi Anda untuk mengakses ruang kerja akreditasi.
              </p>
            </div>

            {authError ? (
              <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-[#DC2626]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => void onLoginClick()}
              disabled={signingIn || !authReady}
              className="w-full h-11 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {signingIn || !authReady ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memverifikasi Sesi...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Masuk dengan Akun Google Institusi</span>
                </>
              )}
            </button>

            <div className="mt-6 pt-5 border-t border-[#E2E8F0] space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                Peran Standar Sistem
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Super Admin',
                  'Admin Prodi',
                  'Tim Akreditasi',
                  'Dosen/Staff',
                  'Viewer/Pimpinan',
                ].map((r) => (
                  <span
                    key={r}
                    className="px-2 py-0.5 rounded bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] text-[#475569] font-medium"
                  >
                    {r}
                  </span>
                ))}
              </div>
              <p className="text-[11px] text-[#64748B] leading-relaxed pt-1">
                Catatan: Aplikasi ini merupakan sistem manajemen internal Program Studi Teknik
                Informatika, bukan aplikasi resmi LAM INFOKOM dan tidak menggantikan proses
                asesmen resmi.
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="max-w-6xl w-full mx-auto py-3 border-t border-[#E2E8F0] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B]">
        <span>© {new Date().getFullYear()} SIM Akreditasi — Program Studi Teknik Informatika</span>
        <span>Standar Instrumen IAPS LAM INFOKOM</span>
      </footer>
    </div>
  );
};
