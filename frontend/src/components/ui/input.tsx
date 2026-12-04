import * as React from 'react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      'flex h-9 w-full rounded-lg border border-[#353E35] bg-[#171A18] px-3 py-1.5 text-sm text-[#E8E9DF] placeholder:text-[#6E766B] focus:border-[#C6F277] focus:outline-none focus:ring-1 focus:ring-[#C6F277]/60 disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex w-full rounded-lg border border-[#353E35] bg-[#171A18] px-3 py-2 text-sm text-[#E8E9DF] placeholder:text-[#6E766B] focus:border-[#C6F277] focus:outline-none focus:ring-1 focus:ring-[#C6F277]/60 disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  />
));
Textarea.displayName = 'Textarea';
