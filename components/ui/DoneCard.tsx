import { cn } from '@/lib/utils';
import { ReactNode } from 'react';

interface DoneCardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
}

export function DoneCard({ children, className, hover = true, onClick }: DoneCardProps) {
  return (
    <div
      className={cn(
        'bg-card rounded-card p-4 shadow-card transition-shadow duration-200',
        hover && 'hover:shadow-card-hover',
        onClick && 'cursor-pointer',
        className
      )}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
