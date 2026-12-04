'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  PlusCircle,
  Trash2,
  GitFork,
  Plug,
  Play,
  History,
  Database,
  Loader2,
  ArrowUpRight,
  ArrowRight,
  Key,
  Link2,
  Terminal,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { api } from '@/lib/api';
import { AUTH_CHANGE_EVENT, getToken } from '@/lib/auth';
import { Project } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Antigravity from '@/components/reactbits/Antigravity';
import StrokeText from '@/components/reactbits/StrokeText';
import BorderGlow from '@/components/reactbits/BorderGlow';
import { AnimatedContent } from '@/components/reactbits/AnimatedContent';
import { BrandLogo } from '@/components/BrandLogo';

type HeroPreviewTab = 'erd' | 'sql' | 'mongo';

const HERO_SQL = `CREATE TABLE IF NOT EXISTS "orders" (
  "id" UUID DEFAULT gen_random_uuid() NOT NULL,
  "user_id" UUID NOT NULL,
  "total_amount" DOUBLE PRECISION NOT NULL,
  PRIMARY KEY ("id")
);
ALTER TABLE "orders" ADD CONSTRAINT "fk_orders_user_id"
  FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE;`;

const HERO_MONGO = `{
  "collection": "orders",
  "validator": {
    "$jsonSchema": {
      "bsonType": "object",
      "required": ["user_id", "total_amount"],
      "properties": {
        "user_id": { "bsonType": "string" },
        "total_amount": { "bsonType": "double" }
      }
    }
  }
}`;

export default function HomePage() {
  const [hasToken, setHasToken] = useState<boolean | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [heroTab, setHeroTab] = useState<HeroPreviewTab>('erd');

  async function load() {
    const token = getToken();
    if (!token) {
      setHasToken(false);
      setLoading(false);
      return;
    }
    setHasToken(true);
    try {
      setLoading(true);
      const data = await api.listProjects();
      setProjects(data.projects);
      setError(null);
    } catch (err) {
      const msg = (err as Error).message;
      if (
        msg.toLowerCase().includes('authentication') ||
        msg.toLowerCase().includes('token')
      ) {
        setHasToken(false);
        return;
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const onAuthChange = () => load();
    window.addEventListener(AUTH_CHANGE_EVENT, onAuthChange);
    return () => window.removeEventListener(AUTH_CHANGE_EVENT, onAuthChange);
  }, []);

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete project "${name}"? This cannot be undone.`)) return;
    try {
      await api.deleteProject(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      alert((err as Error).message);
    }
  }

  // Logged-out Home Page with Antigravity WebGL2 background, StrokeText hero heading, and BorderGlow boxes
  if (hasToken === false) {
    return (
      <div className="-mx-4 -mt-6 sm:-mx-6">
        {/* Hero Section with Antigravity Background */}
        <section className="relative overflow-hidden border-b border-[#2E362E] bg-[#171A18] px-4 py-14 sm:px-8 sm:py-20">
          {/* Interactive Antigravity WebGL2 Background */}
          <div className="pointer-events-none absolute inset-0 z-0 opacity-75">
            <Antigravity
              colors={['#C6F277', '#8EC449', '#E8E9DF']}
              count={1300}
              magnetRadius={9}
              ringRadius={7}
              particleSize={0.9}
              ambient={0.22}
              autoAnimate={true}
              interactive={true}
              opacity={0.72}
            />
          </div>
          <div
            className="pointer-events-none absolute inset-0 z-0"
            style={{
              background:
                'radial-gradient(circle at 30% 45%, rgba(23,26,24,0.82) 0%, rgba(23,26,24,0.45) 55%, rgba(23,26,24,0.85) 100%)',
            }}
          />

          <div className="relative z-10 mx-auto grid max-w-[1400px] items-center gap-10 lg:grid-cols-12">
            {/* Left Column: StrokeText Hero Heading + CTA */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="min-w-0 space-y-6 lg:col-span-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[#353E35] bg-[#252B25]/90 px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-[#929A8E] backdrop-blur">
                <BrandLogo size={14} />
                AutoDB · Schema &amp; Migration Studio
              </div>

              <div className="space-y-1">
                <StrokeText
                  text="Automated"
                  strokeColor="#C6F277"
                  fillColor="#E8E9DF"
                  strokeWidth={1.5}
                  drawDuration={1.3}
                  fillDelay={0.15}
                  stagger={0.04}
                  fontSize={72}
                  fontWeight={800}
                  letterSpacing={-3}
                  hoverRedraw={true}
                  fillMode="wipe"
                  wipeFrom="left"
                />
                <StrokeText
                  text="Database."
                  strokeColor="#C6F277"
                  fillColor="#C6F277"
                  strokeWidth={1.5}
                  drawDuration={1.4}
                  fillDelay={0.25}
                  stagger={0.045}
                  fontSize={72}
                  fontWeight={800}
                  letterSpacing={-3}
                  hoverRedraw={true}
                  fillMode="wipe"
                  wipeFrom="left"
                />
              </div>

              <p className="max-w-lg text-sm leading-relaxed text-[#E8E9DF]/80 sm:text-base">
                Turn natural-language domain descriptions into normalized,
                Zod-validated ER diagrams. Inspect foreign keys, refine tables
                with AI or manually, and apply transactional migrations to{' '}
                <span className="font-medium text-[#C6F277]">Neon PostgreSQL</span>{' '}
                and <span className="font-medium text-[#C6F277]">MongoDB</span>.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/register">
                  <Button size="lg" className="px-6">
                    Get Started
                    <ArrowUpRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/login">
                  <Button variant="secondary" size="lg">
                    Sign in
                  </Button>
                </Link>
                <a
                  href="#workflow"
                  className="ml-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#929A8E] transition hover:text-[#C6F277]"
                >
                  How it works
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </div>
            </motion.div>

            {/* Right Column: Meaningful Database Workbench Preview Card wrapped in BorderGlow */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="min-w-0 lg:col-span-6"
            >
              <BorderGlow
                backgroundColor="#1E231F"
                borderRadius={20}
                glowColor="82 82 70"
                colors={['#C6F277', '#8EC449', '#E8E9DF']}
                glowIntensity={0.85}
                animated={true}
              >
                <div className="p-5 sm:p-6">
                  {/* Mock Prompt Input Header */}
                  <div className="rounded-xl border border-[#2E362E] bg-[#171A18] p-3.5">
                    <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#929A8E]">
                      <span className="flex items-center gap-1.5">
                        <Terminal className="h-3.5 w-3.5 text-[#C6F277]" />
                        Domain Prompt
                      </span>
                      <span className="text-[#C6F277]">Validated Schema</span>
                    </div>
                    <p className="mt-1.5 text-xs text-[#E8E9DF]">
                      &ldquo;Build an e-commerce database with users, orders,
                      products, and payments.&rdquo;
                    </p>
                  </div>

                  {/* Interactive Output Tabs (ERD | SQL DDL | MongoDB) */}
                  <div className="mt-4 flex items-center justify-between border-b border-[#2E362E] pb-2.5">
                    <div className="flex gap-1 rounded-lg bg-[#171A18] p-1">
                      {(
                        [
                          { id: 'erd', label: 'ER Graph' },
                          { id: 'sql', label: 'PostgreSQL DDL' },
                          { id: 'mongo', label: 'MongoDB Schema' },
                        ] as Array<{ id: HeroPreviewTab; label: string }>
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setHeroTab(tab.id)}
                          className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition ${
                            heroTab === tab.id
                              ? 'bg-[#C6F277] font-semibold text-[#171A18]'
                              : 'text-[#929A8E] hover:text-[#E8E9DF]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                    <span className="hidden font-mono text-[10px] text-[#929A8E] sm:inline">
                      AES-256-GCM · Transaction Safe
                    </span>
                  </div>

                  {heroTab === 'erd' ? (
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-[#C6F277]/50 bg-[#252B25] p-3">
                        <div className="flex items-center justify-between border-b border-[#313931] pb-2 text-xs font-semibold text-[#C6F277]">
                          <span>users</span>
                          <span className="font-mono text-[9px] text-[#929A8E]">
                            TABLE
                          </span>
                        </div>
                        <div className="mt-2 space-y-1.5 text-[11px] text-[#E8E9DF]">
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1">
                              <Key className="h-3 w-3 text-[#C6F277]" /> id
                            </span>
                            <span className="font-mono text-[#929A8E]">uuid</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>email</span>
                            <span className="font-mono text-[#929A8E]">
                              varchar(255)
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>created_at</span>
                            <span className="font-mono text-[#929A8E]">
                              timestamptz
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#353E35] bg-[#252B25] p-3">
                        <div className="flex items-center justify-between border-b border-[#313931] pb-2 text-xs font-semibold text-[#E8E9DF]">
                          <span>orders</span>
                          <span className="font-mono text-[9px] text-[#929A8E]">
                            TABLE
                          </span>
                        </div>
                        <div className="mt-2 space-y-1.5 text-[11px] text-[#E8E9DF]">
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1">
                              <Key className="h-3 w-3 text-[#C6F277]" /> id
                            </span>
                            <span className="font-mono text-[#929A8E]">uuid</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1">
                              <Link2 className="h-3 w-3 text-sky-400" /> user_id
                            </span>
                            <span className="font-mono text-[#C6F277]">
                              FK &rarr; users.id
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>total_amount</span>
                            <span className="font-mono text-[#929A8E]">
                              float8
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <pre className="mt-4 overflow-x-auto rounded-xl border border-[#2E362E] bg-[#141715] p-3.5 font-mono text-[11px] leading-relaxed text-[#C6F277]">
                      {heroTab === 'sql' ? HERO_SQL : HERO_MONGO}
                    </pre>
                  )}
                </div>
              </BorderGlow>
            </motion.div>
          </div>
        </section>

        {/* Full-Width Contrast Stack Strip */}
        <section className="border-b border-[#2E362E] bg-[#111412] px-4 py-5 sm:px-8">
          <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-6 font-mono text-xs font-semibold tracking-wider text-[#E8E9DF]/75 uppercase">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#C6F277]" />
              Neon PostgreSQL
            </span>
            <span>MongoDB</span>
            <span>Prisma ORM</span>
            <span>React Flow</span>
            <span>AES-256-GCM Vault</span>
            <span>Zod Validated</span>
          </div>
        </section>

        {/* Workflow Section using BorderGlow boxes */}
        <section
          id="workflow"
          className="bg-[#171A18] px-4 py-14 sm:px-8"
        >
          <div className="mx-auto max-w-[1400px] space-y-8">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="font-mono text-[11px] uppercase tracking-widest text-[#C6F277]">
                  End-to-End Architecture
                </span>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#E8E9DF] sm:text-3xl">
                  From prompt to confirmed production migration
                </h2>
              </div>
              <Link href="/register">
                <Button variant="outline">
                  Start building
                  <ArrowUpRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {[
                {
                  step: '01 / SYNTHESIS',
                  title: 'Prompt-to-Schema Generation',
                  desc: 'Describe your tables, constraints, and cardinalities. Output is normalized and strictly validated before rendering.',
                },
                {
                  step: '02 / WORKBENCH',
                  title: 'Interactive ER & AI Refinement',
                  desc: 'Inspect columns in the Schema Tree, drag entities, connect foreign keys, or use the PromptBar to refine schemas.',
                },
                {
                  step: '03 / EXECUTION',
                  title: 'Encrypted Vault & Script Preview',
                  desc: 'Test Neon PostgreSQL or MongoDB connections, store credentials with AES-256-GCM, and confirm DDL before running.',
                },
              ].map((card, i) => (
                <AnimatedContent key={card.step} delay={i * 70}>
                  <BorderGlow
                    backgroundColor="#252B25"
                    borderRadius={16}
                    glowColor="82 82 70"
                    colors={['#C6F277', '#8EC449', '#E8E9DF']}
                    glowIntensity={0.65}
                  >
                    <div className="flex h-full flex-col justify-between p-6">
                      <div>
                        <div className="font-mono text-[11px] font-semibold text-[#C6F277]">
                          {card.step}
                        </div>
                        <h3 className="mt-2.5 text-base font-semibold text-[#E8E9DF]">
                          {card.title}
                        </h3>
                        <p className="mt-2 text-xs leading-relaxed text-[#929A8E]">
                          {card.desc}
                        </p>
                      </div>
                    </div>
                  </BorderGlow>
                </AnimatedContent>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  }

  // Logged-in Workspace Dashboard
  return (
    <div className="space-y-6">
      <AnimatedContent>
        <BorderGlow
          backgroundColor="#252B25"
          borderRadius={18}
          glowColor="82 82 70"
          colors={['#C6F277', '#8EC449', '#E8E9DF']}
          glowIntensity={0.6}
        >
          <div className="flex flex-col justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-7">
            <div className="max-w-xl">
              <div className="font-mono text-[11px] uppercase tracking-widest text-[#929A8E]">
                Workspace
              </div>
              <div className="mt-1">
                <StrokeText
                  text="Build schemas."
                  strokeColor="#C6F277"
                  fillColor="#E8E9DF"
                  strokeWidth={1.2}
                  drawDuration={1.0}
                  fillDelay={0.1}
                  fontSize={36}
                  fontWeight={700}
                  letterSpacing={-1.5}
                />
              </div>
              <p className="mt-2 text-sm text-[#929A8E]">
                Open an existing project to inspect its ER workbench and
                migrations, or generate a new schema from a prompt.
              </p>
            </div>
            <Link href="/projects/new" className="shrink-0">
              <Button size="lg">
                Generate schema
                <ArrowUpRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </BorderGlow>
      </AnimatedContent>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {loading || hasToken === null ? (
        <div className="flex items-center justify-center py-20 text-[#929A8E]">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#C6F277]" />
          Loading projects...
        </div>
      ) : projects.length === 0 ? (
        <BorderGlow
          backgroundColor="#252B25"
          borderRadius={16}
          glowColor="82 82 70"
          colors={['#C6F277', '#8EC449', '#E8E9DF']}
        >
          <div className="p-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#313931] bg-[#171A18]">
              <BrandLogo size={28} />
            </div>
            <h2 className="mt-3 text-base font-semibold text-[#E8E9DF]">
              No projects yet
            </h2>
            <p className="mt-1 text-sm text-[#929A8E]">
              Describe your application in plain English to generate your first
              schema.
            </p>
            <Link href="/projects/new" className="mt-5 inline-block">
              <Button>
                <PlusCircle className="h-4 w-4" />
                Create Your First Project
              </Button>
            </Link>
          </div>
        </BorderGlow>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project, index) => {
            const entityCount = project.editedSchema?.entities?.length ?? 0;
            const latestMigration = project.migrations?.[0];

            return (
              <AnimatedContent key={project.id} delay={index * 35}>
                <BorderGlow
                  backgroundColor="#252B25"
                  borderRadius={16}
                  glowColor="82 82 70"
                  colors={['#C6F277', '#8EC449', '#E8E9DF']}
                  glowIntensity={0.55}
                  className="h-full"
                >
                  <div className="flex h-full flex-col justify-between p-5">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/projects/${project.id}/schema`}
                          className="text-base font-semibold tracking-tight text-[#E8E9DF] transition hover:text-[#C6F277]"
                        >
                          {project.name}
                        </Link>
                        <button
                          onClick={() => handleDelete(project.id, project.name)}
                          className="rounded-md p-1 text-[#929A8E] transition hover:bg-red-500/15 hover:text-red-300"
                          title="Delete project"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#929A8E]">
                        {project.prompt}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2">
                        <Badge variant="default">
                          {entityCount} {entityCount === 1 ? 'entity' : 'entities'}
                        </Badge>
                        <Badge variant="default">
                          {project._count?.connections ?? 0} connections
                        </Badge>
                        {latestMigration && (
                          <Badge
                            variant={
                              latestMigration.status === 'APPLIED'
                                ? 'lime'
                                : latestMigration.status === 'FAILED'
                                ? 'destructive'
                                : 'secondary'
                            }
                          >
                            {latestMigration.dbType} · {latestMigration.status}
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-2 border-t border-[#2E362E] pt-3 text-xs font-medium">
                      <Link
                        href={`/projects/${project.id}/schema`}
                        className="flex items-center justify-center gap-1 rounded-lg bg-[#171A18] py-1.5 text-[#E8E9DF] transition hover:bg-[#1E231F] hover:text-[#C6F277]"
                      >
                        <GitFork className="h-3.5 w-3.5" />
                        ER Diagram
                      </Link>
                      <Link
                        href={`/projects/${project.id}/connect`}
                        className="flex items-center justify-center gap-1 rounded-lg bg-[#171A18] py-1.5 text-[#E8E9DF] transition hover:bg-[#1E231F] hover:text-[#C6F277]"
                      >
                        <Plug className="h-3.5 w-3.5" />
                        Connect DB
                      </Link>
                      <Link
                        href={`/projects/${project.id}/migrate`}
                        className="flex items-center justify-center gap-1 rounded-lg bg-[#C6F277]/15 py-1.5 text-[#C6F277] transition hover:bg-[#C6F277]/25"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Migrate
                      </Link>
                      <Link
                        href={`/projects/${project.id}/history`}
                        className="flex items-center justify-center gap-1 rounded-lg bg-[#171A18] py-1.5 text-[#E8E9DF] transition hover:bg-[#1E231F] hover:text-[#C6F277]"
                      >
                        <History className="h-3.5 w-3.5" />
                        History
                      </Link>
                    </div>
                  </div>
                </BorderGlow>
              </AnimatedContent>
            );
          })}
        </div>
      )}
    </div>
  );
}
