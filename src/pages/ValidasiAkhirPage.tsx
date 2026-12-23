import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckSquare,
  FileText,
  Loader2,
  Lock,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { submitFinalValidationApi } from '../services/apiService';
import { formatFileSize } from '../utils/completeness';
import { DocumentStatusBadge } from '../components/common/StatusBadge';
import { WorkflowSteps } from '../components/validation/WorkflowSteps';
import { EmptyState, LoadingState } from '../components/common/FeedbackBanner';

export const ValidasiAkhirPage: React.FC = () => {
  const { documents, selectedPeriod, loadingData, refreshWorkspace, showToast } = useApp();

  // Business Rule #6: ONLY documents that passed Stage 1 ('Lulus Pemeriksaan Awal') appear here
  const queue = useMemo(
    () =>
      documents.filter(
        (d) =>
          (selectedPeriod === 'ALL' || d.period === selectedPeriod) &&
          d.status === 'Lulus Pemeriksaan Awal',
      ),
    [documents, selectedPeriod],
  );

  const [selectedId, setSelectedId] = useState<string>('');
  const activeDoc = useMemo(
    () => queue.find((d) => d.id === selectedId) ?? queue[0] ?? null,
    [queue, selectedId],
  );

  const [validationNote, setValidationNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleDecision = async (decision: 'Tervalidasi' | 'Perlu Revisi') => {
    if (!activeDoc) return;
    setFormError(null);

    if (decision === 'Perlu Revisi' && validationNote.trim().length < 5) {
      setFormError('Tuliskan catatan revisi minimal 5 karakter sebelum mengembalikan dokumen.');
      return;
    }

    setSubmitting(true);
    try {
      await submitFinalValidationApi(activeDoc.id, decision, validationNote.trim());
      setValidationNote('');
      await refreshWorkspace();
      showToast(
        'success',
        decision === 'Tervalidasi'
          ? `Dokumen "${activeDoc.title}" resmi Tervalidasi dan dikunci sebagai bukti akreditasi.`
          : `Dokumen "${activeDoc.title}" dikembalikan dengan status Perlu Revisi.`,
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan keputusan validasi akhir.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingData && documents.length === 0) {
    return <LoadingState label="Memuat antrean validasi akhir..." />;
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#0F172A]">
            Validasi Akhir Dokumen (Tahap 2 — Admin Prodi)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Hanya dokumen yang telah <strong>Lulus Pemeriksaan Awal</strong> yang dapat disahkan
            menjadi <strong>Tervalidasi</strong> dan dikunci secara permanen.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-xs font-semibold text-[#2563EB]">
          <CheckSquare className="w-4 h-4" />
          {queue.length} Siap Validasi Akhir
        </span>
      </div>

      {queue.length === 0 ? (
        <EmptyState
          title="Belum Ada Dokumen Siap Validasi Akhir"
          description="Dokumen harus melalui Pemeriksaan Awal oleh Tim Akreditasi terlebih dahulu sebelum masuk ke antrean validasi akhir Admin Prodi."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Queue */}
          <div className="lg:col-span-5 space-y-2.5">
            {queue.map((item) => {
              const selected = activeDoc?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setFormError(null);
                  }}
                  className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    selected
                      ? 'bg-blue-50/60 border-[#2563EB] shadow-xs'
                      : 'bg-white border-[#E2E8F0] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-mono font-semibold text-[#2563EB]">
                      {item.criterionCode} · {item.indicatorCode}
                    </span>
                    <DocumentStatusBadge status={item.status} />
                  </div>
                  <p className="text-sm font-semibold text-[#0F172A] mt-1.5">{item.title}</p>
                  <p className="text-xs text-[#64748B] font-mono truncate mt-0.5">
                    {item.fileName}
                  </p>
                  <p className="text-[11px] text-[#64748B] mt-2">
                    Diperiksa oleh: {item.initialReviewerName || 'Tim Akreditasi'}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Decision Panel */}
          {activeDoc ? (
            <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-green-50 text-[#16A34A] flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#0F172A]">{activeDoc.title}</h3>
                    <p className="text-xs text-[#64748B] font-mono">
                      {activeDoc.fileName} · {activeDoc.fileType} ·{' '}
                      {formatFileSize(activeDoc.fileSizeKb)}
                    </p>
                  </div>
                </div>
                <DocumentStatusBadge status={activeDoc.status} />
              </div>

              <WorkflowSteps status={activeDoc.status} />

              <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 space-y-1.5 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-[#2563EB]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Hasil Pemeriksaan Awal (Tahap 1)</span>
                </div>
                <p className="text-[#0F172A]">
                  {activeDoc.initialReviewNote || 'Lulus pemeriksaan awal tanpa catatan tambahan.'}
                </p>
                <p className="text-[11px] text-[#475569]">
                  Pemeriksa: <strong>{activeDoc.initialReviewerName}</strong> ·{' '}
                  {activeDoc.initialReviewedAt}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
                <div>
                  <p className="text-[#64748B]">Kriteria & Indikator</p>
                  <p className="font-mono font-semibold text-[#0F172A] mt-0.5">
                    {activeDoc.criterionCode} · {activeDoc.indicatorCode}
                  </p>
                </div>
                <div>
                  <p className="text-[#64748B]">Periode</p>
                  <p className="font-mono font-semibold text-[#0F172A] mt-0.5">
                    {activeDoc.period}
                  </p>
                </div>
                <div>
                  <p className="text-[#64748B]">PIC</p>
                  <p className="font-medium text-[#0F172A] mt-0.5">{activeDoc.picName}</p>
                </div>
                <div>
                  <p className="text-[#64748B]">Pengunggah</p>
                  <p className="font-medium text-[#0F172A] mt-0.5">{activeDoc.uploadedByName}</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                  Catatan Validasi Akhir Admin Prodi
                </label>
                <textarea
                  rows={3}
                  value={validationNote}
                  onChange={(e) => setValidationNote(e.target.value)}
                  placeholder="Catatan pengesahan resmi atau alasan pengembalian revisi..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              {formError ? (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2 text-xs text-[#DC2626]">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              ) : null}

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                <Lock className="w-4 h-4 shrink-0 mt-0.5 text-[#D97706]" />
                <span>
                  Setelah disahkan sebagai <strong>Tervalidasi</strong>, dokumen otomatis dikunci
                  dan dihitung dalam persentase kelengkapan resmi periode {activeDoc.period}.
                </span>
              </div>

              <div className="flex flex-wrap justify-end gap-2.5 pt-2 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleDecision('Perlu Revisi')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-[#DC2626] text-xs font-semibold disabled:opacity-60 cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Kembalikan (Perlu Revisi)</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleDecision('Tervalidasi')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#16A34A] hover:bg-green-700 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                  <span>Sahkan & Kunci (Tervalidasi)</span>
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
