'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Loader2, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { api } from '@/lib/api';
import { MigrationRecord, Project } from '@/lib/types';
import { ProjectTabs } from '@/components/ProjectTabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import BorderGlow from '@/components/reactbits/BorderGlow';

export default function ProjectHistoryPage() {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [migrations, setMigrations] = useState<MigrationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    api
      .getProject(id)
      .then(({ project: p }) => {
        setProject(p);
        setMigrations(p.migrations || []);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-[#9AA195]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#C6F277]" />
        Loading migration history...
      </div>
    );
  }

  return (
    <div>
      <ProjectTabs projectId={id} projectName={project?.name} />

      {migrations.length === 0 ? (
        <BorderGlow backgroundColor="#252B25" borderRadius={16} glowColor="82 82 70" colors={['#C6F277', '#8EC449', '#E8E9DF']}>
          <div className="p-12 text-center text-sm text-[#9AA195]">
            No migrations have been run for this project yet.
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
                      <span>{m.dbType}</span>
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
