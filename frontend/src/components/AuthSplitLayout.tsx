'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import BorderGlow from '@/components/reactbits/BorderGlow';

const HIGHLIGHTS = [
  {
    quote:
      'Describe your tables in plain English and inspect every foreign key, unique index, and constraint before touching production.',
    author: 'Schema Synthesis',
    role: 'Zod-validated ER Graph Engine',
  },
  {
    quote:
      'Switch seamlessly between visual ER dragging, tree column exploration, and AI-guided incremental schema updates.',
    author: 'Atlas-Style Workbench',
    role: 'Neon PostgreSQL & MongoDB',
  },
  {
    quote:
      'Database credentials are encrypted with AES-256-GCM at rest and decrypted only during explicitly confirmed migrations.',
    author: 'Zero-Trust Vault',
    role: 'Transactional DDL Runner',
  },
];

export function AuthSplitLayout({
  mode,
  title,
  subtitle,
  name,
  setName,
  email,
  setEmail,
  password,
  setPassword,
  loading,
  error,
  onSubmit,
}: {
  mode: 'login' | 'register';
  title: string;
  subtitle: string;
  name?: string;
  setName?: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  loading: boolean;
  error: string | null;
  onSubmit: (e: React.FormEvent) => void;
}) {
  const [slide, setSlide] = useState(0);
  const active = HIGHLIGHTS[slide];

  return (
    <div className="relative mx-auto my-6 max-w-5xl">
      {/* Subtle Acid Lime + Graphite ambient backdrop frame (Image 2 framing) */}
      <div
        className="pointer-events-none absolute -inset-4 rounded-3xl opacity-35 blur-2xl"
        style={{
          background:
            'radial-gradient(circle at 20% 20%, rgba(198, 242, 119, 0.28), transparent 45%), radial-gradient(circle at 85% 80%, rgba(198, 242, 119, 0.16), transparent 50%)',
        }}
      />

      <BorderGlow
        backgroundColor="#252B25"
        borderRadius={20}
        glowColor="82 82 70"
        colors={['#C6F277', '#8EC449', '#E8E9DF']}
        glowIntensity={0.65}
      >
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="relative grid gap-6 p-5 sm:p-6 lg:grid-cols-12 lg:p-8"
        >
        {/* Left Form Panel */}
        <div className="flex min-w-0 flex-col justify-between py-2 lg:col-span-6 lg:pr-4">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-sm font-semibold tracking-tight text-[#E8E9DF]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#313931] bg-[#171A18] p-1.5">
                <BrandLogo size={24} />
              </span>
              <span>AutoDB</span>
            </Link>

            <h1 className="mt-7 text-2xl font-semibold tracking-tight text-[#E8E9DF]">
              {title}
            </h1>
            <p className="mt-1 text-xs text-[#929A8E]">{subtitle}</p>

            <form onSubmit={onSubmit} className="mt-7 space-y-4">
              {mode === 'register' && setName && (
                <div>
                  <label className="block text-xs font-medium text-[#E8E9DF]">
                    Full Name
                  </label>
                  <Input
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jane Doe"
                    className="mt-1.5 h-11 rounded-full bg-[#141715] px-4"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#E8E9DF]">
                  Email
                </label>
                <Input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="mt-1.5 h-11 rounded-full bg-[#141715] px-4"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#E8E9DF]">
                  Password
                </label>
                <Input
                  type="password"
                  required
                  minLength={mode === 'register' ? 6 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === 'register' ? 'At least 6 characters' : '••••••••'
                  }
                  className="mt-1.5 h-11 rounded-full bg-[#141715] px-4"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="mt-2 h-11 w-full rounded-full font-semibold"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === 'login' ? 'Sign in' : 'Create account'}
              </Button>
            </form>
          </div>

          <p className="mt-6 text-xs text-[#929A8E]">
            {mode === 'login' ? (
              <>
                New to AutoDB?{' '}
                <Link
                  href="/register"
                  className="font-semibold text-[#C6F277] hover:underline"
                >
                  Create an account
                </Link>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <Link
                  href="/login"
                  className="font-semibold text-[#C6F277] hover:underline"
                >
                  Sign in
                </Link>
              </>
            )}
          </p>
        </div>

        {/* Right Showcase Panel (Image 2 dark card + 3D starburst + overlapping bottom card) */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#2E362E] bg-[#141715] p-7 lg:col-span-6">
          {/* Animated 3D Rotating Starburst Graphic */}
          <motion.svg
            viewBox="0 0 200 200"
            className="pointer-events-none absolute -right-8 bottom-20 h-56 w-56 opacity-45"
            animate={{ rotate: 360 }}
            transition={{ duration: 45, repeat: Infinity, ease: 'linear' }}
          >
            {Array.from({ length: 12 }).map((_, idx) => {
              const angle = (idx * 30 * Math.PI) / 180;
              const x2 = 100 + Math.cos(angle) * 88;
              const y2 = 100 + Math.sin(angle) * 88;
              return (
                <line
                  key={idx}
                  x1="100"
                  y1="100"
                  x2={x2}
                  y2={y2}
                  stroke="#C6F277"
                  strokeWidth="1.2"
                />
              );
            })}
            <circle cx="100" cy="100" r="10" fill="#141715" stroke="#C6F277" />
          </motion.svg>

          <div className="relative z-10 space-y-5">
            <h2 className="text-2xl font-semibold leading-tight tracking-tight text-[#E8E9DF]">
              How engineers
              <br />
              ship schemas.
            </h2>

            <AnimatePresence mode="wait">
              <motion.div
                key={slide}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                <p className="text-sm leading-relaxed text-[#E8E9DF]/90">
                  &ldquo;{active.quote}&rdquo;
                </p>
                <div>
                  <div className="text-sm font-semibold text-[#C6F277]">
                    {active.author}
                  </div>
                  <div className="text-xs text-[#929A8E]">{active.role}</div>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  setSlide((s) => (s - 1 + HIGHLIGHTS.length) % HIGHLIGHTS.length)
                }
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#C6F277] text-[#171A18] transition hover:bg-[#D4F792]"
                aria-label="Previous highlight"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setSlide((s) => (s + 1) % HIGHLIGHTS.length)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#353E35] bg-[#252B25] text-[#E8E9DF] transition hover:border-[#C6F277]"
                aria-label="Next highlight"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Overlapping Highlight Card (Image 2 bottom-right callout) */}
          <motion.div
            whileHover={{ y: -3 }}
            className="relative z-10 mt-8 rounded-2xl bg-[#E8E9DF] p-5 text-[#171A18] shadow-xl"
          >
            <h3 className="text-sm font-bold leading-snug">
              Design ER graphs &amp; run safe migrations in minutes
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#252B25]/80">
              Connect Neon PostgreSQL or MongoDB with encrypted storage and
              instant DDL previews.
            </p>
          </motion.div>
        </div>
        </motion.div>
      </BorderGlow>
    </div>
  );
}
