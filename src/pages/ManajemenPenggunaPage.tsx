import React, { useMemo, useState } from 'react';
import { Edit2, Loader2, Plus, Search, Shield, Users, X } from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { USER_ROLES } from '../constants/accreditation';
import { createStaffApi, updateStaffApi } from '../services/apiService';
import { AccountStatusBadge, RoleBadge } from '../components/common/StatusBadge';
import { EmptyState, LoadingState } from '../components/common/FeedbackBanner';
import type { AccountStatus, ManagedStaffUser, UserRole } from '../types';

export const ManajemenPenggunaPage: React.FC = () => {
  const { staffUsers, loadingData, refreshWorkspace, showToast } = useApp();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ManagedStaffUser | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [unit, setUnit] = useState('');
  const [role, setRole] = useState<UserRole>('Dosen/Staff');
  const [status, setStatus] = useState<AccountStatus>('Aktif');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staffUsers.filter((u) => {
      const matchRole = roleFilter === 'ALL' || u.role === roleFilter;
      const matchQuery =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.unit.toLowerCase().includes(q);
      return matchRole && matchQuery;
    });
  }, [staffUsers, search, roleFilter]);

  const openCreateModal = () => {
    setEditing(null);
    setFullName('');
    setEmail('');
    setUnit('Program Studi Teknik Informatika');
    setRole('Dosen/Staff');
    setStatus('Aktif');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (u: ManagedStaffUser) => {
    setEditing(u);
    setFullName(u.fullName);
    setEmail(u.email);
    setUnit(u.unit);
    setRole(u.role);
    setStatus(u.status);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (fullName.trim().length < 2) {
      setFormError('Nama lengkap minimal 2 karakter.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Format email institusi tidak valid.');
      return;
    }
    if (unit.trim().length < 2) {
      setFormError('Unit kerja wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      if (editing) {
        await updateStaffApi(editing.id, {
          fullName: fullName.trim(),
          email: email.trim(),
          unit: unit.trim(),
          role,
          status,
        });
        showToast('success', `Data pengguna "${fullName.trim()}" berhasil diperbarui.`);
      } else {
        await createStaffApi({
          fullName: fullName.trim(),
          email: email.trim(),
          unit: unit.trim(),
          role,
        });
        showToast('success', `Pengguna baru "${fullName.trim()}" berhasil ditambahkan.`);
      }
      setModalOpen(false);
      await refreshWorkspace();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan data pengguna.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingData && staffUsers.length === 0) {
    return <LoadingState label="Memuat daftar pengguna dan hak akses..." />;
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-[#0F172A]">
            Direktori Pengguna & Hak Akses (RBAC)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Kelola akun staf internal Program Studi Teknik Informatika berdasarkan 5 peran resmi
            SIM Akreditasi.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Pengguna</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, email institusi, atau unit kerja..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A] focus:outline-none focus:border-[#2563EB]"
        >
          <option value="ALL">Semua Peran</option>
          {USER_ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Belum Ada Pengguna yang Sesuai"
              description="Tambahkan anggota tim akreditasi, dosen, atau pimpinan program studi."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="px-5 py-3">Pengguna</th>
                  <th className="px-4 py-3">Unit Kerja</th>
                  <th className="px-4 py-3">Peran RBAC</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {filtered.map((user) => (
                  <tr key={user.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#0F172A]">{user.fullName}</p>
                      <p className="text-xs text-[#64748B]">{user.email}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#334155]">{user.unit}</td>
                    <td className="px-4 py-3.5">
                      <RoleBadge role={user.role} />
                    </td>
                    <td className="px-4 py-3.5">
                      <AccountStatusBadge status={user.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(user)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] text-xs font-medium text-[#334155] hover:bg-slate-100 cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Ubah</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* RBAC Matrix Reference */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Shield className="w-4 h-4 text-[#2563EB]" />
          <h3 className="text-sm font-semibold text-[#0F172A]">
            Ringkasan Kewenangan 5 Peran Standar
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          {[
            {
              role: 'Super Admin',
              desc: 'Kelola pengguna, hak akses, instrumen, validasi akhir, dan audit trail.',
            },
            {
              role: 'Admin Prodi',
              desc: 'Kelola dokumen, tetapkan PIC, lakukan validasi akhir & kunci bukti, lihat laporan.',
            },
            {
              role: 'Tim Akreditasi',
              desc: 'Kelola dokumen sesuai kewenangan, pemeriksaan awal (Tahap 1), pantau progres.',
            },
            {
              role: 'Dosen/Staff',
              desc: 'Unggah & perbarui dokumen yang menjadi tanggung jawabnya sendiri.',
            },
            {
              role: 'Viewer/Pimpinan',
              desc: 'Akses baca dashboard, monitoring kelengkapan, dan laporan akreditasi.',
            },
          ].map((item) => (
            <div
              key={item.role}
              className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1.5"
            >
              <div className="flex items-center gap-1.5 font-semibold text-[#0F172A]">
                <Users className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>{item.role}</span>
              </div>
              <p className="text-[#64748B] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Modal */}
      {modalOpen ? (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#0F172A]">
                {editing ? 'Perbarui Pengguna' : 'Tambah Pengguna Baru'}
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
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  Nama Lengkap & Gelar
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  placeholder="Contoh: Dr. Budi Santoso, M.Kom."
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  Email Institusi
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="nama@informatika.ac.id"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">Unit Kerja</label>
                <input
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  required
                  placeholder="Contoh: Gugus Kendali Mutu Prodi TI"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">Peran</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] bg-white focus:outline-none focus:border-[#2563EB]"
                  >
                    {USER_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                {editing ? (
                  <div>
                    <label className="block text-xs font-medium text-[#334155] mb-1">
                      Status Akun
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as AccountStatus)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] bg-white focus:outline-none focus:border-[#2563EB]"
                    >
                      <option value="Aktif">Aktif</option>
                      <option value="Nonaktif">Nonaktif</option>
                    </select>
                  </div>
                ) : null}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#E2E8F0] text-xs font-semibold text-[#334155] hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>{editing ? 'Simpan Perubahan' : 'Simpan Pengguna'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
};
