'use client';

import React from 'react';

export function AbstractFlowVisual() {
  return (
    <div className="relative h-32 w-full overflow-hidden rounded-lg border border-[#2E362E] bg-[#141715]">
      <svg
        viewBox="0 0 420 128"
        fill="none"
        className="h-full w-full"
        preserveAspectRatio="xMidYMid slice"
      >
        {/* Subtle orthogonal structural grid */}
        <path
          d="M0 32 H420 M0 64 H420 M0 96 H420 M84 0 V128 M210 0 V128 M336 0 V128"
          stroke="#252B25"
          strokeWidth="1"
        />

        {/* Animated signal traces */}
        <path
          d="M20 96 C 90 96, 110 32, 180 32 L 260 32 C 310 32, 320 64, 400 64"
          stroke="#354035"
          strokeWidth="1.5"
        />
        <path
          d="M20 96 C 90 96, 110 32, 180 32 L 260 32 C 310 32, 320 64, 400 64"
          stroke="#C6F277"
          strokeWidth="1.75"
          strokeDasharray="10 38"
          className="animate-dash-flow"
        />

        <path
          d="M20 40 C 100 40, 140 96, 220 96 L 310 96 C 350 96, 365 40, 400 40"
          stroke="#2E362E"
          strokeWidth="1.2"
        />
        <path
          d="M20 40 C 100 40, 140 96, 220 96 L 310 96 C 350 96, 365 40, 400 40"
          stroke="#929A8E"
          strokeOpacity="0.6"
          strokeWidth="1.2"
          strokeDasharray="6 42"
          className="animate-dash-flow"
        />

        {/* Abstract geometric node anchors */}
        <g className="animate-pulse-ring" style={{ transformOrigin: '180px 32px' }}>
          <circle cx="180" cy="32" r="9" stroke="#C6F277" strokeOpacity="0.3" />
          <circle cx="180" cy="32" r="3.5" fill="#C6F277" />
        </g>

        <g className="animate-pulse-ring" style={{ transformOrigin: '260px 32px', animationDelay: '1.2s' }}>
          <circle cx="260" cy="32" r="8" stroke="#E8E9DF" strokeOpacity="0.2" />
          <circle cx="260" cy="32" r="3" fill="#E8E9DF" />
        </g>

        <circle cx="220" cy="96" r="3" fill="#929A8E" />
      </svg>
    </div>
  );
}

export function AbstractOrbitRings() {
  return (
    <div className="relative flex h-32 w-full items-center justify-center overflow-hidden rounded-lg border border-[#2E362E] bg-[#141715]">
      <svg viewBox="0 0 240 120" fill="none" className="h-full w-full">
        <ellipse
          cx="120"
          cy="60"
          rx="86"
          ry="28"
          stroke="#313931"
          strokeWidth="1"
          transform="rotate(-14 120 60)"
        />
        <ellipse
          cx="120"
          cy="60"
          rx="86"
          ry="28"
          stroke="#C6F277"
          strokeOpacity="0.55"
          strokeWidth="1.2"
          strokeDasharray="16 32"
          transform="rotate(-14 120 60)"
          className="animate-dash-flow"
        />
        <ellipse
          cx="120"
          cy="60"
          rx="58"
          ry="20"
          stroke="#353E35"
          strokeWidth="1"
          transform="rotate(20 120 60)"
        />
        <circle cx="120" cy="60" r="14" stroke="#C6F277" strokeOpacity="0.35" />
        <circle cx="120" cy="60" r="4" fill="#C6F277" />
      </svg>
    </div>
  );
}
