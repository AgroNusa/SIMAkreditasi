import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit2, FolderKanban, Loader2, Plus, Upload, X } from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { ROUTES } from '../constants/accreditation';
import {
  createCriterionApi,
  createRequirementApi,
  updateRequirementApi,
} from '../services/apiService';
import { calculateCompletenessMetrics } from '../utils/completeness';
import { DocumentStatusBadge, MandatoryBadge } from '../components/common/StatusBadge';
import { EmptyState, LoadingState } from '../components/common/FeedbackBanner';
import type { DocumentRequirement, MandatoryType } from '../types';

export const KriteriaIndikatorPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    instruments,
    criteria,
    requirements,
    documents,
    selectedPeriod,
    permissions,
    loadingData,
    refreshWorkspace,
    showToast,
  } = useApp();

  const [selectedCriterionId, setSelectedCriterionId] = useState<string>('ALL');
  const [critModalOpen, setCritModalOpen] = useState(false);
  const [reqModalOpen, setReqModalOpen] = useState(false);
  const [editingReq, setEditingReq] = useState<DocumentRequirement | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Criterion form
  const [critInstrumentId, setCritInstrumentId] = useState('');
  const [critCode, setCritCode] = useState('');
  const [critName, setCritName] = useState('');
  const [critOrder, setCritOrder] = useState(1);

  // Requirement form
  const [reqCriterionId, setReqCriterionId] = useState('');
  const [indicatorCode, setIndicatorCode] = useState('');
  const [indicatorTitle, setIndicatorTitle] = useState('');
  const [reqTitle, setReqTitle] = useState('');
  const [mandatory, setMandatory] = useState<MandatoryType>('Wajib');
  const [period, setPeriod] = useState('2026');
  const [picName, setPicName] = useState('');

  const metrics = useMemo(
    () => calculateCompletenessMetrics(criteria, requirements, documents, selectedPeriod),
    [criteria, requirements, documents, selectedPeriod],
  );

  const visibleRequirements = useMemo(
    () =>
      requirements.filter((r) => {
        const matchPeriod = selectedPeriod === 'ALL' || r.period === selectedPeriod;
        const matchCrit =
          selectedCriterionId === 'ALL' || r.criterionId === selectedCriterionId;
        return matchPeriod && matchCrit;
      }),
    [requirements, selectedPeriod, selectedCriterionId],
  );

  const openAddCriterion = () => {
    setCritInstrumentId(instruments[0]?.id ?? '');
    setCritCode('');
    setCritName('');
    setCritOrder(criteria.length + 1);
    setFormError(null);
    setCritModalOpen(true);
  };

  const openAddRequirement = () => {
    setEditingReq(null);
    setReqCriterionId(
      selectedCriterionId !== 'ALL' ? selectedCriterionId : criteria[0]?.id ?? '',
    );
    setIndicatorCode('');
    setIndicatorTitle('');
    setReqTitle('');
    setMandatory('Wajib');
    setPeriod(selectedPeriod === 'ALL' ? '2026' : selectedPeriod);
    setPicName('');
    setFormError(null);
    setReqModalOpen(true);
  };

  const openEditRequirement = (req: DocumentRequirement) => {
    setEditingReq(req);
    setReqCriterionId(req.criterionId);
    setIndicatorCode(req.indicatorCode);
    setIndicatorTitle(req.indicatorTitle);
    setReqTitle(req.title);
    setMandatory(req.mandatory);
    setPeriod(req.period);
    setPicName(req.picName);
    setFormError(null);
    setReqModalOpen(true);
  };

  const handleCreateCriterion = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!critInstrumentId) {
      setFormError('Pilih instrumen induk terlebih dahulu.');
      return;
    }
    setSubmitting(true);
    try {
      await createCriterionApi({
        instrumentId: critInstrumentId,
        code: critCode.trim(),
        name: critName.trim(),
        order: critOrder,
      });
      showToast('success', `Kriteria ${critCode.trim()} berhasil ditambahkan.`);
      setCritModalOpen(false);
      await refreshWorkspace();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menambah kriteria.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveRequirement = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!/^[0-9]{4}$/.test(period.trim())) {
      setFormError('Periode harus 4 digit angka (contoh: 2026).');
      return;
    }

    const parentCrit = criteria.find((c) => c.id === reqCriterionId);
    if (!editingReq && !parentCrit) {
      setFormError('Kriteria induk wajib dipilih.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingReq) {
        await updateRequirementApi(editingReq.id, {
          title: reqTitle.trim(),
          mandatory,
          period: period.trim(),
          picName: picName.trim(),
          indicatorCode: indicatorCode.trim(),
          indicatorTitle: indicatorTitle.trim(),
        });
        showToast('success', `Kebutuhan dokumen "${reqTitle.trim()}" berhasil diperbarui.`);
      } else if (parentCrit) {
        await createRequirementApi({
          instrumentId: parentCrit.instrumentId,
          criterionId: parentCrit.id,
          criterionCode: parentCrit.code,
          indicatorCode: indicatorCode.trim(),
          indicatorTitle: indicatorTitle.trim(),
          title: reqTitle.trim(),
          mandatory,
          period: period.trim(),
          picName: picName.trim(),
        });
        showToast('success', `Kebutuhan dokumen "${reqTitle.trim()}" berhasil ditambahkan.`);
      }
      setReqModalOpen(false);
      await refreshWorkspace();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan kebutuhan dokumen.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingData && criteria.length === 0) {
    return <LoadingState label="Memuat struktur kriteria dan indikator..." />;
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-[#0F172A]">
            Struktur Kriteria, Indikator, dan Kebutuhan Dokumen
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Petakan kebutuhan bukti akreditasi dan penanggung jawab (PIC) pada setiap indikator LAM
            INFOKOM.
          </p>
        </div>
        {permissions.canManageInstruments ? (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={openAddCriterion}
              disabled={instruments.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] disabled:opacity-50 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Kriteria</span>
            </button>
            <button
              type="button"
              onClick={openAddRequirement}
              disabled={criteria.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Kebutuhan Dokumen</span>
            </button>
          </div>
        ) : null}
      </div>

      {/* Criterion Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedCriterionId('ALL')}
          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
            selectedCriterionId === 'ALL'
              ? 'bg-[#2563EB] text-white border-[#2563EB]'
              : 'bg-white text-[#334155] border-[#E2E8F0] hover:bg-[#F8FAFC]'
          }`}
        >
          Semua Kriteria ({criteria.length})
        </button>
        {criteria.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setSelectedCriterionId(c.id)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
              selectedCriterionId === c.id
                ? 'bg-[#2563EB] text-white border-[#2563EB]'
                : 'bg-white text-[#334155] border-[#E2E8F0] hover:bg-[#F8FAFC]'
            }`}
          >
            {c.code} — {c.name}
          </button>
        ))}
      </div>

      {/* Requirements Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
        {visibleRequirements.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Belum Ada Kebutuhan Dokumen"
              description="Tambahkan indikator dan kebutuhan dokumen pada kriteria yang dipilih."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="px-5 py-3">Indikator</th>
                  <th className="px-4 py-3">Kebutuhan Dokumen</th>
                  <th className="px-4 py-3">Sifat</th>
                  <th className="px-4 py-3">PIC</th>
                  <th className="px-4 py-3">Status ({selectedPeriod === 'ALL' ? 'Semua' : selectedPeriod})</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {visibleRequirements.map((req) => {
                  const effectiveStatus =
                    metrics.requirementStatusMap[req.id] ?? req.status;
                  return (
                    <tr key={req.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <FolderKanban className="w-3.5 h-3.5 text-[#2563EB]" />
                          <span className="font-mono text-xs font-semibold text-[#0F172A]">
                            {req.criterionCode} · {req.indicatorCode}
                          </span>
                        </div>
                        <p className="text-xs text-[#64748B] mt-0.5 max-w-xs">
                          {req.indicatorTitle}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[#0F172A]">{req.title}</p>
                        <p className="text-[11px] text-[#64748B] font-mono">Periode {req.period}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <MandatoryBadge mandatory={req.mandatory} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#334155]">{req.picName}</td>
                      <td className="px-4 py-3.5">
                        <DocumentStatusBadge
                          status={effectiveStatus}
                          isLocked={effectiveStatus === 'Tervalidasi'}
                        />
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {permissions.canUploadDocuments && effectiveStatus !== 'Tervalidasi' ? (
                            <button
                              type="button"
                              onClick={() =>
                                navigate(ROUTES.UPLOAD_DOKUMEN, {
                                  state: { requirementId: req.id },
                                })
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 text-[#2563EB] hover:bg-blue-100 text-xs font-medium cursor-pointer"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <span>Unggah</span>
                            </button>
                          ) : null}
                          {permissions.canManageInstruments ? (
                            <button
                              type="button"
                              onClick={() => openEditRequirement(req)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#334155] hover:bg-slate-100 cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              <span>Ubah</span>
                            </button>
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

      {/* Add Criterion Modal */}
      {critModalOpen ? (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#0F172A]">Tambah Kriteria Baru</h3>
              <button
                type="button"
                onClick={() => setCritModalOpen(false)}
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
            <form onSubmit={(e) => void handleCreateCriterion(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  Instrumen Induk
                </label>
                <select
                  value={critInstrumentId}
                  onChange={(e) => setCritInstrumentId(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] bg-white"
                >
                  {instruments.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name} ({i.year})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Kode Kriteria
                  </label>
                  <input
                    type="text"
                    value={critCode}
                    onChange={(e) => setCritCode(e.target.value)}
                    required
                    placeholder="C.3"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">Urutan</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={critOrder}
                    onChange={(e) => setCritOrder(Number(e.target.value))}
                    required
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  Nama Kriteria
                </label>
                <input
                  type="text"
                  value={critName}
                  onChange={(e) => setCritName(e.target.value)}
                  required
                  placeholder="Relevansi Penelitian & Pengabdian"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCritModalOpen(false)}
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
                  <span>Simpan Kriteria</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Add / Edit Requirement Modal */}
      {reqModalOpen ? (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#0F172A]">
                {editingReq ? 'Ubah Kebutuhan Dokumen' : 'Tambah Kebutuhan Dokumen'}
              </h3>
              <button
                type="button"
                onClick={() => setReqModalOpen(false)}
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
            <form onSubmit={(e) => void handleSaveRequirement(e)} className="space-y-4">
              {!editingReq ? (
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">Kriteria</label>
                  <select
                    value={reqCriterionId}
                    onChange={(e) => setReqCriterionId(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] bg-white"
                  >
                    {criteria.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Kode Indikator
                  </label>
                  <input
                    type="text"
                    value={indicatorCode}
                    onChange={(e) => setIndicatorCode(e.target.value)}
                    required
                    placeholder="IND-2.B.2"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Judul Indikator
                  </label>
                  <input
                    type="text"
                    value={indicatorTitle}
                    onChange={(e) => setIndicatorTitle(e.target.value)}
                    required
                    placeholder="Keterlibatan Mitra Industri dalam Kurikulum"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  Nama Kebutuhan Dokumen
                </label>
                <input
                  type="text"
                  value={reqTitle}
                  onChange={(e) => setReqTitle(e.target.value)}
                  required
                  placeholder="Berita Acara Lokakarya Kurikulum Bersama Mitra"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">Sifat</label>
                  <select
                    value={mandatory}
                    onChange={(e) => setMandatory(e.target.value as MandatoryType)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] bg-white"
                  >
                    <option value="Wajib">Wajib</option>
                    <option value="Opsional">Opsional</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">Periode</label>
                  <input
                    type="text"
                    maxLength={4}
                    value={period}
                    onChange={(e) => setPeriod(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Penanggung Jawab (PIC)
                  </label>
                  <input
                    type="text"
                    value={picName}
                    onChange={(e) => setPicName(e.target.value)}
                    required
                    placeholder="Nama Dosen / Staff"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReqModalOpen(false)}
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
                  <span>{editingReq ? 'Simpan Perubahan' : 'Simpan Kebutuhan'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
};
