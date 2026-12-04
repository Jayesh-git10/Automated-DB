'use client';

import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Database, GitFork, ShieldCheck, Layers } from 'lucide-react';

export function IsometricEngine3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);

  const springX = useSpring(mx, { stiffness: 120, damping: 18 });
  const springY = useSpring(my, { stiffness: 120, damping: 18 });

  const rotateX = useTransform(springY, [-0.5, 0.5], [10, -8]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-14, 14]);
  const bgRotateX = useTransform(springY, [-0.5, 0.5], [4, -3]);
  const bgRotateY = useTransform(springX, [-0.5, 0.5], [-5, 5]);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    mx.set((e.clientX - rect.left) / rect.width - 0.5);
    my.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  function handleMouseLeave() {
    mx.set(0);
    my.set(0);
  }

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative flex h-[470px] w-full items-center justify-center overflow-visible select-none"
      style={{ perspective: '1200px' }}
    >
      {/* Center Acid Lime Backdrop Pillar (Image 1 signature structure) */}
      <motion.div
        className="absolute inset-x-8 bottom-0 top-3 rounded-2xl bg-[#C6F277] shadow-2xl shadow-[#C6F277]/15 sm:inset-x-10"
        style={{ rotateX: bgRotateX, rotateY: bgRotateY }}
      >
        <div
          className="h-full w-full rounded-2xl opacity-20"
          style={{
            backgroundImage: 'radial-gradient(#171A18 1.1px, transparent 1.1px)',
            backgroundSize: '18px 18px',
          }}
        />
      </motion.div>

      {/* Spring-driven 3D Isometric Machine */}
      <motion.div
        className="relative z-10 h-full w-full"
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Floating 3D isometric badge tiles */}
        <motion.div
          animate={{ y: [-4, 5, -4] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute right-10 top-5 flex gap-2.5 sm:right-14"
          style={{ transform: 'translateZ(75px)' }}
        >
          {[
            { icon: Database, label: 'PG' },
            { icon: Layers, label: 'MDB' },
            { icon: GitFork, label: 'ERD' },
            { icon: ShieldCheck, label: 'AES' },
          ].map((item, i) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.label}
                whileHover={{ y: -6, scale: 1.06 }}
                className="flex h-11 w-11 flex-col items-center justify-center rounded-xl border-2 border-[#171A18] bg-[#E8E9DF] text-[#171A18] shadow-[3px_4px_0px_#171A18]"
                style={{ transform: `translateY(${i % 2 === 0 ? -5 : 5}px)` }}
              >
                <Icon className="h-4 w-4" />
                <span className="font-mono text-[8px] font-bold">
                  {item.label}
                </span>
              </motion.div>
            );
          })}
        </motion.div>

        {/* Main Isometric SVG Machine */}
        <svg
          viewBox="0 0 460 430"
          fill="none"
          className="h-full w-full drop-shadow-[0_20px_28px_rgba(0,0,0,0.4)]"
          style={{ transform: 'translateZ(42px)' }}
        >
          <path
            d="M150 290 C 125 305, 115 320, 125 335"
            stroke="#171A18"
            strokeWidth="2.5"
          />
          <path
            d="M312 245 C 348 258, 362 272, 348 286"
            stroke="#171A18"
            strokeWidth="2.5"
          />
          <path
            d="M312 245 C 348 258, 362 272, 348 286"
            stroke="#C6F277"
            strokeWidth="2"
            strokeDasharray="6 18"
            className="animate-dash-flow"
          />

          {/* Isometric Server Base with Checkerboard Matrix */}
          <g>
            <polygon
              points="230,335 335,280 230,225 125,280"
              fill="#171A18"
              opacity="0.32"
              transform="translate(0, 18)"
            />
            <polygon
              points="135,258 230,308 230,342 135,292"
              fill="#252B25"
              stroke="#171A18"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <polygon
              points="230,308 325,258 325,292 230,342"
              fill="#171A18"
              stroke="#171A18"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <polygon
              points="230,208 325,258 230,308 135,258"
              fill="#E8E9DF"
              stroke="#171A18"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />

            {Array.from({ length: 4 }).map((_, row) =>
              Array.from({ length: 4 }).map((__, col) => {
                const cx = 230 + (col - row) * 16;
                const cy = 232 + (col + row) * 8.5;
                const active = (row + col) % 2 === 0;
                return (
                  <polygon
                    key={`${row}-${col}`}
                    points={`${cx},${cy} ${cx + 13},${cy + 7} ${cx},${cy + 14} ${cx - 13},${cy + 7}`}
                    fill={active ? '#C6F277' : '#252B25'}
                    stroke="#171A18"
                    strokeWidth="1.2"
                  />
                );
              })
            )}

            <rect x="275" y="294" width="6" height="14" rx="1.5" fill="#C6F277" />
            <rect x="285" y="289" width="6" height="14" rx="1.5" fill="#E8E9DF" />
            <rect x="295" y="284" width="6" height="14" rx="1.5" fill="#C6F277" opacity="0.5" />
          </g>

          {/* 3D Floating Schema Cylinder Drum */}
          <motion.g
            animate={{ y: [-4, 3, -4] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ellipse
              cx="198"
              cy="176"
              rx="42"
              ry="52"
              transform="rotate(-24 198 176)"
              fill="#252B25"
              stroke="#171A18"
              strokeWidth="2.5"
            />
            <path
              d="M178 132 L278 184 A42 52 -24 0 1 240 264 L142 212 Z"
              fill="#E8E9DF"
              stroke="#171A18"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M196 142 L254 172 C242 198, 224 220, 200 228 L146 200 C166 190, 184 168, 196 142 Z"
              fill="#171A18"
              stroke="#C6F277"
              strokeWidth="1.8"
            />
            <line x1="186" y1="162" x2="232" y2="186" stroke="#C6F277" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="176" y1="176" x2="216" y2="197" stroke="#E8E9DF" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
            <line x1="166" y1="190" x2="204" y2="210" stroke="#929A8E" strokeWidth="2" strokeLinecap="round" />

            <ellipse
              cx="266"
              cy="218"
              rx="36"
              ry="46"
              transform="rotate(-24 266 218)"
              fill="#252B25"
              stroke="#171A18"
              strokeWidth="2.5"
            />
            <ellipse
              cx="270"
              cy="220"
              rx="20"
              ry="26"
              transform="rotate(-24 270 220)"
              fill="#C6F277"
              stroke="#171A18"
              strokeWidth="2"
            />
            <ellipse
              cx="272"
              cy="221"
              rx="8"
              ry="11"
              transform="rotate(-24 272 221)"
              fill="#171A18"
            />
          </motion.g>

          {/* Left Floating Cube */}
          <motion.g
            animate={{ y: [3, -5, 3] }}
            transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <polygon points="75,235 102,220 129,235 102,250" fill="#E8E9DF" stroke="#171A18" strokeWidth="2" />
            <polygon points="75,235 102,250 102,278 75,263" fill="#252B25" stroke="#171A18" strokeWidth="2" />
            <polygon points="102,250 129,235 129,263 102,278" fill="#171A18" stroke="#171A18" strokeWidth="2" />
            <circle cx="102" cy="235" r="5" fill="#C6F277" stroke="#171A18" strokeWidth="1.5" />
          </motion.g>

          {/* Bottom-Left Terminal Wedge */}
          <g>
            <polygon points="98,332 146,306 184,328 136,354" fill="#C6F277" stroke="#171A18" strokeWidth="2.2" />
            <polygon points="98,332 136,354 136,368 98,346" fill="#252B25" stroke="#171A18" strokeWidth="2.2" />
            <polygon points="136,354 184,328 184,342 136,368" fill="#171A18" stroke="#171A18" strokeWidth="2.2" />
            <line x1="118" y1="334" x2="150" y2="317" stroke="#171A18" strokeWidth="2" strokeLinecap="round" />
          </g>

          {/* Bottom-Center Joystick Controller */}
          <g>
            <polygon points="212,356 244,339 276,356 244,373" fill="#E8E9DF" stroke="#171A18" strokeWidth="2.2" />
            <polygon points="212,356 244,373 244,388 212,371" fill="#252B25" stroke="#171A18" strokeWidth="2.2" />
            <polygon points="244,373 276,356 276,371 244,388" fill="#171A18" stroke="#171A18" strokeWidth="2.2" />
            <line x1="244" y1="355" x2="244" y2="326" stroke="#171A18" strokeWidth="4" strokeLinecap="round" />
            <circle cx="244" cy="321" r="8" fill="#C6F277" stroke="#171A18" strokeWidth="2" />
          </g>

          {/* Bottom-Right Satellite Port */}
          <motion.g
            animate={{ y: [-2, 4, -2] }}
            transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ellipse cx="348" cy="288" rx="18" ry="10" fill="#252B25" stroke="#171A18" strokeWidth="2" />
            <circle cx="348" cy="286" r="5" fill="#C6F277" />
          </motion.g>
        </svg>
      </motion.div>
    </div>
  );
}

export function Hero3DScene({ compact = false }: { compact?: boolean }) {
  if (!compact) {
    return <IsometricEngine3D />;
  }

  // Compact 3D tilted mini-engine for the logged-in dashboard header
  return (
    <motion.div
      whileHover={{ rotateX: 4, rotateY: -6, scale: 1.01 }}
      transition={{ type: 'spring', stiffness: 180, damping: 20 }}
      className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-xl border border-[#2E362E] bg-[#141715]"
      style={{ perspective: '900px' }}
    >
      <div className="bg-dot-matrix absolute inset-0 opacity-60" />
      <div className="relative z-10 flex items-center gap-4">
        <motion.div
          animate={{ rotateY: [0, 360] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
          className="flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-[#C6F277] bg-[#252B25] shadow-lg shadow-[#C6F277]/15"
        >
          <Database className="h-9 w-9 text-[#C6F277]" />
        </motion.div>
        <div className="space-y-1.5 font-mono text-[11px]">
          <div className="flex items-center gap-2 text-[#E8E9DF]">
            <span className="h-2 w-2 rounded-full bg-[#C6F277]" />
            SCHEMA_ENGINE :: READY
          </div>
          <div className="text-[#929A8E]">TARGET: POSTGRESQL | MONGODB</div>
          <div className="text-[#929A8E]">VAULT: AES-256-GCM</div>
        </div>
      </div>
    </motion.div>
  );
}
