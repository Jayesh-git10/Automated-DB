'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Database01Icon } from '@hugeicons/core-free-icons';
import { api } from '@/lib/api';
import { Input } from '@/components/ui/input';
import BorderGlow from '@/components/reactbits/BorderGlow';
import StrokeText from '@/components/reactbits/StrokeText';
import PromptBar from '@/components/reactbits/PromptBar';
import LatticeLoader from '@/components/reactbits/LatticeLoader';
import { AnimatedContent } from '@/components/reactbits/AnimatedContent';

const EXAMPLES = [
  {
    name: 'E-Commerce Store',
    prompt:
      'Build an e-commerce database with users, products, categories, orders, order items, payments, and product reviews.',
  },
  {
    name: 'SaaS Project Tracker',
    prompt:
      'Design a project management SaaS with organizations, users, projects, tasks, comments, and activity logs.',
  },
  {
    name: 'Healthcare Clinic',
    prompt:
      'Create a clinic booking system with patients, doctors, appointments, prescriptions, and billing invoices.',
  },
];

export default function NewProjectPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [prompt, setPrompt] = useState('');
  const [status, setStatus] = useState<'idle' | 'working' | 'done' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate(text: string) {
    const cleanPrompt = text.trim();
    if (!cleanPrompt) return;
    const projectName =
      name.trim() ||
      cleanPrompt
        .split(/\s+/)
        .slice(0, 4)
        .join(' ')
        .replace(/[^a-zA-Z0-9\s-]/g, '') ||
      'Untitled Schema';

    setError(null);
    setStatus('working');
    try {
      const { project } = await api.createProject({
        name: projectName,
        prompt: cleanPrompt,
      });
      setStatus('done');
      setTimeout(() => {
        router.push(`/projects/${project.id}/schema`);
      }, 450);
    } catch (err) {
      setError((err as Error).message);
      setStatus('error');
    }
  }

  return (
    <AnimatedContent className="mx-auto max-w-2xl space-y-6 py-4">
      <div>
        <div className="font-mono text-[11px] uppercase tracking-widest text-[#929A8E]">
          New Project
        </div>
        <div className="mt-1">
          <StrokeText
            text="Initialize Schema"
            strokeColor="#C6F277"
            fillColor="#E8E9DF"
            strokeWidth={1.2}
            drawDuration={1.1}
            fillDelay={0.1}
            fontSize={36}
            fontWeight={700}
            letterSpacing={-1.5}
          />
        </div>
        <p className="mt-1 text-sm text-[#929A8E]">
          Name your project and describe your domain entities and relationships.
        </p>
      </div>

      <BorderGlow
        backgroundColor="#252B25"
        borderRadius={18}
        glowColor="82 82 70"
        colors={['#C6F277', '#8EC449', '#E8E9DF']}
        glowIntensity={0.65}
      >
        <div className="space-y-5 p-6">
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-[#929A8E]">
              Project Name
            </label>
            <Input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., E-Commerce Platform"
              className="mt-1.5"
            />
          </div>

          <div>
            <label className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#929A8E]">
              Schema Prompt
            </label>
            <PromptBar
              value={prompt}
              onValueChange={setPrompt}
              placeholder="Describe tables, fields, and relations (press Enter or click send)..."
              sources={[
                {
                  key: 'pg',
                  name: 'PostgreSQL',
                  description: 'Relational tables, FKs, UUID PKs',
                  icon: Database01Icon,
                },
                {
                  key: 'mongo',
                  name: 'MongoDB',
                  description: 'Collections & $jsonSchema validators',
                  icon: Database01Icon,
                },
              ]}
              commands={[
                { key: 'ecommerce', name: '/ecommerce', description: 'Users, products, orders, payments, reviews' },
                { key: 'saas', name: '/saas', description: 'Orgs, users, projects, tasks, logs' },
                { key: 'clinic', name: '/clinic', description: 'Patients, doctors, appointments, invoices' },
              ]}
              models={[{ key: 'groq', name: 'Groq OSS 20B', tag: 'Active' }]}
              efforts={['Fast', 'Balanced', 'Thorough']}
              busy={status === 'working'}
              onSend={(text) => handleGenerate(text)}
              background="#171A18"
              color="#E8E9DF"
              menuBackground="#252B25"
              sparkColor="#C6F277"
              width="100%"
            />
          </div>

          <div>
            <span className="text-xs font-medium text-[#929A8E]">
              Quick templates:
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex.name}
                  type="button"
                  onClick={() => {
                    setName(ex.name);
                    setPrompt(ex.prompt);
                  }}
                  className="rounded-lg border border-[#353E35] bg-[#171A18] px-3 py-1.5 text-xs font-medium text-[#E8E9DF] transition hover:border-[#C6F277]/50 hover:text-[#C6F277]"
                >
                  {ex.name}
                </button>
              ))}
            </div>
          </div>

          {status !== 'idle' && (
            <div className="rounded-xl border border-[#2E362E] bg-[#171A18] px-4 py-3">
              <LatticeLoader
                status={status === 'working' ? 'working' : status}
                label="Synthesizing schema & constraints"
                doneLabel="Schema synthesized in"
                errorLabel="Generation failed after"
                pattern="orbit"
                grid={3}
                shape="round"
                color="#E8E9DF"
                doneColor="#C6F277"
                errorColor="#f87171"
                glow={true}
                glowColor="#C6F277"
                fontSize={13}
                showTimer={true}
              />
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
              {error}
            </div>
          )}
        </div>
      </BorderGlow>
    </AnimatedContent>
  );
}
