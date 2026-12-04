import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'secondary' | 'outline' | 'ghost' | 'destructive';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      default:
        'bg-[#C6F277] text-[#171A18] font-semibold hover:bg-[#D4F792] shadow-sm shadow-[#C6F277]/10',
      secondary:
        'bg-[#252B25] text-[#E8E9DF] border border-[#353E35] hover:bg-[#2F372F]',
      outline:
        'border border-[#353E35] bg-transparent text-[#E8E9DF] hover:bg-[#252B25]',
      ghost:
        'bg-transparent text-[#9AA195] hover:bg-[#252B25] hover:text-[#E8E9DF]',
      destructive:
        'bg-red-500/15 text-red-300 border border-red-500/30 hover:bg-red-500/25',
    };

    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      default: 'h-9 px-4 py-2 text-sm',
      sm: 'h-8 px-3 text-xs',
      lg: 'h-10 px-5 text-sm',
      icon: 'h-8 w-8 p-0',
    };

    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C6F277]/60 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
