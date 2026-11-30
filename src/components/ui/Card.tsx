import React from 'react';

export function Card({ 
  children, 
  className = '',
  hover = false
}: { 
  children: React.ReactNode; 
  className?: string;
  hover?: boolean;
}) {
  return (
    <div className={`bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_2px_10px_rgba(14,56,47,0.03)] overflow-hidden transition-all duration-200 ${
      hover ? 'hover:shadow-[0_8px_24px_rgba(14,56,47,0.08)] hover:-translate-y-0.5' : ''
    } ${className}`}>
      {children}
    </div>
  );
}

export function CardHeader({ 
  title, 
  description, 
  actions,
  badge
}: { 
  title: string; 
  description?: string; 
  actions?: React.ReactNode;
  badge?: React.ReactNode;
}) {
  return (
    <div className="px-6 py-5 border-b border-[#E2E8F0] flex flex-col sm:flex-row gap-4 sm:justify-between sm:items-center bg-white">
      <div>
        <div className="flex items-center gap-2.5">
          <h3 className="text-lg font-bold text-[#233876] tracking-tight">{title}</h3>
          {badge}
        </div>
        {description && <p className="text-xs text-[#64748B] mt-1">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function CardContent({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`p-6 ${className}`}>{children}</div>;
}
