const STYLES = {
  Active: 'bg-[#16A34A] text-[#121214] border-[#22C55E]',
  active: 'bg-[#16A34A] text-[#121214] border-[#22C55E]',
  Normal: 'bg-[#16A34A] text-[#121214] border-[#22C55E]',
  Low: 'bg-[#16A34A] text-[#121214] border-[#22C55E]',
  paid: 'bg-[#16A34A] text-[#121214] border-[#22C55E]',

  'Expiring Soon': 'bg-[#EA580C] text-[#121214] border-[#F97316]',
  Overweight: 'bg-[#EA580C] text-[#121214] border-[#F97316]',
  Medium: 'bg-[#EA580C] text-[#121214] border-[#F97316]',
  pending_verification: 'bg-[#EA580C] text-[#121214] border-[#F97316]',

  Expired: 'bg-[#DC2626] text-[#F4F4F5] border-[#EF4444]',
  Obese: 'bg-[#DC2626] text-[#F4F4F5] border-[#EF4444]',
  High: 'bg-[#DC2626] text-[#F4F4F5] border-[#EF4444]',
  inactive: 'bg-[#DC2626] text-[#F4F4F5] border-[#EF4444]',
  rejected: 'bg-[#DC2626] text-[#F4F4F5] border-[#EF4444]',

  Underweight: 'bg-[#2563EB] text-[#F4F4F5] border-[#3B82F6]',
  Frozen: 'bg-[#27272A] text-[#D4D4D8] border-[#3F3F46]',
  Pending: 'bg-[#27272A] text-[#A1A1AA] border-[#3F3F46]',
};

export default function StatusBadge({ label, className = '' }) {
  const style = STYLES[label] || 'bg-[#27272A] text-[#A1A1AA] border-[#3F3F46]';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded text-[11px] font-mono font-semibold uppercase tracking-wide border ${style} ${className}`}
    >
      {label}
    </span>
  );
}
