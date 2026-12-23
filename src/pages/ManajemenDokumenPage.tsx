import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Edit2,
  Eye,
  FileText,
  Loader2,
  Lock,
  RotateCcw,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { DOCUMENT_STATUSES, ROUTES } from '../constants/accreditation';
import { resubmitDocumentApi, updateDocumentMetadataApi } from '../services/apiService';
import { formatFileSize } from '../utils/completeness';
import { DocumentStatusBadge } from '../components/common/StatusBadge';
import { WorkflowSteps } from '../components/validation/WorkflowSteps';
import { EmptyState, LoadingState } from '../components/common/FeedbackBanner';
import type { AccreditationDocument } from '../types';

export const ManajemenDokumenPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    documents,
    criteria,
    selectedPeriod,
    userProfile,
    effectiveRole,
    permissions,
    loadingData,
    refreshWorkspace,
    showToast,
  } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [criterionFilter, setCriterionFilter] = useState<string>('ALL');
  const [detailDoc, setDetailDoc] = useState<AccreditationDocument | null>(null);
  const [editDoc, setEditDoc] = useState<AccreditationDocument | null>(null);
  const [resubmitDoc, setResubmitDoc] = useState<AccreditationDocument | null>(null);

  const [editTitle, setEditTitle] = useState('');
  const [editPeriod, setEditPeriod] = useState('');
  const [editKeywords, setEditKeywords] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [revisionNotes, setRevisionNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const canModifyDoc = (docItem: AccreditationDocument): boolean => {
    // Business Rule #9: Validated/locked documents cannot be modified arbitrarily
    if (docItem.isLocked || docItem.status === 'Tervalidasi') return false;
    if (!permissions.canEditDocuments) return false;
    // Business Rule #3: Dosen/Staff can only edit documents they own/are responsible for
    if (effectiveRole === 'Dosen/Staff') {
      const isUploader = docItem.uploadedByUid === userProfile?.uid;
      const isPic =
        docItem.picName.trim().toLowerCase() ===
        (userProfile?.displayName ?? '').trim().toLowerCase();
      return isUploader || isPic;
    }
    return true;
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((d) => {
      const matchPeriod = selectedPeriod === 'ALL' || d.period === selectedPeriod;
      const matchStatus = statusFilter === 'ALL' || d.status === statusFilter;
      const matchCrit = criterionFilter === 'ALL' || d.criterionId === criterionFilter;
      const matchQuery =
        !q ||
        d.title.toLowerCase().includes(q) ||
        d.fileName.toLowerCase().includes(q) ||
        d.indicatorCode.toLowerCase().includes(q) ||
        d.picName.toLowerCase().includes(q) ||
        d.keywords.toLowerCase().includes(q);
      return matchPeriod && matchStatus && matchCrit && matchQuery;
    });
  }, [documents, selectedPeriod, statusFilter, criterionFilter, search]);

  const openEditModal = (docItem: AccreditationDocument) => {
    setEditDoc(docItem);
    setEditTitle(docItem.title);
    setEditPeriod(docItem.period);
    setEditKeywords(docItem.keywords);
    setEditNotes(docItem.notes);
    setFormError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDoc) return;
    setFormError(null);
    if (!/^[0-9]{4}$/.test(editPeriod.trim())) {
      setFormError('Periode harus 4 digit angka.');
      return;
    }
    setSubmitting(true);
    try {
      await updateDocumentMetadataApi(editDoc.id, {
        title: editTitle.trim(),
        period: editPeriod.trim(),
        keywords: editKeywords.trim(),
        notes: editNotes.trim(),
      });
      showToast('success', 'Metadata dokumen berhasil diperbarui.');
      setEditDoc(null);
      await refreshWorkspace();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal memperbarui dokumen.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resubmitDoc) return;
    setFormError(null);
    setSubmitting(true);
    try {
      await resubmitDocumentApi(resubmitDoc.id, revisionNotes.trim());
      showToast('success', 'Dokumen revisi berhasil diajukan ulang ke antrean Pemeriksaan Awal.');
      setResubmitDoc(null);
      setRevisionNotes('');
      await refreshWorkspace();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal mengajukan ulang dokumen.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingData && documents.length === 0) {
    return <LoadingState label="Memuat repositori dokumen akreditasi..." />;
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-[#0F172A]">Repositori Dokumen Akreditasi</h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Daftar seluruh bukti pendukung LAM INFOKOM beserta status verifikasi dua tahap dan
            penguncian dokumen sah.
          </p>
        </div>
        {permissions.canUploadDocuments ? (
          <button
            type="button"
            onClick={() => navigate(ROUTES.UPLOAD_DOKUMEN)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Dokumen</span>
          </button>
        ) : null}
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="relative md:col-span-6">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul, nama file, indikator, kata kunci, atau PIC..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
          />
        </div>
        <select
          value={criterionFilter}
          onChange={(e) => setCriterionFilter(e.target.value)}
          className="md:col-span-3 px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] bg-white"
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
          className="md:col-span-3 px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] bg-white"
        >
          <option value="ALL">Semua Status</option>
          {DOCUMENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Tidak Ada Dokumen yang Ditemukan"
              description="Sesuaikan filter pencarian atau unggah dokumen bukti pendukung baru."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="px-5 py-3">Dokumen & Berkas</th>
                  <th className="px-4 py-3">Kriteria / Indikator</th>
                  <th className="px-4 py-3">Periode</th>
                  <th className="px-4 py-3">PIC</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {filtered.map((docItem) => {
                  const editable = canModifyDoc(docItem);
                  return (
                    <tr key={docItem.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-5 py-3.5">
                        <div className="flex items-start gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0 mt-0.5">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="font-medium text-[#0F172A]">{docItem.title}</p>
                            <p className="text-xs text-[#64748B] font-mono">
                              {docItem.fileName} · {docItem.fileType} ·{' '}
                              {formatFileSize(docItem.fileSizeKb)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-mono text-[#334155]">
                        {docItem.criterionCode} · {docItem.indicatorCode}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-mono text-[#334155]">
                        {docItem.period}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#334155]">{docItem.picName}</td>
                      <td className="px-4 py-3.5">
                        <DocumentStatusBadge
                          status={docItem.status}
                          isLocked={docItem.isLocked}
                        />
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailDoc(docItem)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#334155] hover:bg-slate-100 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Detail</span>
                          </button>
                          {editable && docItem.status === 'Perlu Revisi' ? (
                            <button
                              type="button"
                              onClick={() => {
                                setResubmitDoc(docItem);
                                setRevisionNotes(docItem.notes);
                                setFormError(null);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 text-[#D97706] border border-amber-200 text-xs font-medium hover:bg-amber-100 cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Ajukan Revisi</span>
                            </button>
                          ) : null}
                          {editable ? (
                            <button
                              type="button"
                              onClick={() => openEditModal(docItem)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#2563EB] hover:bg-blue-50 cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                          ) : docItem.isLocked ? (
                            <span
                              title="Dokumen Tervalidasi terkunci"
                              className="inline-flex items-center gap-1 px-2 py-1.5 text-xs text-[#16A34A]"
                            >
                              <Lock className="w-3.5 h-3.5" />
                            </span>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {detailDoc ? (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-xl w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#0F172A]">{detailDoc.title}</h3>
                <p className="text-xs text-[#64748B] font-mono mt-0.5">{detailDoc.fileName}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailDoc(null)}
                className="p-1 text-[#64748B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <WorkflowSteps status={detailDoc.status} />

            <div className="grid grid-cols-2 gap-3 text-xs bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4">
              <div>
                <p className="text-[#64748B]">Kriteria / Indikator</p>
                <p className="font-mono font-semibold text-[#0F172A] mt-0.5">
                  {detailDoc.criterionCode} · {detailDoc.indicatorCode}
                </p>
              </div>
              <div>
                <p className="text-[#64748B]">Periode</p>
                <p className="font-mono font-semibold text-[#0F172A] mt-0.5">
                  {detailDoc.period}
                </p>
              </div>
              <div>
                <p className="text-[#64748B]">Penanggung Jawab (PIC)</p>
                <p className="font-medium text-[#0F172A] mt-0.5">{detailDoc.picName}</p>
              </div>
              <div>
                <p className="text-[#64748B]">Diunggah Oleh</p>
                <p className="font-medium text-[#0F172A] mt-0.5">{detailDoc.uploadedByName}</p>
              </div>
              <div className="col-span-2">
                <p className="text-[#64748B]">Kata Kunci</p>
                <p className="text-[#0F172A] mt-0.5">{detailDoc.keywords || '—'}</p>
              </div>
              <div className="col-span-2">
                <p className="text-[#64748B]">Catatan Dokumen</p>
                <p className="text-[#0F172A] mt-0.5">{detailDoc.notes || '—'}</p>
              </div>
            </div>

            {detailDoc.initialReviewNote ? (
              <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs space-y-1">
                <p className="font-semibold text-[#2563EB]">
                  Catatan Pemeriksaan Awal ({detailDoc.initialReviewerName} ·{' '}
                  {detailDoc.initialReviewedAt})
                </p>
                <p className="text-[#0F172A]">{detailDoc.initialReviewNote}</p>
              </div>
            ) : null}

            {detailDoc.finalValidationNote ? (
              <div className="p-3.5 rounded-xl bg-green-50 border border-green-200 text-xs space-y-1">
                <p className="font-semibold text-[#16A34A]">
                  Catatan Validasi Akhir ({detailDoc.finalValidatorName} ·{' '}
                  {detailDoc.finalValidatedAt})
                </p>
                <p className="text-[#0F172A]">{detailDoc.finalValidationNote}</p>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Edit Metadata Modal */}
      {editDoc ? (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#0F172A]">Edit Metadata Dokumen</h3>
              <button
                type="button"
                onClick={() => setEditDoc(null)}
                className="p-1 text-[#64748B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {formError ? (
              <div className="mb-3 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#DC2626]">
                {formError}
              </div>
            ) : null}
            <form onSubmit={(e) => void handleSaveEdit(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  Judul Dokumen
                </label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">Periode</label>
                <input
                  type="text"
                  maxLength={4}
                  value={editPeriod}
                  onChange={(e) => setEditPeriod(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">Kata Kunci</label>
                <input
                  type="text"
                  value={editKeywords}
                  onChange={(e) => setEditKeywords(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">Catatan</label>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditDoc(null)}
                  className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>Simpan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Resubmit Modal */}
      {resubmitDoc ? (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#0F172A]">Ajukan Ulang Dokumen Revisi</h3>
              <button
                type="button"
                onClick={() => setResubmitDoc(null)}
                className="p-1 text-[#64748B]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {formError ? (
              <div className="mb-3 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#DC2626]">
                {formError}
              </div>
            ) : null}
            <p className="text-xs text-[#64748B] mb-3">
              Dokumen <strong>{resubmitDoc.title}</strong> akan dikembalikan ke status{' '}
              <strong>Menunggu Pemeriksaan</strong> untuk diperiksa ulang oleh Tim Akreditasi.
            </p>
            <form onSubmit={(e) => void handleResubmit(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  Ringkasan Perbaikan Revisi
                </label>
                <textarea
                  rows={3}
                  value={revisionNotes}
                  onChange={(e) => setRevisionNotes(e.target.value)}
                  required
                  placeholder="Jelaskan bagian dokumen yang telah diperbaiki..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResubmitDoc(null)}
                  className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>Kirim Ulang</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
};
