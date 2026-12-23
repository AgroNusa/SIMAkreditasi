import React from 'react';

interface KpiCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: React.ReactNode;
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
  onClick?: () => void;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  sublabel,
  icon,
  tone = 'neutral',
  onClick,
}) => {
  const iconTone: Record<NonNullable<KpiCardProps['tone']>, string> = {
    primary: 'bg-blue-50 text-[#2563EB]',
    success: 'bg-green-50 text-[#16A34A]',
    warning: 'bg-amber-50 text-[#D97706]',
    danger: 'bg-red-50 text-[#DC2626]',
    neutral: 'bg-slate-100 text-[#475569]',
  };

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full text-left bg-white border border-[#E2E8F0] rounded-xl p-5 transition-all ${
        onClick ? 'hover:border-[#2563EB] hover:shadow-sm cursor-pointer' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#64748B]">{label}</p>
          <p className="text-2xl font-bold text-[#0F172A] mt-1.5 tabular-nums">{value}</p>
          {sublabel ? (
            <p className="text-xs text-[#64748B] mt-1">{sublabel}</p>
          ) : null}
        </div>
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconTone[tone]}`}
        >
          {icon}
        </div>
      </div>
    </Wrapper>
  );
};
