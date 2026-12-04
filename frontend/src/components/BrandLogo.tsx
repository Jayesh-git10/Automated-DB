import React, { useId } from 'react';

export function BrandLogo({
  size = 28,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const gradId = `autodb-cube-grad-${uid}`;
  const topId = `autodb-cube-top-${uid}`;
  const leftId = `autodb-cube-left-${uid}`;
  const rightId = `autodb-cube-right-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="14" y1="8" x2="86" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C6F277" />
          <stop offset="100%" stopColor="#5DB81E" />
        </linearGradient>
        <clipPath id={topId}>
          <polygon points="50,10 86,30 50,50 14,30" />
        </clipPath>
        <clipPath id={leftId}>
          <polygon points="14,32 48,51 48,90 14,71" />
        </clipPath>
        <clipPath id={rightId}>
          <polygon points="52,51 86,32 86,71 52,90" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${topId})`} stroke={`url(#${gradId})`} strokeWidth="4" strokeLinecap="square">
        <line x1="8" y1="36" x2="62" y2="6" />
        <line x1="15" y1="41" x2="69" y2="11" />
        <line x1="22" y1="46" x2="76" y2="16" />
        <line x1="29" y1="51" x2="83" y2="21" />
        <line x1="36" y1="56" x2="90" y2="26" />
        <line x1="43" y1="61" x2="97" y2="31" />
      </g>

      <g clipPath={`url(#${leftId})`} stroke={`url(#${gradId})`} strokeWidth="4" strokeLinecap="square">
        <line x1="17" y1="28" x2="17" y2="94" />
        <line x1="24" y1="28" x2="24" y2="94" />
        <line x1="31" y1="28" x2="31" y2="94" />
        <line x1="38" y1="28" x2="38" y2="94" />
        <line x1="45" y1="28" x2="45" y2="94" />
      </g>

      <g clipPath={`url(#${rightId})`} stroke={`url(#${gradId})`} strokeWidth="4" strokeLinecap="square">
        <line x1="48" y1="55" x2="92" y2="30" />
        <line x1="48" y1="63" x2="92" y2="38" />
        <line x1="48" y1="71" x2="92" y2="46" />
        <line x1="48" y1="79" x2="92" y2="54" />
        <line x1="48" y1="87" x2="92" y2="62" />
        <line x1="48" y1="95" x2="92" y2="70" />
      </g>
    </svg>
  );
}
