import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Edit2, FolderKanban, Loader2, Plus, X } from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { ROUTES } from '../constants/accreditation';
import { createInstrumentApi, updateInstrumentApi } from '../services/apiService';
import { InstrumentStatusBadge } from '../components/common/StatusBadge';
import { EmptyState, LoadingState } from '../components/common/FeedbackBanner';
import type { AccreditationInstrument, InstrumentStatus } from '../types';

export const ManajemenInstrumenPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    instruments,
    criteria,
    requirements,
    permissions,
    loadingData,
    refreshWorkspace,
    showToast,
  } = useApp();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AccreditationInstrument | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [year, setYear] = useState('2026');
  const [status, setStatus] = useState<InstrumentStatus>('Aktif');
  const [description, setDescription] = useState('');

  const openCreate = () => {
    setEditing(null);
    setCode(`VER-${new Date().getFullYear()}-01`);
    setName('');
    setYear('2026');
    setStatus('Aktif');
    setDescription('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (inst: AccreditationInstrument) => {
    setEditing(inst);
    setCode(inst.code);
    setName(inst.name);
    setYear(inst.year);
    setStatus(inst.status);
    setDescription(inst.description);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!/^[0-9]{4}$/.test(year.trim())) {
      setFormError('Tahun instrumen harus 4 digit angka (contoh: 2026).');
      return;
    }

    setSubmitting(true);
    try {
      if (editing) {
        await updateInstrumentApi(editing.id, {
          code: code.trim(),
          name: name.trim(),
          year: year.trim(),
          status,
          description: description.trim(),
        });
        showToast('success', `Instrumen "${name.trim()}" berhasil diperbarui.`);
      } else {
        await createInstrumentApi({
          code: code.trim(),
          name: name.trim(),
          year: year.trim(),
          description: description.trim(),
        });
        showToast('success', `Instrumen baru "${name.trim()}" berhasil dibuat.`);
      }
      setModalOpen(false);
      await refreshWorkspace();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan instrumen.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingData && instruments.length === 0) {
    return <LoadingState label="Memuat daftar instrumen akreditasi..." />;
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-[#0F172A]">
            Manajemen Instrumen Akreditasi LAM INFOKOM
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Kelola versi instrumen IAPS, tahun pelaksanaan akreditasi, dan status aktif/arsip.
          </p>
        </div>
        {permissions.canManageInstruments ? (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Instrumen</span>
          </button>
        ) : null}
      </div>

      {instruments.length === 0 ? (
        <EmptyState
          title="Belum Ada Instrumen Terdaftar"
          description="Tambahkan instrumen LAM INFOKOM untuk mulai menyusun kriteria, indikator, dan kebutuhan dokumen."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {instruments.map((inst) => {
            const critCount = criteria.filter((c) => c.instrumentId === inst.id).length;
            const reqCount = requirements.filter((r) => r.instrumentId === inst.id).length;
            return (
              <div
                key={inst.id}
                className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
                        <BookOpen className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-[11px] font-mono font-semibold text-[#64748B]">
                          {inst.code} · Tahun {inst.year}
                        </span>
                        <h3 className="text-sm font-bold text-[#0F172A]">{inst.name}</h3>
                      </div>
                    </div>
                    <InstrumentStatusBadge status={inst.status} />
                  </div>
                  <p className="text-xs text-[#64748B] leading-relaxed">{inst.description}</p>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 text-xs text-[#475569]">
                    <span>
                      <strong className="text-[#0F172A]">{critCount}</strong> Kriteria
                    </span>
                    <span>·</span>
                    <span>
                      <strong className="text-[#0F172A]">{reqCount}</strong> Kebutuhan Dokumen
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(ROUTES.KRITERIA)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#334155] hover:bg-slate-50 cursor-pointer"
                    >
                      <FolderKanban className="w-3.5 h-3.5" />
                      <span>Kriteria</span>
                    </button>
                    {permissions.canManageInstruments ? (
                      <button
                        type="button"
                        onClick={() => openEdit(inst)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#2563EB] hover:bg-blue-50 cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Ubah</span>
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen ? (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#0F172A]">
                {editing ? 'Ubah Instrumen Akreditasi' : 'Tambah Instrumen Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-[#64748B] hover:text-[#0F172A]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError ? (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#DC2626]">
                {formError}
              </div>
            ) : null}

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Kode Versi
                  </label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    required
                    placeholder="VER-2026-01"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] font-mono focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">Tahun</label>
                  <input
                    type="text"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    required
                    maxLength={4}
                    placeholder="2026"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] font-mono focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  Nama Instrumen
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="IAPS 2.1 — Program Sarjana TI"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              {editing ? (
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as InstrumentStatus)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] bg-white focus:outline-none focus:border-[#2563EB]"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Arsip">Arsip</option>
                  </select>
                </div>
              ) : null}

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">Deskripsi</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  placeholder="Ringkasan ruang lingkup instrumen LAM INFOKOM..."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#334155] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>{editing ? 'Simpan Perubahan' : 'Buat Instrumen'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
};
