'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Loader2,
  Lock,
  Plug,
  Trash2,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { DatabaseConnection, Project, TargetDbType } from '@/lib/types';
import { ProjectTabs } from '@/components/ProjectTabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import BorderGlow from '@/components/reactbits/BorderGlow';

export default function ConnectDatabasePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [project, setProject] = useState<Project | null>(null);
  const [connections, setConnections] = useState<DatabaseConnection[]>([]);
  const [dbType, setDbType] = useState<TargetDbType>('POSTGRESQL');
  const [label, setLabel] = useState('Production DB');
  const [connectionString, setConnectionString] = useState('');

  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [validationMsg, setValidationMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  useEffect(() => {
    api
      .getProject(id)
      .then(({ project: p }) => {
        setProject(p);
        setConnections(p.connections || []);
      })
      .finally(() => setLoading(false));
  }, [id]);

  async function handleTest() {
    setTesting(true);
    setValidationMsg(null);
    try {
      const res = await api.validateConnection(id, {
        dbType,
        label,
        connectionString,
      });
      setValidationMsg({
        ok: true,
        text: `Connected successfully (${res.metadata})`,
      });
    } catch (err) {
      setValidationMsg({ ok: false, text: (err as Error).message });
    } finally {
      setTesting(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setValidationMsg(null);
    try {
      const { connection } = await api.saveConnection(id, {
        dbType,
        label,
        connectionString,
      });
      setConnections((prev) => [connection, ...prev]);
      setConnectionString('');
      setValidationMsg({
        ok: true,
        text: `Validated and encrypted connection "${connection.label}" saved.`,
      });
    } catch (err) {
      setValidationMsg({ ok: false, text: (err as Error).message });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(connId: string) {
    if (!confirm('Remove this database connection?')) return;
    await api.deleteConnection(connId);
    setConnections((prev) => prev.filter((c) => c.id !== connId));
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-[#9AA195]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#C6F277]" />
        Loading connections...
      </div>
    );
  }

  return (
    <div>
      <ProjectTabs projectId={id} projectName={project?.name} />

      <div className="grid gap-6 lg:grid-cols-12">
        <BorderGlow backgroundColor="#252B25" borderRadius={16} glowColor="82 82 70" colors={['#C6F277', '#8EC449', '#E8E9DF']} className="lg:col-span-7">
          <div className="p-6">
          <form onSubmit={handleSave} className="space-y-4">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#C6F277]" />
              <h2 className="text-base font-semibold text-[#E8E9DF]">
                Add Target Database Connection
              </h2>
            </div>
            <p className="text-xs text-[#9AA195]">
              Credentials are validated before saving and encrypted at rest with
              AES-256-GCM. Plaintext passwords are never stored.
            </p>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#9AA195]">
                Target Database Type
              </label>
              <div className="mt-2 grid grid-cols-2 gap-3">
                {(['POSTGRESQL', 'MONGODB'] as TargetDbType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setDbType(t);
                      setValidationMsg(null);
                    }}
                    className={`rounded-lg border px-4 py-2.5 text-sm font-medium transition ${
                      dbType === t
                        ? 'border-[#C6F277] bg-[#C6F277]/15 text-[#C6F277]'
                        : 'border-[#353E35] bg-[#171A18] text-[#9AA195] hover:border-[#445044] hover:text-[#E8E9DF]'
                    }`}
                  >
                    {t === 'POSTGRESQL' ? 'Neon PostgreSQL' : 'MongoDB'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#9AA195]">
                Connection Label
              </label>
              <Input
                type="text"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g., Staging Neon DB"
                className="mt-1.5"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#9AA195]">
                Connection String
              </label>
              <Input
                type="password"
                required
                value={connectionString}
                onChange={(e) => setConnectionString(e.target.value)}
                placeholder={
                  dbType === 'POSTGRESQL'
                    ? 'postgresql://user:password@host/dbname?sslmode=require'
                    : 'mongodb+srv://user:password@cluster.mongodb.net/dbname'
                }
                className="mt-1.5 font-mono"
              />
            </div>

            {validationMsg && (
              <div
                className={`flex items-start gap-2 rounded-lg border p-3 text-xs ${
                  validationMsg.ok
                    ? 'border-[#C6F277]/30 bg-[#C6F277]/10 text-[#C6F277]'
                    : 'border-red-500/30 bg-red-500/10 text-red-300'
                }`}
              >
                {validationMsg.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span>{validationMsg.text}</span>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={handleTest}
                disabled={testing || !connectionString}
              >
                {testing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plug className="h-4 w-4" />
                )}
                Test Connection
              </Button>
              <Button
                type="submit"
                disabled={saving || !connectionString}
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Validate &amp; Save Connection
              </Button>
            </div>
          </form>
          </div>
        </BorderGlow>

        <div className="space-y-4 lg:col-span-5">
          <BorderGlow backgroundColor="#252B25" borderRadius={16} glowColor="82 82 70" colors={['#C6F277', '#8EC449', '#E8E9DF']}>
            <div className="p-5">
            <h3 className="text-sm font-semibold text-[#E8E9DF]">
              Saved Connections ({connections.length})
            </h3>
            {connections.length === 0 ? (
              <p className="mt-3 text-xs text-[#9AA195]">
                No target database connected yet. Add one on the left to
                proceed.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {connections.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-lg border border-[#313931] bg-[#171A18] p-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-sm font-medium text-[#E8E9DF]">
                        <span>{c.label}</span>
                        <Badge variant="lime">{c.dbType}</Badge>
                      </div>
                      <p className="mt-0.5 font-mono text-xs text-[#9AA195]">
                        {c.hostMetadata}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDelete(c.id)}
                      className="rounded p-1.5 text-[#9AA195] transition hover:bg-red-500/15 hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {connections.length > 0 && (
              <Button
                onClick={() => router.push(`/projects/${id}/migrate`)}
                className="mt-4 w-full"
              >
                Proceed to Migration Preview
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
            </div>
          </BorderGlow>
        </div>
      </div>
    </div>
  );
}
