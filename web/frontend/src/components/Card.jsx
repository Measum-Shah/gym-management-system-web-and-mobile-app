export default function Card({ title, subtitle, action, children, className = '' }) {
  return (
    <div className={`bg-[#1A1A1E] border-[1.5px] border-[#2E2E35] rounded-lg ${className}`}>
      {(title || action) && (
        <div className="px-5 py-3.5 border-b border-[#2E2E35] flex items-center justify-between gap-4">
          <div>
            {title && (
              <h3 className="text-base font-bold text-[#F4F4F5] font-display uppercase tracking-wide">{title}</h3>
            )}
            {subtitle && <p className="text-xs text-[#A1A1AA] mt-0.5">{subtitle}</p>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  );
}
