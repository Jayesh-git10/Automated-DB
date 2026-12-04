import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'lime' | 'secondary' | 'destructive' | 'outline';
}

export function Badge({
  className,
  variant = 'default',
  ...props
}: BadgeProps) {
  const variants: Record<NonNullable<BadgeProps['variant']>, string> = {
    default: 'bg-[#171A18] text-[#E8E9DF] border border-[#353E35]',
    lime: 'bg-[#C6F277]/15 text-[#C6F277] border border-[#C6F277]/30',
    secondary: 'bg-[#1E231F] text-[#9AA195] border border-[#313931]',
    destructive: 'bg-red-500/15 text-red-300 border border-red-500/30',
    outline: 'bg-transparent text-[#9AA195] border border-[#353E35]',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium',
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
