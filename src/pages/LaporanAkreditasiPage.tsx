import React, { useMemo } from 'react';
import { Download, Printer } from 'lucide-react';
import { useApp } from '../hooks/useApp';
import {
  calculateCompletenessMetrics,
  downloadCsvFile,
} from '../utils/completeness';
import { EmptyState, LoadingState } from '../components/common/FeedbackBanner';

export const LaporanAkreditasiPage: React.FC = () => {
  const {
    instruments,
    criteria,
    requirements,
    documents,
    selectedPeriod,
    loadingData,
    showToast,
  } = useApp();

  // Business Rule #12: Identical calculation to Dashboard & Monitoring
  const metrics = useMemo(
    () => calculateCompletenessMetrics(criteria, requirements, documents, selectedPeriod),
    [criteria, requirements, documents, selectedPeriod],
  );

  const activeInstrument = instruments.find((i) => i.status === 'Aktif') ?? instruments[0];

  const handleExportCsv = () => {
    const headers = [
      'Kode Kriteria',
      'Nama Kriteria',
      'Total Kebutuhan',
      'Tervalidasi',
      'Lulus Pemeriksaan Awal',
      'Menunggu Pemeriksaan',
      'Perlu Revisi',
      'Belum Tersedia',
      'Persentase Kelengkapan (%)',
    ];
    const rows = metrics.byCriterion.map((c) => [
      c.criterionCode,
      c.criterionName,
      String(c.totalRequirements),
      String(c.validatedCount),
      String(c.stage1PassedCount),
      String(c.waitingReviewCount),
      String(c.revisionCount),
      String(c.missingCount),
      `${c.percentage}%`,
    ]);
    downloadCsvFile(
      `Laporan_Akreditasi_TI_${selectedPeriod}.csv`,
      headers,
      rows,
    );
    showToast('success', 'Laporan progres akreditasi berhasil diekspor ke CSV.');
  };

  if (loadingData && criteria.length === 0) {
    return <LoadingState label="Menyusun laporan progres akreditasi..." />;
  }

  return (
    <div className="space-y-5">
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-base font-bold text-[#0F172A]">
            Laporan Progres Kesiapan Akreditasi
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Rekapitulasi resmi kelengkapan dokumen LAM INFOKOM periode{' '}
            <strong>{selectedPeriod === 'ALL' ? 'Semua Periode' : selectedPeriod}</strong> untuk
            pimpinan dan tim akreditasi.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={metrics.byCriterion.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-semibold text-[#0F172A] disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak / Simpan PDF</span>
          </button>
        </div>
      </div>

      {/* Printable Report Sheet */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 space-y-6">
        <div className="border-b border-[#E2E8F0] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              Program Studi Teknik Informatika
            </p>
            <h3 className="text-xl font-bold text-[#0F172A] mt-1">
              Laporan Kelengkapan Dokumen Akreditasi
            </h3>
            <p className="text-xs text-[#64748B] mt-1">
              Instrumen: {activeInstrument?.name ?? '—'} · Periode:{' '}
              {selectedPeriod === 'ALL' ? 'Semua Periode' : selectedPeriod}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs text-[#64748B]">Kesiapan Tervalidasi Keseluruhan</p>
            <p className="text-3xl font-bold text-[#16A34A] tabular-nums">
              {metrics.overallPercentage}%
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
          {[
            { label: 'Total Kebutuhan', val: metrics.totalRequirements, cls: 'text-[#0F172A]' },
            { label: 'Tervalidasi', val: metrics.validatedCount, cls: 'text-[#16A34A]' },
            { label: 'Lulus Tahap 1', val: metrics.stage1PassedCount, cls: 'text-[#2563EB]' },
            { label: 'Menunggu Periksa', val: metrics.waitingReviewCount, cls: 'text-[#D97706]' },
            {
              label: 'Revisi / Kosong',
              val: metrics.revisionCount + metrics.missingCount,
              cls: 'text-[#DC2626]',
            },
          ].map((box) => (
            <div
              key={box.label}
              className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3"
            >
              <p className="text-[11px] font-medium text-[#64748B]">{box.label}</p>
              <p className={`text-xl font-bold mt-1 tabular-nums ${box.cls}`}>{box.val}</p>
            </div>
          ))}
        </div>

        {metrics.byCriterion.length === 0 ? (
          <EmptyState
            title="Belum Ada Data Laporan"
            description="Tambahkan kriteria dan kebutuhan dokumen untuk menghasilkan tabel rekapitulasi."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-y border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="px-4 py-3">Kriteria</th>
                  <th className="px-3 py-3 text-center">Total</th>
                  <th className="px-3 py-3 text-center">Tervalidasi</th>
                  <th className="px-3 py-3 text-center">Tahap 1</th>
                  <th className="px-3 py-3 text-center">Antrean</th>
                  <th className="px-3 py-3 text-center">Revisi</th>
                  <th className="px-3 py-3 text-center">Kosong</th>
                  <th className="px-4 py-3 text-right">Capaian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {metrics.byCriterion.map((row) => (
                  <tr key={row.criterionId}>
                    <td className="px-4 py-3">
                      <span className="font-mono font-semibold text-[#0F172A] mr-2">
                        {row.criterionCode}
                      </span>
                      <span className="text-[#334155]">{row.criterionName}</span>
                    </td>
                    <td className="px-3 py-3 text-center tabular-nums">{row.totalRequirements}</td>
                    <td className="px-3 py-3 text-center tabular-nums font-semibold text-[#16A34A]">
                      {row.validatedCount}
                    </td>
                    <td className="px-3 py-3 text-center tabular-nums text-[#2563EB]">
                      {row.stage1PassedCount}
                    </td>
                    <td className="px-3 py-3 text-center tabular-nums text-[#D97706]">
                      {row.waitingReviewCount}
                    </td>
                    <td className="px-3 py-3 text-center tabular-nums text-[#DC2626]">
                      {row.revisionCount}
                    </td>
                    <td className="px-3 py-3 text-center tabular-nums text-[#64748B]">
                      {row.missingCount}
                    </td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums text-[#0F172A]">
                      {row.percentage}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="text-[11px] text-[#64748B] pt-2 border-t border-[#E2E8F0]">
          Dicetak dari SIM Akreditasi (Sistem Internal Prodi TI) pada{' '}
          {new Date().toLocaleString('id-ID')}. Definisi kelengkapan: persentase kebutuhan periode
          terpilih yang telah memiliki dokumen berstatus <strong>Tervalidasi</strong>.
        </p>
      </div>
    </div>
  );
};
