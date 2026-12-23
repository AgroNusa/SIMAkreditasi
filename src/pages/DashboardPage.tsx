import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Database,
  FileText,
  FolderKanban,
  Loader2,
  Upload,
} from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { ROUTES } from '../constants/accreditation';
import { calculateCompletenessMetrics, formatDateTimeID } from '../utils/completeness';
import { KpiCard } from '../components/dashboard/KpiCard';
import { AuditActionBadge, DocumentStatusBadge } from '../components/common/StatusBadge';
import { EmptyState, LoadingState } from '../components/common/FeedbackBanner';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    instruments,
    criteria,
    requirements,
    documents,
    auditLogs,
    selectedPeriod,
    isSeeded,
    isActualAdmin,
    seeding,
    loadingData,
    permissions,
    handleSeedDemoData,
  } = useApp();

  // Business Rule #12: Shared completeness calculation identical to Monitoring & Reports
  const metrics = useMemo(
    () => calculateCompletenessMetrics(criteria, requirements, documents, selectedPeriod),
    [criteria, requirements, documents, selectedPeriod],
  );

  const activeInstrument = useMemo(
    () => instruments.find((i) => i.status === 'Aktif') ?? instruments[0],
    [instruments],
  );

  const recentDocs = useMemo(
    () =>
      documents
        .filter((d) => selectedPeriod === 'ALL' || d.period === selectedPeriod)
        .slice(0, 6),
    [documents, selectedPeriod],
  );

  const recentLogs = useMemo(() => auditLogs.slice(0, 5), [auditLogs]);

  if (loadingData && instruments.length === 0) {
    return <LoadingState label="Memuat ringkasan dashboard akreditasi..." />;
  }

  return (
    <div className="space-y-6">
      {/* Seed Starter Banner when database is empty */}
      {!isSeeded && instruments.length === 0 && isActualAdmin ? (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#0F172A]">
                Database PostgreSQL Masih Kosong
              </h2>
              <p className="text-xs text-[#475569] mt-0.5">
                Muat contoh instrumen IAPS 2.1 LAM INFOKOM, kriteria inti, daftar staf prodi, dan
                dokumen awal untuk memulai simulasi alur akreditasi.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleSeedDemoData()}
            disabled={seeding}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors disabled:opacity-60 shrink-0 cursor-pointer"
          >
            {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
            <span>{seeding ? 'Memuat Data Contoh...' : 'Muat Data Contoh Akreditasi'}</span>
          </button>
        </div>
      ) : null}

      {/* Header Strip */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#64748B]">
            Instrumen Aktif · Periode{' '}
            <span className="font-semibold text-[#0F172A]">
              {selectedPeriod === 'ALL' ? 'Semua Periode' : selectedPeriod}
            </span>
          </p>
          <h2 className="text-lg font-bold text-[#0F172A] mt-0.5">
            {activeInstrument
              ? `${activeInstrument.name} (${activeInstrument.code})`
              : 'Belum Ada Instrumen Aktif'}
          </h2>
          <p className="text-xs text-[#64748B] mt-1">
            {activeInstrument?.description ??
              'Tambahkan versi instrumen akreditasi LAM INFOKOM pada menu Manajemen Instrumen.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {permissions.canUploadDocuments ? (
            <button
              type="button"
              onClick={() => navigate(ROUTES.UPLOAD_DOKUMEN)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Dokumen</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => navigate(ROUTES.MONITORING)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#0F172A] text-xs font-semibold transition-colors cursor-pointer"
          >
            <span>Monitoring Kelengkapan</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Kelengkapan Tervalidasi"
          value={`${metrics.overallPercentage}%`}
          sublabel={`${metrics.validatedCount} dari ${metrics.totalRequirements} kebutuhan terpenuhi`}
          icon={<CheckCircle2 className="w-5 h-5" />}
          tone="success"
          onClick={() => navigate(ROUTES.MONITORING)}
        />
        <KpiCard
          label="Menunggu Pemeriksaan Awal"
          value={metrics.waitingReviewCount}
          sublabel="Antrean Tahap 1 — Tim Akreditasi"
          icon={<Clock className="w-5 h-5" />}
          tone="warning"
          onClick={() =>
            permissions.canInitialReview
              ? navigate(ROUTES.PEMERIKSAAN_AWAL)
              : navigate(ROUTES.DOKUMEN)
          }
        />
        <KpiCard
          label="Siap Validasi Akhir"
          value={metrics.stage1PassedCount}
          sublabel="Lulus Tahap 1 — Antrean Admin Prodi"
          icon={<ClipboardCheck className="w-5 h-5" />}
          tone="primary"
          onClick={() =>
            permissions.canFinalValidate
              ? navigate(ROUTES.VALIDASI_AKHIR)
              : navigate(ROUTES.DOKUMEN)
          }
        />
        <KpiCard
          label="Perlu Revisi / Belum Tersedia"
          value={metrics.revisionCount + metrics.missingCount}
          sublabel={`${metrics.revisionCount} revisi · ${metrics.missingCount} belum diunggah`}
          icon={<AlertCircle className="w-5 h-5" />}
          tone="danger"
          onClick={() => navigate(ROUTES.MONITORING)}
        />
      </div>

      {/* Progress per Criterion + Recent Audit */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="xl:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A]">
                Progres Kelengkapan per Kriteria
              </h3>
              <p className="text-xs text-[#64748B]">
                Hanya dokumen berstatus Tervalidasi pada periode terpilih yang dihitung lengkap.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(ROUTES.KRITERIA)}
              className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
            >
              Kelola Kriteria
            </button>
          </div>

          {metrics.byCriterion.length === 0 ? (
            <EmptyState
              title="Belum Ada Kriteria Akreditasi"
              description="Muat data contoh atau tambahkan kriteria pada modul Kriteria dan Indikator."
            />
          ) : (
            <div className="space-y-4">
              {metrics.byCriterion.map((row) => (
                <div key={row.criterionId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-[#0F172A] font-mono font-semibold shrink-0">
                        {row.criterionCode}
                      </span>
                      <span className="font-medium text-[#0F172A] truncate">
                        {row.criterionName}
                      </span>
                    </div>
                    <span className="font-semibold text-[#0F172A] tabular-nums shrink-0">
                      {row.validatedCount}/{row.totalRequirements} ({row.percentage}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        row.percentage >= 80
                          ? 'bg-[#16A34A]'
                          : row.percentage >= 40
                            ? 'bg-[#2563EB]'
                            : 'bg-[#D97706]'
                      }`}
                      style={{ width: `${row.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="xl:col-span-5 bg-white border border-[#E2E8F0] rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A]">Aktivitas Terbaru</h3>
              <p className="text-xs text-[#64748B]">Ringkasan jejak audit sistem terkini.</p>
            </div>
            {permissions.canViewAuditTrail ? (
              <button
                type="button"
                onClick={() => navigate(ROUTES.AUDIT_TRAIL)}
                className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
              >
                Lihat Semua
              </button>
            ) : null}
          </div>

          {recentLogs.length === 0 ? (
            <EmptyState
              title="Belum Ada Aktivitas Tercatat"
              description="Aktivitas unggah dokumen, pemeriksaan awal, dan validasi akan tampil di sini."
            />
          ) : (
            <div className="space-y-3">
              {recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <AuditActionBadge action={log.actionType} />
                    <span className="text-[11px] text-[#64748B] font-mono">
                      {formatDateTimeID(log.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-[#0F172A]">{log.targetName}</p>
                  <p className="text-xs text-[#64748B] line-clamp-2">{log.description}</p>
                  <p className="text-[11px] text-[#64748B]">
                    Oleh <strong className="text-[#334155]">{log.actorName}</strong> ({log.actorRole})
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Recent Documents Table */}
      <section className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#2563EB]" />
            <h3 className="text-sm font-semibold text-[#0F172A]">Dokumen Akreditasi Terbaru</h3>
          </div>
          <button
            type="button"
            onClick={() => navigate(ROUTES.DOKUMEN)}
            className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
          >
            Buka Repositori
          </button>
        </div>

        {recentDocs.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Belum Ada Dokumen pada Periode Ini"
              description="Unggah dokumen pendukung pertama untuk mulai melengkapi kebutuhan indikator."
              action={
                permissions.canUploadDocuments ? (
                  <button
                    type="button"
                    onClick={() => navigate(ROUTES.UPLOAD_DOKUMEN)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    Upload Dokumen Sekarang
                  </button>
                ) : null
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="px-5 py-3">Dokumen</th>
                  <th className="px-4 py-3">Kriteria / Indikator</th>
                  <th className="px-4 py-3">Periode</th>
                  <th className="px-4 py-3">PIC</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {recentDocs.map((docItem) => (
                  <tr key={docItem.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#0F172A]">{docItem.title}</p>
                      <p className="text-xs text-[#64748B] font-mono">{docItem.fileName}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#334155]">
                        <FolderKanban className="w-3.5 h-3.5 text-[#64748B]" />
                        {docItem.criterionCode} · {docItem.indicatorCode}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-mono text-[#334155]">
                      {docItem.period}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#334155]">{docItem.picName}</td>
                    <td className="px-4 py-3.5">
                      <DocumentStatusBadge status={docItem.status} isLocked={docItem.isLocked} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
