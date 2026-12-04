'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Play,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  Plug,
} from 'lucide-react';
import { api } from '@/lib/api';
import {
  DatabaseConnection,
  MigrationRecord,
  Project,
  TargetDbType,
} from '@/lib/types';
import { ProjectTabs } from '@/components/ProjectTabs';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function MigrationPreviewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [project, setProject] = useState<Project | null>(null);
  const [connections, setConnections] = useState<DatabaseConnection[]>([]);
  const [selectedConnId, setSelectedConnId] = useState<string>('');
  const [previewDbType, setPreviewDbType] =
    useState<TargetDbType>('POSTGRESQL');
  const [script, setScript] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [applying, setApplying] = useState(false);
  const [result, setResult] = useState<MigrationRecord | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getProject(id)
      .then(async ({ project: p }) => {
        setProject(p);
        const conns = p.connections || [];
        setConnections(conns);
        const initialConn = conns[0];
        const dbType: TargetDbType = initialConn?.dbType || 'POSTGRESQL';
        if (initialConn) setSelectedConnId(initialConn.id);
        setPreviewDbType(dbType);

        const prev = await api.previewMigration(id, dbType);
        setScript(prev.script);
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [id]);

  async function refreshPreview(dbType: TargetDbType) {
    setPreviewDbType(dbType);
    setGenerating(true);
    setError(null);
    setConfirmed(false);
    try {
      const prev = await api.previewMigration(id, dbType);
      setScript(prev.script);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setGenerating(false);
    }
  }

  async function handleApply() {
    if (!selectedConnId || !confirmed) return;
    setApplying(true);
    setError(null);
    setResult(null);
    try {
      const { migration } = await api.applyMigration(id, {
        connectionId: selectedConnId,
        confirmed: true,
        script,
      });
      setResult(migration);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setApplying(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-[#9AA195]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#C6F277]" />
        Generating migration preview...
      </div>
    );
  }

  return (
    <div>
      <ProjectTabs projectId={id} projectName={project?.name} />

      <div className="space-y-5">
        <Card className="flex flex-wrap items-center justify-between gap-4 p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <label className="block text-xs font-medium text-[#9AA195]">
                Target Connection
              </label>
              {connections.length > 0 ? (
                <select
                  value={selectedConnId}
                  onChange={(e) => {
                    const conn = connections.find(
                      (c) => c.id === e.target.value
                    );
                    setSelectedConnId(e.target.value);
                    if (conn) refreshPreview(conn.dbType);
                  }}
                  className="mt-1 rounded-lg border border-[#353E35] bg-[#171A18] px-3 py-1.5 text-sm text-[#E8E9DF] focus:border-[#C6F277] focus:outline-none"
                >
                  {connections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label} ({c.dbType} · {c.hostMetadata})
                    </option>
                  ))}
                </select>
              ) : (
                <Link
                  href={`/projects/${id}/connect`}
                  className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-[#C6F277] hover:underline"
                >
                  <Plug className="h-4 w-4" />
                  Connect a database first
                </Link>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9AA195]">
                Preview Format
              </label>
              <div className="mt-1 flex gap-1.5">
                {(['POSTGRESQL', 'MONGODB'] as TargetDbType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => refreshPreview(t)}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                      previewDbType === t
                        ? 'bg-[#C6F277] text-[#171A18] font-semibold'
                        : 'bg-[#171A18] text-[#9AA195] hover:text-[#E8E9DF]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {generating && (
            <span className="flex items-center gap-1.5 text-xs text-[#9AA195]">
              <Loader2 className="h-4 w-4 animate-spin text-[#C6F277]" />
              Regenerating...
            </span>
          )}
        </Card>

        <div className="rounded-xl border border-[#313931] bg-[#111412] p-4 shadow-sm">
          <div className="mb-2 flex items-center justify-between text-xs text-[#9AA195]">
            <span>
              {previewDbType === 'POSTGRESQL'
                ? 'PostgreSQL SQL Migration Script'
                : 'MongoDB Collection & Index Plan (JSON)'}
            </span>
            <span>Review carefully before applying</span>
          </div>
          <pre className="max-h-[420px] overflow-auto font-mono text-xs leading-relaxed text-[#C6F277]">
            {script}
          </pre>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="flex items-center justify-between rounded-lg border border-[#C6F277]/40 bg-[#C6F277]/12 p-4 text-sm text-[#E8E9DF]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-[#C6F277]" />
              <span>
                Migration <strong className="text-[#C6F277]">{result.status}</strong>{' '}
                successfully!
              </span>
            </div>
            <Button
              size="sm"
              onClick={() => router.push(`/projects/${id}/history`)}
            >
              View Migration History
            </Button>
          </div>
        )}

        <div className="rounded-xl border border-[#C6F277]/30 bg-[#252B25] p-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#C6F277]" />
            <div className="flex-1 space-y-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[#E8E9DF]">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  className="accent-[#C6F277]"
                />
                I have reviewed the migration script above and confirm executing
                it on the selected target database.
              </label>

              <Button
                type="button"
                disabled={!selectedConnId || !confirmed || applying}
                onClick={handleApply}
              >
                {applying ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Applying Migration...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    Apply Migration
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
