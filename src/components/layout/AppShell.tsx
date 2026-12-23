import React, { useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BookOpen,
  Calendar,
  CheckSquare,
  ChevronDown,
  ClipboardCheck,
  FileText,
  FolderKanban,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  ShieldCheck,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../hooks/useApp';
import {
  NAV_ITEMS,
  ROUTE_TITLES,
  USER_ROLES,
  type NavItemConfig,
} from '../../constants/accreditation';
import { RoleBadge } from '../common/StatusBadge';
import { ErrorAlert, ToastBar } from '../common/FeedbackBanner';
import type { UserRole } from '../../types';

const NAV_ICONS: Record<string, React.ReactNode> = {
  dashboard: <LayoutDashboard className="w-4 h-4" />,
  monitoring: <Activity className="w-4 h-4" />,
  instrumen: <BookOpen className="w-4 h-4" />,
  kriteria: <FolderKanban className="w-4 h-4" />,
  dokumen: <FileText className="w-4 h-4" />,
  'upload-dokumen': <Upload className="w-4 h-4" />,
  'pemeriksaan-awal': <ClipboardCheck className="w-4 h-4" />,
  'validasi-akhir': <CheckSquare className="w-4 h-4" />,
  laporan: <BarChart3 className="w-4 h-4" />,
  pengguna: <Users className="w-4 h-4" />,
  'audit-trail': <History className="w-4 h-4" />,
};

export const AppShell: React.FC = () => {
  const location = useLocation();
  const {
    userProfile,
    effectiveRole,
    simulatedRole,
    setSimulatedRole,
    isActualAdmin,
    selectedPeriod,
    setSelectedPeriod,
    availablePeriods,
    documents,
    loadingData,
    dataError,
    toast,
    clearToast,
    refreshWorkspace,
    handleSignOut,
  } = useApp();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const stage1Count = useMemo(
    () =>
      documents.filter(
        (d) =>
          (selectedPeriod === 'ALL' || d.period === selectedPeriod) &&
          (d.status === 'Menunggu Pemeriksaan' || d.status === 'Perlu Revisi'),
      ).length,
    [documents, selectedPeriod],
  );

  const stage2Count = useMemo(
    () =>
      documents.filter(
        (d) =>
          (selectedPeriod === 'ALL' || d.period === selectedPeriod) &&
          d.status === 'Lulus Pemeriksaan Awal',
      ).length,
    [documents, selectedPeriod],
  );

  const visibleNavItems = useMemo(
    () => NAV_ITEMS.filter((item) => item.allowedRoles.includes(effectiveRole)),
    [effectiveRole],
  );

  const groupedNav = useMemo(() => {
    const groups: Record<string, NavItemConfig[]> = {};
    for (const item of visibleNavItems) {
      if (!groups[item.section]) groups[item.section] = [];
      groups[item.section].push(item);
    }
    return Object.entries(groups);
  }, [visibleNavItems]);

  const currentMeta = ROUTE_TITLES[location.pathname] ?? {
    title: 'SIM Akreditasi',
    breadcrumb: 'Program Studi Teknik Informatika',
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-[#E2E8F0]">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#E2E8F0] shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#2563EB] text-white flex items-center justify-center shadow-xs">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#0F172A] leading-tight">SIM Akreditasi</p>
            <p className="text-[11px] text-[#64748B] leading-tight">Prodi Teknik Informatika</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#64748B] hover:bg-slate-100"
          aria-label="Tutup menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groupedNav.map(([section, items]) => (
          <div key={section}>
            <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              {section}
            </p>
            <div className="space-y-1">
              {items.map((item) => {
                const badgeCount =
                  item.badgeKey === 'stage1'
                    ? stage1Count
                    : item.badgeKey === 'stage2'
                      ? stage2Count
                      : 0;
                return (
                  <NavLink
                    key={item.id}
                    to={item.path}
                    onClick={() => setMobileNavOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-blue-50 text-[#2563EB]'
                          : 'text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                      }`
                    }
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      {NAV_ICONS[item.id]}
                      <span className="truncate">{item.label}</span>
                    </span>
                    {badgeCount > 0 ? (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-[#D97706]">
                        {badgeCount}
                      </span>
                    ) : null}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-[#E2E8F0] bg-[#F8FAFC]">
        <div className="rounded-lg bg-white border border-[#E2E8F0] p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A]">
            <ShieldCheck className="w-4 h-4 text-[#2563EB]" />
            <span>Sistem Internal Prodi TI</span>
          </div>
          <p className="text-[11px] text-[#64748B] mt-1 leading-relaxed">
            Bukan aplikasi resmi LAM INFOKOM. Digunakan untuk persiapan dan verifikasi dokumen internal.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 sticky top-0 h-screen no-print">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative w-[272px] max-w-[85vw] h-full z-50">
            {renderSidebarContent()}
          </div>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-[#E2E8F0] sticky top-0 z-30 px-4 lg:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#64748B] hover:bg-slate-100"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#64748B] truncate">
                {currentMeta.breadcrumb}
              </p>
              <h1 className="text-base font-semibold text-[#0F172A] truncate">
                {currentMeta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Period Selector — Enforces Business Rule #8 */}
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
              <Calendar className="w-3.5 h-3.5 text-[#64748B]" />
              <label htmlFor="global-period-select" className="text-xs text-[#64748B]">
                Periode:
              </label>
              <select
                id="global-period-select"
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="text-xs font-semibold text-[#0F172A] bg-transparent focus:outline-none cursor-pointer"
              >
                {availablePeriods.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
                <option value="ALL">Semua Periode</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => void refreshWorkspace()}
              disabled={loadingData}
              title="Muat ulang data"
              className="p-2 rounded-lg border border-[#E2E8F0] text-[#64748B] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
            </button>

            {/* User Profile & Role Simulator Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className="flex items-center gap-2.5 pl-2 pr-2.5 py-1.5 rounded-lg border border-[#E2E8F0] hover:bg-[#F8FAFC] transition-colors"
              >
                <div className="w-7 h-7 rounded-lg bg-[#2563EB] text-white text-xs font-bold flex items-center justify-center">
                  {userProfile?.initials ?? 'TI'}
                </div>
                <div className="hidden md:block text-left">
                  <p className="text-xs font-semibold text-[#0F172A] leading-tight max-w-[140px] truncate">
                    {userProfile?.displayName ?? 'Pengguna'}
                  </p>
                  <p className="text-[11px] text-[#64748B] leading-tight">{effectiveRole}</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#64748B]" />
              </button>

              {profileMenuOpen ? (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setProfileMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-72 bg-white border border-[#E2E8F0] rounded-xl shadow-lg p-3 z-40">
                    <div className="pb-3 border-b border-[#E2E8F0]">
                      <p className="text-sm font-semibold text-[#0F172A] truncate">
                        {userProfile?.displayName}
                      </p>
                      <p className="text-xs text-[#64748B] truncate">{userProfile?.email}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <RoleBadge role={userProfile?.role ?? 'Viewer/Pimpinan'} />
                        {simulatedRole ? (
                          <span className="text-[11px] text-[#D97706] font-medium">
                            Pratinjau: {simulatedRole}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {isActualAdmin ? (
                      <div className="py-3 border-b border-[#E2E8F0]">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-2">
                          Pratinjau Antarmuka Peran
                        </p>
                        <select
                          value={simulatedRole ?? ''}
                          onChange={(e) => {
                            const val = e.target.value as UserRole | '';
                            setSimulatedRole(val === '' ? null : val);
                            setProfileMenuOpen(false);
                          }}
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]"
                        >
                          <option value="">Peran Asli ({userProfile?.role})</option>
                          {USER_ROLES.map((r) => (
                            <option key={r} value={r}>
                              Lihat sebagai: {r}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : null}

                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          void handleSignOut();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#DC2626] hover:bg-red-50 transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        Keluar dari SIM Akreditasi
                      </button>
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </header>

        {simulatedRole ? (
          <div className="bg-amber-50 border-b border-amber-200 px-4 lg:px-6 py-2 flex items-center justify-between gap-3 text-xs text-amber-900 no-print">
            <span>
              Mode pratinjau antarmuka aktif sebagai <strong>{simulatedRole}</strong>. Otorisasi backend tetap ditegakkan sesuai akun asli Anda.
            </span>
            <button
              type="button"
              onClick={() => setSimulatedRole(null)}
              className="font-semibold underline hover:text-amber-950 shrink-0"
            >
              Kembali ke peran asli
            </button>
          </div>
        ) : null}

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto space-y-5">
          {dataError ? (
            <ErrorAlert message={dataError} onRetry={() => void refreshWorkspace()} />
          ) : null}
          <Outlet />
        </main>
      </div>

      <ToastBar toast={toast} onClose={clearToast} />
    </div>
  );
};
