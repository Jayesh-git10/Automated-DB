'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { GitFork, Plug, Play, History } from 'lucide-react';

export function ProjectTabs({
  projectId,
  projectName,
}: {
  projectId: string;
  projectName?: string;
}) {
  const pathname = usePathname();

  const tabs = [
    {
      href: `/projects/${projectId}/schema`,
      label: '1. Schema & ER Diagram',
      icon: GitFork,
    },
    {
      href: `/projects/${projectId}/connect`,
      label: '2. Database Connection',
      icon: Plug,
    },
    {
      href: `/projects/${projectId}/migrate`,
      label: '3. Migration Preview',
      icon: Play,
    },
    {
      href: `/projects/${projectId}/history`,
      label: '4. Migration History',
      icon: History,
    },
  ];

  return (
    <div className="mb-5 border-b border-[#313931] pb-4 sm:mb-6">
      {projectName && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-lg font-semibold tracking-tight text-[#E8E9DF] sm:text-xl">
            {projectName}
          </h1>
          <Link
            href="/"
            className="text-xs font-medium text-[#9AA195] transition hover:text-[#C6F277]"
          >
            &larr; Back to Dashboard
          </Link>
        </div>
      )}
      <div className="flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
        {tabs.map((tab) => {
          const active = pathname === tab.href;
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition sm:px-3.5 sm:text-sm ${
                active
                  ? 'bg-[#C6F277] font-semibold text-[#171A18] shadow-sm shadow-[#C6F277]/15'
                  : 'border border-[#313931] bg-[#252B25] text-[#9AA195] hover:border-[#445044] hover:text-[#E8E9DF]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              {tab.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
