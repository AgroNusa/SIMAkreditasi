import React from 'react';
import { Check, Lock } from 'lucide-react';
import type { DocumentStatus } from '../../types';

const STEPS: Array<{ label: string; desc: string }> = [
  { label: 'Unggah Dokumen', desc: 'Menunggu Pemeriksaan' },
  { label: 'Pemeriksaan Awal', desc: 'Tim Akreditasi' },
  { label: 'Validasi Akhir', desc: 'Admin Prodi & Kunci' },
];

export const WorkflowSteps: React.FC<{ status: DocumentStatus }> = ({ status }) => {
  const currentStep =
    status === 'Tervalidasi'
      ? 3
      : status === 'Lulus Pemeriksaan Awal'
        ? 2
        : status === 'Menunggu Pemeriksaan' || status === 'Perlu Revisi'
          ? 1
          : 0;

  return (
    <div className="grid grid-cols-3 gap-2">
      {STEPS.map((step, idx) => {
        const stepNum = idx + 1;
        const done = currentStep > stepNum || (status === 'Tervalidasi' && stepNum === 3);
        const active = currentStep === stepNum && status !== 'Tervalidasi';
        const isRevision = status === 'Perlu Revisi' && stepNum === 1;

        return (
          <div
            key={step.label}
            className={`rounded-lg border p-2.5 text-xs ${
              done
                ? 'bg-green-50 border-green-200 text-[#16A34A]'
                : isRevision
                  ? 'bg-red-50 border-red-200 text-[#DC2626]'
                  : active
                    ? 'bg-blue-50 border-blue-200 text-[#2563EB]'
                    : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B]'
            }`}
          >
            <div className="flex items-center gap-1.5 font-semibold">
              {done ? (
                stepNum === 3 ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )
              ) : (
                <span className="w-4 h-4 rounded-full border border-current inline-flex items-center justify-center text-[10px]">
                  {stepNum}
                </span>
              )}
              <span className="truncate">{step.label}</span>
            </div>
            <p className="text-[11px] opacity-80 mt-0.5 truncate">{step.desc}</p>
          </div>
        );
      })}
    </div>
  );
};
