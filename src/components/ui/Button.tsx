import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  children: ReactNode;
}

export default function Button({ variant = 'primary', size = 'md', className = '', children, ...props }: ButtonProps) {
  const baseStyles = 'inline-flex items-center justify-center gap-2 font-bold rounded-lg transition focus:outline-none focus:ring-2 disabled:opacity-50';
  
  const variants = {
    primary: 'bg-[#D97706] text-white hover:bg-[#B45309] focus:ring-[#D97706]/20',
    secondary: 'border border-[#E5D9CC] bg-white text-[#3E2A20] hover:bg-[#FAF6F0] focus:ring-[#D97706]/20',
    ghost: 'bg-transparent text-[#6B5B4A] hover:bg-[#FAF6F0] focus:ring-[#D97706]/20',
    danger: 'bg-[#DC2626] text-white hover:bg-[#B91C1C] focus:ring-[#DC2626]/20',
  };
  
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2.5 text-base',
    lg: 'px-6 py-3 text-lg',
  };

  return (
    <button className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
}