import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
}

export default function Card({ children, className = '' }: CardProps) {
  return (
    <div className={`emaar-card rounded-xl border border-[#E5D9CC] bg-white p-6 ${className}`}>
      {children}
    </div>
  );
}