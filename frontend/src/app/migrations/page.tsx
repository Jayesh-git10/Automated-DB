'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { api } from '@/lib/api';
import { MigrationRecord } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import BorderGlow from '@/components/reactbits/BorderGlow';
import StrokeText from '@/components/reactbits/StrokeText';

export default function GlobalMigrationsPage() {
  const [migrations, setMigrations] = useState<MigrationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    api
      .listAllMigrations()
      .then((d) => setMigrations(d.migrations))
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <StrokeText
          text="Migration History"
          strokeColor="#C6F277"
          fillColor="#E8E9DF"
          strokeWidth={1.2}
          drawDuration={1.0}
          fillDelay={0.1}
          fontSize={32}
          fontWeight={700}
          letterSpacing={-1.2}
        />
        <p className="mt-1 text-sm text-[#9AA195]">
          Audit log of all database migrations across your projects.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-[#9AA195]">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#C6F277]" />
          Loading migrations...
        </div>
      ) : migrations.length === 0 ? (
        <BorderGlow backgroundColor="#252B25" borderRadius={16} glowColor="82 82 70" colors={['#C6F277', '#8EC449', '#E8E9DF']}>
          <div className="p-12 text-center text-sm text-[#9AA195]">
            No migrations have been executed yet.
          </div>
        </BorderGlow>
      ) : (
        <div className="space-y-3">
          {migrations.map((m) => (
            <BorderGlow key={m.id} backgroundColor="#252B25" borderRadius={14} glowColor="82 82 70" colors={['#C6F277', '#8EC449', '#E8E9DF']}>
              <div className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  {m.status === 'APPLIED' ? (
                    <CheckCircle2 className="h-5 w-5 text-[#C6F277]" />
                  ) : m.status === 'FAILED' ? (
                    <XCircle className="h-5 w-5 text-red-400" />
                  ) : (
                    <Clock className="h-5 w-5 text-amber-400" />
                  )}
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#E8E9DF]">
                      {m.project ? (
                        <Link
                          href={`/projects/${m.project.id}/history`}
                          className="transition hover:text-[#C6F277]"
                        >
                          {m.project.name}
                        </Link>
                      ) : (
                        'Project'
                      )}
                      <Badge variant="default">{m.dbType}</Badge>
                      <Badge
                        variant={
                          m.status === 'APPLIED'
                            ? 'lime'
                            : m.status === 'FAILED'
                            ? 'destructive'
                            : 'secondary'
                        }
                      >
                        {m.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#9AA195]">
                      {m.connection
                        ? `${m.connection.label} (${m.connection.hostMetadata})`
                        : 'Connection removed'}{' '}
                      · {new Date(m.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setExpandedId(expandedId === m.id ? null : m.id)
                  }
                >
                  {expandedId === m.id ? 'Hide Script' : 'View Script'}
                </Button>
              </div>

              {m.errorMessage && (
                <div className="mt-3 rounded-md border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-300">
                  {m.errorMessage}
                </div>
              )}

              {expandedId === m.id && (
                <pre className="mt-3 max-h-72 overflow-auto rounded-lg border border-[#313931] bg-[#111412] p-3 font-mono text-xs text-[#C6F277]">
                  {m.script}
                </pre>
              )}
              </div>
            </BorderGlow>
          ))}
        </div>
      )}
    </div>
  );
}
