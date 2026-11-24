import React from 'react';

export type BadgeVariant = 
  | 'verified' 
  | 'forest' 
  | 'mint' 
  | 'gold' 
  | 'success' 
  | 'warning' 
  | 'error' 
  | 'info' 
  | 'default';

export function Badge({ 
  children, 
  variant = 'default', 
  className = '',
  dot = false
}: { 
  children: React.ReactNode; 
  variant?: BadgeVariant; 
  className?: string;
  dot?: boolean;
}) {
  const variantStyles: Record<BadgeVariant, string> = {
    verified: 'bg-[#E8F5EF] text-[#0E382F] border border-[#0E382F]/15 font-semibold',
    forest: 'bg-[#0E382F] text-white font-medium shadow-xs',
    mint: 'bg-[#E9F3EE] text-[#1B4D3E] font-medium',
    gold: 'bg-[#FEF6E6] text-[#A66C00] border border-[#F4DCAC] font-semibold',
    success: 'bg-emerald-50 text-emerald-800 border border-emerald-200/70',
    warning: 'bg-amber-50 text-amber-800 border border-amber-200/70',
    error: 'bg-red-50 text-red-700 border border-red-200/70',
    info: 'bg-blue-50 text-blue-700 border border-blue-200/70',
    default: 'bg-[#F2F4ED] text-[#2D3748] border border-slate-200/60'
  };

  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs tracking-tight transition ${variantStyles[variant]} ${className}`}>
      {dot && (
        <span className={`w-1.5 h-1.5 rounded-full ${
          variant === 'forest' ? 'bg-emerald-300' :
          variant === 'gold' ? 'bg-[#D97706]' :
          variant === 'error' ? 'bg-red-500' :
          'bg-[#0E382F]'
        }`} />
      )}
      {children}
    </span>
  );
}
