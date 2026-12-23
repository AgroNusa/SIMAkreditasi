import React, { useMemo, useState } from 'react';
import { Download, History, Search } from 'lucide-react';
import { useApp } from '../hooks/useApp';
import { downloadCsvFile, formatDateTimeID } from '../utils/completeness';
import { AuditActionBadge, RoleBadge } from '../components/common/StatusBadge';
import { EmptyState, LoadingState } from '../components/common/FeedbackBanner';
import type { AuditActionType } from '../types';

const ACTION_TYPES: AuditActionType[] = [
  'Validasi Akhir',
  'Pemeriksaan Awal',
  'Unggah Dokumen',
  'Minta Revisi',
  'Kelola Pengguna',
  'Pembaruan Metadata',
  'Kelola Instrumen',
];

export const AuditTrailPage: React.FC = () => {
  const { auditLogs, loadingData, showToast } = useApp();

  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<string>('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditLogs.filter((log) => {
      const matchAction = actionFilter === 'ALL' || log.actionType === actionFilter;
      const matchDate = !dateFilter || log.dateStr === dateFilter;
      const matchQuery =
        !q ||
        log.actorName.toLowerCase().includes(q) ||
        log.targetName.toLowerCase().includes(q) ||
        log.description.toLowerCase().includes(q);
      return matchAction && matchDate && matchQuery;
    });
  }, [auditLogs, search, actionFilter, dateFilter]);

  const handleExport = () => {
    downloadCsvFile(
      `Audit_Trail_SIM_Akreditasi.csv`,
      ['Waktu', 'Tanggal', 'Aktor', 'Peran', 'Jenis Aksi', 'Target', 'Deskripsi'],
      filtered.map((l) => [
        formatDateTimeID(l.createdAt),
        l.dateStr,
        l.actorName,
        l.actorRole,
        l.actionType,
        l.targetName,
        l.description,
      ]),
    );
    showToast('success', 'Log audit trail berhasil diekspor ke CSV.');
  };

  if (loadingData && auditLogs.length === 0) {
    return <LoadingState label="Memuat log audit trail..." />;
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-[#0F172A] flex items-center justify-center shrink-0">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">Audit Trail Aktivitas Sistem</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Catatan permanen (immutable) seluruh aktivitas penting pengguna di PostgreSQL untuk
              akuntabilitas akreditasi.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleExport}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] disabled:opacity-50 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Ekspor Log CSV</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="relative md:col-span-6">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari aktor, nama dokumen target, atau deskripsi aktivitas..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-none focus:border-[#2563EB]"
          />
        </div>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="md:col-span-3 px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] bg-white"
        >
          <option value="ALL">Semua Jenis Aksi</option>
          {ACTION_TYPES.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="md:col-span-3 px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] bg-white"
        />
      </div>

      {/* Audit Log Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Belum Ada Catatan Audit"
              description="Aktivitas unggah, pemeriksaan, validasi, dan pengelolaan sistem akan tercatat otomatis di sini."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="px-5 py-3">Waktu</th>
                  <th className="px-4 py-3">Aktor & Peran</th>
                  <th className="px-4 py-3">Jenis Aksi</th>
                  <th className="px-4 py-3">Objek Target</th>
                  <th className="px-5 py-3">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-5 py-3.5 text-xs font-mono text-[#475569] whitespace-nowrap">
                      {formatDateTimeID(log.createdAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="text-xs font-semibold text-[#0F172A]">{log.actorName}</p>
                      <div className="mt-1">
                        <RoleBadge role={log.actorRole} />
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <AuditActionBadge action={log.actionType} />
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-[#0F172A]">
                      {log.targetName}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#475569] max-w-md">
                      {log.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
