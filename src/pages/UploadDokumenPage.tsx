import React, { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileUp,
  Loader2,
  Upload,
} from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { ROUTES } from '../constants/accreditation';
import { uploadDocumentApi } from '../services/apiService';
import { EmptyState } from '../components/common/FeedbackBanner';
import type { FileType } from '../types';

export const UploadDokumenPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const preselectedReqId =
    (location.state as { requirementId?: string } | null)?.requirementId ?? '';

  const { requirements, selectedPeriod, userProfile, refreshWorkspace, showToast } = useApp();

  const [requirementId, setRequirementId] = useState<string>(
    preselectedReqId || requirements[0]?.id || '',
  );
  const selectedRequirement = useMemo(
    () => requirements.find((r) => r.id === requirementId) ?? requirements[0],
    [requirements, requirementId],
  );

  const [title, setTitle] = useState(selectedRequirement?.title ?? '');
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState<FileType>('PDF');
  const [fileSizeKb, setFileSizeKb] = useState<number>(480);
  const [period, setPeriod] = useState<string>(
    selectedRequirement?.period || (selectedPeriod === 'ALL' ? '2026' : selectedPeriod),
  );
  const [picName, setPicName] = useState<string>(
    selectedRequirement?.picName || userProfile?.displayName || '',
  );
  const [keywords, setKeywords] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleRequirementChange = (nextId: string) => {
    setRequirementId(nextId);
    const req = requirements.find((r) => r.id === nextId);
    if (req) {
      if (!title.trim()) setTitle(req.title);
      setPeriod(req.period);
      if (!picName.trim()) setPicName(req.picName);
    }
  };

  const handleFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);

    const ext = file.name.split('.').pop()?.toUpperCase();
    if (ext !== 'PDF' && ext !== 'DOCX' && ext !== 'XLSX') {
      setFormError('Format berkas tidak didukung. Gunakan file PDF, DOCX, atau XLSX.');
      return;
    }

    const kb = Math.max(1, Math.round(file.size / 1024));
    if (kb > 10240) {
      setFormError('Ukuran berkas melebihi batas maksimal 10 MB.');
      return;
    }

    setFileName(file.name);
    setFileType(ext);
    setFileSizeKb(kb);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const targetReqId = requirementId || selectedRequirement?.id || '';
    if (!targetReqId) {
      setFormError('Kebutuhan dokumen wajib dipilih sebelum mengunggah.');
      return;
    }
    if (title.trim().length < 2) {
      setFormError('Judul dokumen minimal 2 karakter.');
      return;
    }
    const cleanFileName =
      fileName.trim() ||
      `${title.trim().replace(/\s+/g, '_')}.${fileType.toLowerCase()}`;
    if (!/^[0-9]{4}$/.test(period.trim())) {
      setFormError('Periode harus 4 digit angka (contoh: 2026).');
      return;
    }
    if (picName.trim().length < 2) {
      setFormError('Penanggung jawab (PIC) wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      await uploadDocumentApi({
        title: title.trim(),
        fileName: cleanFileName,
        fileType,
        fileSizeKb,
        requirementId: targetReqId,
        period: period.trim(),
        picName: picName.trim(),
        keywords: keywords.trim(),
        notes: notes.trim(),
      });
      await refreshWorkspace();
      showToast(
        'success',
        'Dokumen berhasil diunggah dengan status Menunggu Pemeriksaan Awal.',
      );
      navigate(ROUTES.DOKUMEN);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal mengunggah dokumen.');
    } finally {
      setSubmitting(false);
    }
  };

  if (requirements.length === 0) {
    return (
      <EmptyState
        title="Belum Ada Kebutuhan Dokumen Terdaftar"
        description="Sesuai aturan bisnis, setiap dokumen harus dikaitkan dengan kebutuhan dokumen indikator yang valid. Silakan muat data contoh atau tambahkan kebutuhan dokumen terlebih dahulu."
        action={
          <button
            type="button"
            onClick={() => navigate(ROUTES.KRITERIA)}
            className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
          >
            Buka Kriteria & Indikator
          </button>
        }
      />
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(ROUTES.DOKUMEN)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] hover:text-[#0F172A] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Manajemen Dokumen</span>
        </button>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-6">
        <div>
          <h2 className="text-lg font-bold text-[#0F172A]">Upload Dokumen Pendukung Akreditasi</h2>
          <p className="text-xs text-[#64748B] mt-1">
            Lengkapi metadata wajib dan kaitkan dokumen dengan kebutuhan indikator LAM INFOKOM.
            Dokumen yang diunggah akan masuk ke antrean <strong>Menunggu Pemeriksaan</strong>.
          </p>
        </div>

        {formError ? (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-[#DC2626]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        ) : null}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
          {/* File Dropzone */}
          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1.5">
              Pilih Berkas Dokumen (PDF, DOCX, XLSX · Maks. 10 MB)
            </label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#CBD5E1] hover:border-[#2563EB] rounded-xl p-6 bg-[#F8FAFC] cursor-pointer transition-colors">
              <FileUp className="w-8 h-8 text-[#2563EB] mb-2" />
              <p className="text-sm font-medium text-[#0F172A]">
                {fileName ? fileName : 'Klik untuk memilih file dari perangkat Anda'}
              </p>
              <p className="text-xs text-[#64748B] mt-1">
                {fileName
                  ? `Format ${fileType} · ${fileSizeKb} KB`
                  : 'Atau isi nama berkas secara manual pada kolom di bawah'}
              </p>
              <input
                type="file"
                accept=".pdf,.docx,.xlsx"
                onChange={handleFilePicked}
                className="hidden"
              />
            </label>
          </div>

          {/* Linked Requirement (Business Rule #2) */}
          <div>
            <label className="block text-xs font-semibold text-[#334155] mb-1.5">
              Kebutuhan Dokumen Indikator <span className="text-[#DC2626]">*</span>
            </label>
            <select
              value={requirementId || selectedRequirement?.id || ''}
              onChange={(e) => handleRequirementChange(e.target.value)}
              required
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#E2E8F0] bg-white focus:outline-none focus:border-[#2563EB]"
            >
              {requirements.map((r) => (
                <option key={r.id} value={r.id}>
                  [{r.criterionCode} · {r.indicatorCode}] {r.title} (Periode {r.period})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                Judul Dokumen <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="Contoh: SK Penetapan Kurikulum OBE 2026"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                Nama Berkas <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                required
                placeholder="SK_Kurikulum_OBE_2026.pdf"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] font-mono focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1.5">Format</label>
                <select
                  value={fileType}
                  onChange={(e) => setFileType(e.target.value as FileType)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] bg-white"
                >
                  <option value="PDF">PDF</option>
                  <option value="DOCX">DOCX</option>
                  <option value="XLSX">XLSX</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                  Periode <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="text"
                  maxLength={4}
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                Penanggung Jawab (PIC) <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                value={picName}
                onChange={(e) => setPicName(e.target.value)}
                required
                placeholder="Nama Dosen / Staff PIC"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                Kata Kunci Pencarian
              </label>
              <input
                type="text"
                value={keywords}
                onChange={(e) => setKeywords(e.target.value)}
                placeholder="kurikulum, obe, sk dekan"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                Catatan Tambahan
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Informasi pengesahan, nomor SK, atau keterangan kelengkapan lampiran..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0]"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 flex items-start gap-2.5 text-xs text-[#1E40AF]">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#2563EB]" />
            <span>
              Dokumen tidak langsung berstatus Tervalidasi. Setelah diunggah, dokumen wajib
              melalui <strong>Pemeriksaan Awal (Tim Akreditasi)</strong> sebelum{' '}
              <strong>Validasi Akhir (Admin Prodi)</strong>.
            </span>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(ROUTES.DOKUMEN)}
              className="px-4 py-2.5 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#334155] hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              <span>{submitting ? 'Mengunggah...' : 'Simpan & Ajukan Pemeriksaan'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
