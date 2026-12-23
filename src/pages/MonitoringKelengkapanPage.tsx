import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, AlertCircle, CheckCircle2, Clock, Upload } from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { DOCUMENT_STATUSES, ROUTES } from '../constants/accreditation';
import { calculateCompletenessMetrics } from '../utils/completeness';
import { KpiCard } from '../components/dashboard/KpiCard';
import { DocumentStatusBadge, MandatoryBadge } from '../components/common/StatusBadge';
import { EmptyState, LoadingState } from '../components/common/FeedbackBanner';

export const MonitoringKelengkapanPage: React.FC = () => {
  const navigate = useNavigate();
  const { criteria, requirements, documents, selectedPeriod, permissions, loadingData } = useApp();

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [criterionFilter, setCriterionFilter] = useState<string>('ALL');

  // Business Rule #12: Exact same calculation as Dashboard & Reports
  const metrics = useMemo(
    () => calculateCompletenessMetrics(criteria, requirements, documents, selectedPeriod),
    [criteria, requirements, documents, selectedPeriod],
  );

  const rows = useMemo(() => {
    const periodReqs =
      selectedPeriod === 'ALL'
        ? requirements
        : requirements.filter((r) => r.period === selectedPeriod);

    return periodReqs.filter((r) => {
      const st = metrics.requirementStatusMap[r.id] ?? 'Belum Tersedia';
      const matchStatus = statusFilter === 'ALL' || st === statusFilter;
      const matchCrit = criterionFilter === 'ALL' || r.criterionId === criterionFilter;
      return matchStatus && matchCrit;
    });
  }, [requirements, selectedPeriod, metrics.requirementStatusMap, statusFilter, criterionFilter]);

  if (loadingData && requirements.length === 0) {
    return <LoadingState label="Menghitung kelengkapan dokumen..." />;
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
        <h2 className="text-base font-bold text-[#0F172A]">
          Monitoring Kelengkapan Dokumen — Periode{' '}
          {selectedPeriod === 'ALL' ? 'Semua Periode' : selectedPeriod}
        </h2>
        <p className="text-xs text-[#64748B] mt-0.5">
          Pemantauan real-time status pemenuhan setiap kebutuhan indikator. Dokumen berstatus{' '}
          <strong>Perlu Revisi</strong> atau berbeda periode tidak dihitung sebagai bukti
          tervalidasi.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Persentase Kelengkapan"
          value={`${metrics.overallPercentage}%`}
          sublabel={`${metrics.validatedCount}/${metrics.totalRequirements} tervalidasi`}
          icon={<Activity className="w-5 h-5" />}
          tone="primary"
        />
        <KpiCard
          label="Tervalidasi & Dikunci"
          value={metrics.validatedCount}
          sublabel="Bukti resmi siap asesmen"
          icon={<CheckCircle2 className="w-5 h-5" />}
          tone="success"
        />
        <KpiCard
          label="Dalam Proses Verifikasi"
          value={metrics.waitingReviewCount + metrics.stage1PassedCount}
          sublabel={`${metrics.waitingReviewCount} tahap 1 · ${metrics.stage1PassedCount} tahap 2`}
          icon={<Clock className="w-5 h-5" />}
          tone="warning"
        />
        <KpiCard
          label="Kesenjangan (Gap)"
          value={metrics.missingCount + metrics.revisionCount}
          sublabel={`${metrics.missingCount} belum tersedia · ${metrics.revisionCount} revisi`}
          icon={<AlertCircle className="w-5 h-5" />}
          tone="danger"
        />
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col sm:flex-row gap-3">
        <select
          value={criterionFilter}
          onChange={(e) => setCriterionFilter(e.target.value)}
          className="px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] bg-white"
        >
          <option value="ALL">Semua Kriteria</option>
          {criteria.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} — {c.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] bg-white"
        >
          <option value="ALL">Semua Status</option>
          {DOCUMENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Monitoring Matrix */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
        {rows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Tidak Ada Data Kelengkapan"
              description="Sesuaikan filter kriteria, status, atau periode pada bagian atas halaman."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="px-5 py-3">Kriteria / Indikator</th>
                  <th className="px-4 py-3">Kebutuhan Dokumen</th>
                  <th className="px-4 py-3">Sifat</th>
                  <th className="px-4 py-3">PIC</th>
                  <th className="px-4 py-3">Status Pemenuhan</th>
                  <th className="px-5 py-3 text-right">Tindak Lanjut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {rows.map((req) => {
                  const status = metrics.requirementStatusMap[req.id] ?? 'Belum Tersedia';
                  return (
                    <tr key={req.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-5 py-3.5">
                        <p className="font-mono text-xs font-semibold text-[#0F172A]">
                          {req.criterionCode} · {req.indicatorCode}
                        </p>
                        <p className="text-xs text-[#64748B] max-w-xs truncate">
                          {req.indicatorTitle}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#0F172A]">{req.title}</td>
                      <td className="px-4 py-3.5">
                        <MandatoryBadge mandatory={req.mandatory} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#334155]">{req.picName}</td>
                      <td className="px-4 py-3.5">
                        <DocumentStatusBadge
                          status={status}
                          isLocked={status === 'Tervalidasi'}
                        />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {status === 'Belum Tersedia' && permissions.canUploadDocuments ? (
                          <button
                            type="button"
                            onClick={() =>
                              navigate(ROUTES.UPLOAD_DOKUMEN, {
                                state: { requirementId: req.id },
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>Unggah Bukti</span>
                          </button>
                        ) : (
                          <span className="text-xs text-[#64748B]">
                            {status === 'Tervalidasi' ? 'Lengkap' : 'Dalam proses'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
