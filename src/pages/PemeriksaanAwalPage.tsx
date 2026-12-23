import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Loader2,
  XCircle,
} from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { submitInitialReviewApi } from '../services/apiService';
import { formatFileSize } from '../utils/completeness';
import { DocumentStatusBadge } from '../components/common/StatusBadge';
import { WorkflowSteps } from '../components/validation/WorkflowSteps';
import { EmptyState, LoadingState } from '../components/common/FeedbackBanner';

export const PemeriksaanAwalPage: React.FC = () => {
  const { documents, selectedPeriod, loadingData, refreshWorkspace, showToast } = useApp();

  const queue = useMemo(
    () =>
      documents.filter(
        (d) =>
          (selectedPeriod === 'ALL' || d.period === selectedPeriod) &&
          (d.status === 'Menunggu Pemeriksaan' || d.status === 'Perlu Revisi'),
      ),
    [documents, selectedPeriod],
  );

  const [selectedId, setSelectedId] = useState<string>('');
  const activeDoc = useMemo(
    () => queue.find((d) => d.id === selectedId) ?? queue[0] ?? null,
    [queue, selectedId],
  );

  const [checkFormat, setCheckFormat] = useState(true);
  const [checkMetadata, setCheckMetadata] = useState(true);
  const [checkSignature, setCheckSignature] = useState(true);
  const [reviewNote, setReviewNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleDecision = async (decision: 'Lulus Pemeriksaan Awal' | 'Perlu Revisi') => {
    if (!activeDoc) return;
    setFormError(null);

    if (decision === 'Perlu Revisi' && reviewNote.trim().length < 5) {
      setFormError('Tuliskan catatan perbaikan minimal 5 karakter sebelum meminta revisi.');
      return;
    }

    setSubmitting(true);
    try {
      await submitInitialReviewApi(activeDoc.id, decision, reviewNote.trim());
      setReviewNote('');
      await refreshWorkspace();
      showToast(
        'success',
        decision === 'Lulus Pemeriksaan Awal'
          ? `Dokumen "${activeDoc.title}" lulus pemeriksaan awal dan diteruskan ke Admin Prodi.`
          : `Permintaan revisi untuk "${activeDoc.title}" telah dicatat.`,
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan pemeriksaan awal.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingData && documents.length === 0) {
    return <LoadingState label="Memuat antrean pemeriksaan awal..." />;
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#0F172A]">
            Pemeriksaan Awal Dokumen (Tahap 1 — Tim Akreditasi)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Verifikasi kesesuaian format, kelengkapan metadata, dan relevansi bukti sebelum
            diteruskan ke Validasi Akhir Admin Prodi.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-semibold text-[#D97706]">
          <ClipboardCheck className="w-4 h-4" />
          {queue.length} Dokumen dalam Antrean
        </span>
      </div>

      {queue.length === 0 ? (
        <EmptyState
          title="Antrean Pemeriksaan Awal Kosong"
          description="Seluruh dokumen pada periode terpilih sudah diperiksa oleh Tim Akreditasi."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Queue */}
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
                    PIC: {item.picName} · Periode {item.period}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Right Inspection Panel */}
          {activeDoc ? (
            <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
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
                  <p className="text-[#64748B]">Diunggah Oleh</p>
                  <p className="font-medium text-[#0F172A] mt-0.5">{activeDoc.uploadedByName}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-[#64748B]">Catatan Pengunggah</p>
                  <p className="text-[#0F172A] mt-0.5">{activeDoc.notes || '—'}</p>
                </div>
              </div>

              {/* Checklist */}
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#0F172A]">Daftar Periksa Tahap 1</p>
                {[
                  {
                    label: 'Format berkas terbaca jelas dan sesuai standar (PDF/DOCX/XLSX)',
                    checked: checkFormat,
                    toggle: () => setCheckFormat((v) => !v),
                  },
                  {
                    label: 'Metadata indikator, periode, dan penanggung jawab sesuai instrumen',
                    checked: checkMetadata,
                    toggle: () => setCheckMetadata((v) => !v),
                  },
                  {
                    label: 'Bukti memuat nomor dokumen/pengesahan yang relevan',
                    checked: checkSignature,
                    toggle: () => setCheckSignature((v) => !v),
                  },
                ].map((c) => (
                  <label
                    key={c.label}
                    className="flex items-start gap-2.5 text-xs text-[#334155] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={c.checked}
                      onChange={c.toggle}
                      className="mt-0.5 rounded border-[#CBD5E1] text-[#2563EB]"
                    />
                    <span>{c.label}</span>
                  </label>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                  Catatan Pemeriksaan Awal (Wajib diisi jika meminta revisi)
                </label>
                <textarea
                  rows={3}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="Tuliskan catatan hasil verifikasi atau bagian yang perlu direvisi..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              {formError ? (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-center gap-2 text-xs text-[#DC2626]">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              ) : null}

              <div className="flex flex-wrap justify-end gap-2.5 pt-2 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleDecision('Perlu Revisi')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-[#DC2626] text-xs font-semibold disabled:opacity-60 cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Minta Revisi</span>
                </button>
                <button
                  type="button"
                  disabled={submitting || !checkFormat || !checkMetadata || !checkSignature}
                  onClick={() => void handleDecision('Lulus Pemeriksaan Awal')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>Lulus Pemeriksaan Awal</span>
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
