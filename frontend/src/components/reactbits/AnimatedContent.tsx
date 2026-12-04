'use client';

import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

export function AnimatedContent({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(t);
  }, [delay]);

  return (
    <div
      className={cn(
        'transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]',
        visible ? 'translate-y-0 opacity-100' : 'translate-y-2.5 opacity-0',
        className
      )}
    >
      {children}
    </div>
  );
}

export function ShinyText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  return (
    <span className={cn('text-[#E8E9DF]', className)}>
      {text}
    </span>
  );
}
