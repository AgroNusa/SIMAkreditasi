import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ROUTES, USER_ROLES } from '../constants/accreditation';
import { ProtectedRoute } from './ProtectedRoute';
import { AppShell } from '../components/layout/AppShell';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';
import { ManajemenPenggunaPage } from '../pages/ManajemenPenggunaPage';
import { ManajemenInstrumenPage } from '../pages/ManajemenInstrumenPage';
import { KriteriaIndikatorPage } from '../pages/KriteriaIndikatorPage';
import { ManajemenDokumenPage } from '../pages/ManajemenDokumenPage';
import { UploadDokumenPage } from '../pages/UploadDokumenPage';
import { PemeriksaanAwalPage } from '../pages/PemeriksaanAwalPage';
import { ValidasiAkhirPage } from '../pages/ValidasiAkhirPage';
import { MonitoringKelengkapanPage } from '../pages/MonitoringKelengkapanPage';
import { LaporanAkreditasiPage } from '../pages/LaporanAkreditasiPage';
import { AuditTrailPage } from '../pages/AuditTrailPage';

export const AppRoutes: React.FC = () => (
  <Routes>
    <Route path={ROUTES.LOGIN} element={<LoginPage />} />

    <Route
      element={
        <ProtectedRoute>
          <AppShell />
        </ProtectedRoute>
      }
    >
      <Route path="/" element={<Navigate to={ROUTES.DASHBOARD} replace />} />
      <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />
      <Route
        path={ROUTES.PENGGUNA}
        element={
          <ProtectedRoute allowedRoles={['Super Admin', 'Admin Prodi']}>
            <ManajemenPenggunaPage />
          </ProtectedRoute>
        }
      />
      <Route
        path={ROUTES.INSTRUMEN}
        element={
          <ProtectedRoute
            allowedRoles={['Super Admin', 'Admin Prodi', 'Tim Akreditasi', 'Viewer/Pimpinan']}
          >
            <ManajemenInstrumenPage />
          </ProtectedRoute>
        }
      />
      <Route
        path={ROUTES.KRITERIA}
        element={
          <ProtectedRoute allowedRoles={[...USER_ROLES]}>
            <KriteriaIndikatorPage />
          </ProtectedRoute>
        }
      />
      <Route
        path={ROUTES.DOKUMEN}
        element={
          <ProtectedRoute allowedRoles={[...USER_ROLES]}>
            <ManajemenDokumenPage />
          </ProtectedRoute>
        }
      />
      <Route
        path={ROUTES.UPLOAD_DOKUMEN}
        element={
          <ProtectedRoute
            allowedRoles={['Super Admin', 'Admin Prodi', 'Tim Akreditasi', 'Dosen/Staff']}
          >
            <UploadDokumenPage />
          </ProtectedRoute>
        }
      />
      <Route
        path={ROUTES.PEMERIKSAAN_AWAL}
        element={
          <ProtectedRoute allowedRoles={['Super Admin', 'Admin Prodi', 'Tim Akreditasi']}>
            <PemeriksaanAwalPage />
          </ProtectedRoute>
        }
      />
      <Route
        path={ROUTES.VALIDASI_AKHIR}
        element={
          <ProtectedRoute allowedRoles={['Super Admin', 'Admin Prodi']}>
            <ValidasiAkhirPage />
          </ProtectedRoute>
        }
      />
      <Route path={ROUTES.MONITORING} element={<MonitoringKelengkapanPage />} />
      <Route
        path={ROUTES.LAPORAN}
        element={
          <ProtectedRoute
            allowedRoles={['Super Admin', 'Admin Prodi', 'Tim Akreditasi', 'Viewer/Pimpinan']}
          >
            <LaporanAkreditasiPage />
          </ProtectedRoute>
        }
      />
      <Route
        path={ROUTES.AUDIT_TRAIL}
        element={
          <ProtectedRoute
            allowedRoles={['Super Admin', 'Admin Prodi', 'Tim Akreditasi', 'Viewer/Pimpinan']}
          >
            <AuditTrailPage />
          </ProtectedRoute>
        }
      />
    </Route>

    <Route path="*" element={<Navigate to={ROUTES.DASHBOARD} replace />} />
  </Routes>
);
