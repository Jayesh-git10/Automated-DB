'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  Node,
  Edge,
  Connection,
  MarkerType,
  OnNodeDrag,
  ReactFlowInstance,
  useNodesState,
} from '@xyflow/react';
import {
  Plus,
  Trash2,
  Save,
  ArrowRight,
  Loader2,
  Check,
  Link2,
  Sparkles,
  LayoutGrid,
  SlidersHorizontal,
  Search,
  ChevronDown,
  ChevronRight,
  Table2,
  Key,
  Columns3,
} from 'lucide-react';
import { api } from '@/lib/api';
import { buildMongoPreview, buildSqlPreview } from '@/lib/schemaPreview';
import {
  Cardinality,
  DatabaseSchema,
  FieldType,
  Project,
  SchemaEntity,
  SchemaField,
  SchemaRelationship,
} from '@/lib/types';
import { Database01Icon } from '@hugeicons/core-free-icons';
import { ProjectTabs } from '@/components/ProjectTabs';
import { EntityNode } from '@/components/EntityNode';
import PromptBar from '@/components/reactbits/PromptBar';
import LatticeLoader from '@/components/reactbits/LatticeLoader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';

const FIELD_TYPES: FieldType[] = [
  'uuid',
  'string',
  'text',
  'integer',
  'float',
  'boolean',
  'timestamp',
  'json',
];

const CARDINALITIES: Cardinality[] = [
  'one-to-one',
  'one-to-many',
  'many-to-many',
];

const AI_SUGGESTIONS = [
  'Add created_at and updated_at timestamps to all tables',
  'Add a notifications table linked to users',
  'Add soft-delete deleted_at column to main entities',
];

const nodeTypes = { entity: EntityNode };

function computeGridLayout(entities: SchemaEntity[]): SchemaEntity[] {
  const cols = Math.max(2, Math.min(3, Math.ceil(Math.sqrt(entities.length))));
  return entities.map((ent, idx) => ({
    ...ent,
    position: {
      x: 60 + (idx % cols) * 430,
      y: 60 + Math.floor(idx / cols) * 380,
    },
  }));
}

type LeftTab = 'tree' | 'ai';
type CanvasTab = 'erd' | 'sql' | 'mongo' | 'json';

export default function SchemaEditorPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [project, setProject] = useState<Project | null>(null);
  const [schema, setSchema] = useState<DatabaseSchema | null>(null);
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [leftTab, setLeftTab] = useState<LeftTab>('tree');
  const [canvasTab, setCanvasTab] = useState<CanvasTab>('erd');
  const [mobilePane, setMobilePane] = useState<'tree' | 'canvas' | 'inspector'>('canvas');
  const [showManualEditor, setShowManualEditor] = useState(true);
  const [treeSearch, setTreeSearch] = useState('');
  const [expandedTables, setExpandedTables] = useState<Record<string, boolean>>({});
  const [rfInstance, setRfInstance] = useState<ReactFlowInstance | null>(null);

  const [aiPrompt, setAiPrompt] = useState('');
  const [aiStatus, setAiStatus] = useState<'idle' | 'working' | 'done' | 'error'>('idle');
  const [aiHistory, setAiHistory] = useState<string[]>([]);
  const aiLoading = aiStatus === 'working';

  const [relSource, setRelSource] = useState('');
  const [relSourceField, setRelSourceField] = useState('');
  const [relTarget, setRelTarget] = useState('');
  const [relTargetField, setRelTargetField] = useState('id');
  const [relCardinality, setRelCardinality] =
    useState<Cardinality>('one-to-many');

  useEffect(() => {
    api
      .getProject(id)
      .then(({ project: p }) => {
        setProject(p);
        setSchema(p.editedSchema);
        if (p.editedSchema.entities.length > 0) {
          setSelectedEntityId(p.editedSchema.entities[0].id);
          setRelSource(p.editedSchema.entities[0].name);
          setRelTarget(
            p.editedSchema.entities[1]?.name || p.editedSchema.entities[0].name
          );
          const initialExpanded: Record<string, boolean> = {};
          p.editedSchema.entities.slice(0, 3).forEach((e) => {
            initialExpanded[e.id] = true;
          });
          setExpandedTables(initialExpanded);
        }
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [id]);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);

  useEffect(() => {
    if (!schema) {
      setNodes([]);
      return;
    }
    setNodes((prevNodes) => {
      const prevMap = new Map(prevNodes.map((n) => [n.id, n]));
      const cols = Math.max(
        2,
        Math.min(3, Math.ceil(Math.sqrt(schema.entities.length)))
      );
      return schema.entities.map((ent, idx) => {
        const existing = prevMap.get(ent.id);
        return {
          ...existing,
          id: ent.id,
          type: 'entity',
          position: ent.position ||
            existing?.position || {
              x: 60 + (idx % cols) * 430,
              y: 60 + Math.floor(idx / cols) * 380,
            },
          data: {
            entity: ent,
            selected: ent.id === selectedEntityId,
          },
        };
      });
    });
  }, [schema, selectedEntityId, setNodes]);

  const edges: Edge[] = useMemo(() => {
    if (!schema) return [];
    const byName = new Map(schema.entities.map((e) => [e.name, e.id]));
    return schema.relationships
      .map((rel) => {
        const sourceId = byName.get(rel.sourceEntity);
        const targetId = byName.get(rel.targetEntity);
        if (!sourceId || !targetId) return null;
        return {
          id: rel.id,
          source: sourceId,
          target: targetId,
          type: 'smoothstep',
          label: `${rel.sourceField} → ${rel.targetField} (${rel.cardinality})`,
          animated: true,
          style: { stroke: '#C6F277', strokeWidth: 2 },
          labelStyle: { fontSize: 10, fontWeight: 500, fill: '#E8E9DF' },
          labelBgStyle: { fill: '#252B25', fillOpacity: 0.96 },
          labelBgPadding: [6, 3] as [number, number],
          labelBgBorderRadius: 4,
          markerEnd: { type: MarkerType.ArrowClosed, color: '#C6F277' },
        } as Edge;
      })
      .filter((e): e is Edge => e !== null);
  }, [schema]);

  const onNodeDragStop: OnNodeDrag = useCallback((_event, node) => {
    setSchema((prev) =>
      prev
        ? {
            ...prev,
            entities: prev.entities.map((e) =>
              e.id === node.id ? { ...e, position: node.position } : e
            ),
          }
        : prev
    );
  }, []);

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!schema || !connection.source || !connection.target) return;
      const sourceEnt = schema.entities.find((e) => e.id === connection.source);
      const targetEnt = schema.entities.find((e) => e.id === connection.target);
      if (!sourceEnt || !targetEnt || sourceEnt.id === targetEnt.id) return;

      const suggestedField = `${targetEnt.name.replace(/s$/, '')}_id`;
      const hasField = sourceEnt.fields.some((f) => f.name === suggestedField);

      const newRel: SchemaRelationship = {
        id: `rel_${Date.now()}`,
        sourceEntity: sourceEnt.name,
        sourceField: hasField ? suggestedField : sourceEnt.fields[0]?.name || 'id',
        targetEntity: targetEnt.name,
        targetField: 'id',
        cardinality: 'one-to-many',
      };

      setSchema((prev) =>
        prev
          ? { ...prev, relationships: [...prev.relationships, newRel] }
          : prev
      );
    },
    [schema]
  );

  const selectedEntity = useMemo(
    () => schema?.entities.find((e) => e.id === selectedEntityId) || null,
    [schema, selectedEntityId]
  );

  const filteredEntities = useMemo(() => {
    if (!schema) return [];
    const q = treeSearch.trim().toLowerCase();
    if (!q) return schema.entities;
    return schema.entities.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.fields.some((f) => f.name.toLowerCase().includes(q))
    );
  }, [schema, treeSearch]);

  const liveSql = useMemo(
    () => (schema ? buildSqlPreview(schema) : ''),
    [schema]
  );
  const liveMongo = useMemo(
    () => (schema ? buildMongoPreview(schema) : ''),
    [schema]
  );

  function focusEntity(entity: SchemaEntity) {
    setSelectedEntityId(entity.id);
    setCanvasTab('erd');
    setMobilePane('canvas');
    if (rfInstance && entity.position) {
      rfInstance.setCenter(entity.position.x + 150, entity.position.y + 120, {
        zoom: 0.9,
        duration: 350,
      });
    }
  }

  function handleAutoLayout() {
    if (!schema) return;
    const laidOut = computeGridLayout(schema.entities);
    setSchema({ ...schema, entities: laidOut });
    setTimeout(() => {
      rfInstance?.fitView({ padding: 0.18, minZoom: 0.55, maxZoom: 1.05 });
    }, 60);
  }

  const aiSources = useMemo(
    () =>
      (schema?.entities || []).map((ent) => ({
        key: ent.id,
        name: ent.name,
        description: `${ent.fields.length} columns`,
        icon: Database01Icon,
      })),
    [schema]
  );

  async function runAiRefine(instruction: string) {
    if (!schema || !instruction.trim()) return;
    setAiStatus('working');
    setError(null);
    try {
      const { project: updated } = await api.aiEditSchema(id, {
        instruction: instruction.trim(),
        currentSchema: schema,
      });
      setProject(updated);
      setSchema(updated.editedSchema);
      setAiHistory((prev) => [instruction.trim(), ...prev].slice(0, 6));
      setAiPrompt('');
      setAiStatus('done');
      if (
        updated.editedSchema.entities.length > 0 &&
        !updated.editedSchema.entities.some((ent) => ent.id === selectedEntityId)
      ) {
        setSelectedEntityId(updated.editedSchema.entities[0].id);
      }
      setTimeout(() => {
        rfInstance?.fitView({ padding: 0.18, minZoom: 0.55, maxZoom: 1.05 });
      }, 100);
    } catch (err) {
      setError((err as Error).message);
      setAiStatus('error');
    }
  }

  function addEntity() {
    if (!schema) return;
    const idx = schema.entities.length + 1;
    const newEntity: SchemaEntity = {
      id: `ent_${Date.now()}`,
      name: `table_${idx}`,
      position: {
        x: 80 + (idx % 3) * 430,
        y: 80 + Math.floor(idx / 3) * 380,
      },
      fields: [
        {
          id: `fld_${Date.now()}_pk`,
          name: 'id',
          type: 'uuid',
          primaryKey: true,
          required: true,
          unique: true,
          foreignKey: null,
        },
      ],
    };
    setSchema({ ...schema, entities: [...schema.entities, newEntity] });
    setSelectedEntityId(newEntity.id);
    setExpandedTables((prev) => ({ ...prev, [newEntity.id]: true }));
    setShowManualEditor(true);
    setMobilePane('inspector');
  }

  function removeEntity(entityId: string) {
    if (!schema || schema.entities.length <= 1) {
      alert('Schema must have at least one entity.');
      return;
    }
    const target = schema.entities.find((e) => e.id === entityId);
    const remaining = schema.entities.filter((e) => e.id !== entityId);
    const remainingRels = target
      ? schema.relationships.filter(
          (r) =>
            r.sourceEntity !== target.name && r.targetEntity !== target.name
        )
      : schema.relationships;
    setSchema({ entities: remaining, relationships: remainingRels });
    if (selectedEntityId === entityId) {
      setSelectedEntityId(remaining[0]?.id || null);
    }
  }

  function updateEntityName(entityId: string, newName: string) {
    if (!schema) return;
    const cleaned = newName.replace(/[^a-zA-Z0-9_]/g, '_').toLowerCase();
    const oldName = schema.entities.find((e) => e.id === entityId)?.name;
    setSchema({
      entities: schema.entities.map((e) =>
        e.id === entityId ? { ...e, name: cleaned } : e
      ),
      relationships: schema.relationships.map((r) => ({
        ...r,
        sourceEntity: r.sourceEntity === oldName ? cleaned : r.sourceEntity,
        targetEntity: r.targetEntity === oldName ? cleaned : r.targetEntity,
      })),
    });
  }

  function addField(entityId: string) {
    if (!schema) return;
    const newField: SchemaField = {
      id: `fld_${Date.now()}`,
      name: `column_${Date.now().toString().slice(-3)}`,
      type: 'string',
      primaryKey: false,
      required: true,
      unique: false,
      foreignKey: null,
    };
    setSchema({
      ...schema,
      entities: schema.entities.map((e) =>
        e.id === entityId ? { ...e, fields: [...e.fields, newField] } : e
      ),
    });
  }

  function updateField(
    entityId: string,
    fieldId: string,
    patch: Partial<SchemaField>
  ) {
    if (!schema) return;
    setSchema({
      ...schema,
      entities: schema.entities.map((e) =>
        e.id === entityId
          ? {
              ...e,
              fields: e.fields.map((f) =>
                f.id === fieldId ? { ...f, ...patch } : f
              ),
            }
          : e
      ),
    });
  }

  function removeField(entityId: string, fieldId: string) {
    if (!schema) return;
    setSchema({
      ...schema,
      entities: schema.entities.map((e) => {
        if (e.id !== entityId) return e;
        if (e.fields.length <= 1) {
          alert('An entity must have at least one field.');
          return e;
        }
        return { ...e, fields: e.fields.filter((f) => f.id !== fieldId) };
      }),
    });
  }

  function addRelationship() {
    if (
      !schema ||
      !relSource ||
      !relTarget ||
      !relSourceField ||
      !relTargetField
    )
      return;
    const newRel: SchemaRelationship = {
      id: `rel_${Date.now()}`,
      sourceEntity: relSource,
      sourceField: relSourceField,
      targetEntity: relTarget,
      targetField: relTargetField,
      cardinality: relCardinality,
    };
    setSchema({
      ...schema,
      relationships: [...schema.relationships, newRel],
    });
  }

  function removeRelationship(relId: string) {
    if (!schema) return;
    setSchema({
      ...schema,
      relationships: schema.relationships.filter((r) => r.id !== relId),
    });
  }

  async function handleSave(andProceed = false) {
    if (!schema) return;
    setSaving(true);
    setError(null);
    try {
      const { project: updated } = await api.saveSchema(id, schema);
      setProject(updated);
      setSchema(updated.editedSchema);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
      if (andProceed) {
        router.push(`/projects/${id}/connect`);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-[#929A8E]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#C6F277]" />
        Loading workbench...
      </div>
    );
  }

  if (!project || !schema) {
    return (
      <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
        {error || 'Project not found'}
      </div>
    );
  }

  return (
    <div>
      <ProjectTabs projectId={id} projectName={project.name} />

      {error && (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* IDE Workbench Container modeled on Image 3 */}
      <div className="overflow-hidden rounded-xl border border-[#2E362E] bg-[#1E231F] shadow-2xl">
        {/* Workbench Action Header */}
        <div className="flex flex-col gap-3 border-b border-[#2E362E] bg-[#252B25] px-3 py-2.5 sm:px-4 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
          {/* Canvas Mode Tabs (Image 3: ERD | SQL Plan | MongoDB | JSON) */}
          <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-[#171A18] p-1">
            {(
              [
                { id: 'erd', label: 'ERD' },
                { id: 'sql', label: 'SQL Plan' },
                { id: 'mongo', label: 'MongoDB Plan' },
                { id: 'json', label: 'Schema JSON' },
              ] as Array<{ id: CanvasTab; label: string }>
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setCanvasTab(t.id);
                  setMobilePane('canvas');
                }}
                className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1 text-xs font-medium transition ${
                  canvasTab === t.id
                    ? 'bg-[#C6F277] font-semibold text-[#171A18]'
                    : 'text-[#929A8E] hover:text-[#E8E9DF]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {aiStatus !== 'idle' && (
              <div className="rounded-lg border border-[#353E35] bg-[#171A18] px-2.5 py-1">
                <LatticeLoader
                  status={aiStatus === 'working' ? 'working' : aiStatus}
                  label="Updating ER"
                  doneLabel="ER updated in"
                  errorLabel="Update failed after"
                  pattern="orbit"
                  grid={3}
                  cellSize={4}
                  gap={2}
                  fontSize={11}
                  color="#E8E9DF"
                  doneColor="#C6F277"
                  errorColor="#f87171"
                  glow={true}
                  glowColor="#C6F277"
                />
              </div>
            )}
            <Button variant="secondary" size="sm" onClick={addEntity}>
              <Plus className="h-3.5 w-3.5" />
              Add Table
            </Button>
            <Button variant="secondary" size="sm" onClick={handleAutoLayout}>
              <LayoutGrid className="h-3.5 w-3.5" />
              Auto-Layout
            </Button>
            <Button
              variant={showManualEditor ? 'default' : 'secondary'}
              size="sm"
              onClick={() => setShowManualEditor((v) => !v)}
              className="hidden lg:inline-flex"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {showManualEditor ? 'Hide Inspector' : 'Edit Manually'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleSave(false)}
              disabled={saving}
            >
              {savedNotice ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#C6F277]" />
                  Saved
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  Save
                </>
              )}
            </Button>
            <Button size="sm" onClick={() => handleSave(true)} disabled={saving}>
              Connect DB
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        {/* Mobile/Tablet Pane Switcher */}
        <div className="grid grid-cols-3 border-b border-[#2E362E] bg-[#171A18] p-1 lg:hidden">
          {[
            { id: 'tree', label: 'Tree & AI' },
            { id: 'canvas', label: 'ER Canvas' },
            { id: 'inspector', label: 'Edit Table' },
          ].map((pane) => (
            <button
              key={pane.id}
              type="button"
              onClick={() => setMobilePane(pane.id as 'tree' | 'canvas' | 'inspector')}
              className={`rounded-md py-1.5 text-xs font-medium transition ${
                mobilePane === pane.id
                  ? 'bg-[#252B25] text-[#C6F277]'
                  : 'text-[#929A8E] hover:text-[#E8E9DF]'
              }`}
            >
              {pane.label}
            </button>
          ))}
        </div>

        {/* 3-Pane IDE Body */}
        <div className="grid lg:grid-cols-12">
          {/* Left Pane (Image 3 Schema Tree + AI Assistant Switcher) */}
          <div
            className={`${
              mobilePane === 'tree' ? 'flex' : 'hidden'
            } h-[520px] min-w-0 flex-col border-b border-[#2E362E] bg-[#1E231F] lg:col-span-3 lg:flex lg:h-[710px] lg:border-b-0 lg:border-r`}
          >
            <div className="grid grid-cols-2 border-b border-[#2E362E] p-1.5">
              <button
                type="button"
                onClick={() => setLeftTab('tree')}
                className={`rounded-md py-1.5 text-xs font-medium transition ${
                  leftTab === 'tree'
                    ? 'bg-[#252B25] text-[#C6F277]'
                    : 'text-[#929A8E] hover:text-[#E8E9DF]'
                }`}
              >
                Schema Tree ({schema.entities.length})
              </button>
              <button
                type="button"
                onClick={() => setLeftTab('ai')}
                className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-medium transition ${
                  leftTab === 'ai'
                    ? 'bg-[#252B25] text-[#C6F277]'
                    : 'text-[#929A8E] hover:text-[#E8E9DF]'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                AI Assistant
              </button>
            </div>

            {leftTab === 'tree' ? (
              <div className="flex flex-1 flex-col overflow-hidden">
                {/* Search input matching Image 3 */}
                <div className="border-b border-[#2E362E] p-2.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#929A8E]" />
                    <Input
                      type="text"
                      value={treeSearch}
                      onChange={(e) => setTreeSearch(e.target.value)}
                      placeholder="Search tables or columns..."
                      className="h-8 pl-8 text-xs"
                    />
                  </div>
                </div>

                {/* Expandable Table & Column Tree */}
                <div className="flex-1 overflow-y-auto p-2 text-xs">
                  <div className="mb-1.5 flex items-center gap-1.5 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[#929A8E]">
                    <Table2 className="h-3.5 w-3.5 text-[#C6F277]" />
                    <span>Tables ({filteredEntities.length})</span>
                  </div>

                  <div className="space-y-0.5">
                    {filteredEntities.map((ent) => {
                      const isExpanded = expandedTables[ent.id] ?? false;
                      const isSelected = ent.id === selectedEntityId;
                      return (
                        <div key={ent.id}>
                          <div
                            className={`flex items-center justify-between rounded-md px-2 py-1.5 transition ${
                              isSelected
                                ? 'bg-[#C6F277]/15 text-[#C6F277]'
                                : 'text-[#E8E9DF] hover:bg-[#252B25]'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setExpandedTables((prev) => ({
                                  ...prev,
                                  [ent.id]: !isExpanded,
                                }));
                                focusEntity(ent);
                              }}
                              className="flex flex-1 items-center gap-1.5 text-left font-medium"
                            >
                              {isExpanded ? (
                                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#929A8E]" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#929A8E]" />
                              )}
                              <Table2 className="h-3.5 w-3.5 shrink-0 text-[#C6F277]" />
                              <span className="truncate">{ent.name}</span>
                            </button>
                            <span className="font-mono text-[10px] text-[#929A8E]">
                              {ent.fields.length}
                            </span>
                          </div>

                          {isExpanded && (
                            <div className="ml-4 border-l border-[#2E362E] pl-2.5 pt-1 pb-1.5">
                              <div className="mb-1 flex items-center gap-1 text-[10px] font-medium text-[#929A8E]">
                                <Columns3 className="h-3 w-3" />
                                <span>Columns</span>
                              </div>
                              <div className="space-y-1">
                                {ent.fields.map((f) => (
                                  <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => focusEntity(ent)}
                                    className="flex w-full items-center justify-between rounded px-1.5 py-0.5 text-[11px] text-[#E8E9DF] hover:bg-[#252B25]"
                                  >
                                    <span className="flex items-center gap-1.5 truncate">
                                      {f.primaryKey ? (
                                        <Key className="h-3 w-3 shrink-0 text-[#C6F277]" />
                                      ) : f.foreignKey ? (
                                        <Link2 className="h-3 w-3 shrink-0 text-sky-400" />
                                      ) : (
                                        <span className="h-1.5 w-1.5 rounded-full bg-[#3E493E]" />
                                      )}
                                      <span className="truncate">{f.name}</span>
                                    </span>
                                    <span className="font-mono text-[10px] text-[#929A8E]">
                                      {f.type}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              /* Left AI Assistant Tab with PromptBar + LatticeLoader */
              <div className="flex flex-1 flex-col overflow-y-auto p-3.5">
                <p className="text-xs leading-relaxed text-[#929A8E]">
                  Modify the active ER diagram with natural language. Type{' '}
                  <span className="font-mono text-[#C6F277]">@</span> to
                  reference tables or{' '}
                  <span className="font-mono text-[#C6F277]">/</span> for
                  commands.
                </p>

                <div className="mt-3">
                  <PromptBar
                    value={aiPrompt}
                    onValueChange={setAiPrompt}
                    placeholder="Ask AI to update ER schema..."
                    sources={aiSources}
                    commands={[
                      { key: 'add-table', name: '/add-table', description: 'Add a new entity & PK' },
                      { key: 'add-relation', name: '/add-relation', description: 'Connect two entities with FK' },
                      { key: 'timestamps', name: '/timestamps', description: 'Add created_at & updated_at' },
                      { key: 'normalize', name: '/normalize', description: 'Extract join tables & indexes' },
                    ]}
                    models={[{ key: 'groq', name: 'Groq OSS 20B', tag: 'Active' }]}
                    efforts={['Fast', 'Balanced', 'Thorough']}
                    busy={aiLoading}
                    onSend={(text) => runAiRefine(text)}
                    background="#171A18"
                    color="#E8E9DF"
                    menuBackground="#252B25"
                    sparkColor="#C6F277"
                    width="100%"
                  />
                </div>

                {aiStatus !== 'idle' && (
                  <div className="mt-3 rounded-lg border border-[#2E362E] bg-[#171A18] px-3 py-2.5">
                    <LatticeLoader
                      status={aiStatus === 'working' ? 'working' : aiStatus}
                      label="Refining ER diagram"
                      doneLabel="Updated ER in"
                      errorLabel="Failed after"
                      pattern="ripple"
                      grid={3}
                      color="#E8E9DF"
                      doneColor="#C6F277"
                      errorColor="#f87171"
                      glow={true}
                      glowColor="#C6F277"
                      fontSize={12}
                    />
                  </div>
                )}

                <div className="mt-4">
                  <span className="text-[11px] font-medium text-[#929A8E]">
                    Quick instructions:
                  </span>
                  <div className="mt-1.5 flex flex-col gap-1.5">
                    {AI_SUGGESTIONS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setAiPrompt(s)}
                        className="rounded-lg border border-[#2E362E] bg-[#171A18] px-2.5 py-1.5 text-left text-[11px] text-[#929A8E] transition hover:border-[#C6F277]/40 hover:text-[#E8E9DF]"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {aiHistory.length > 0 && (
                  <div className="mt-4 border-t border-[#2E362E] pt-3">
                    <span className="text-[11px] font-medium text-[#929A8E]">
                      Applied Updates:
                    </span>
                    <ul className="mt-1.5 space-y-1 text-[11px]">
                      {aiHistory.map((item, i) => (
                        <li
                          key={i}
                          className="rounded-md border border-[#C6F277]/20 bg-[#C6F277]/10 px-2 py-1 text-[#C6F277]"
                        >
                          ✓ {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Center Pane: ERD Canvas or Live Code Views */}
          <div
            className={`${
              mobilePane === 'canvas' ? 'block' : 'hidden'
            } h-[480px] min-w-0 bg-[#141715] sm:h-[580px] lg:block lg:h-[710px] ${
              showManualEditor ? 'lg:col-span-6' : 'lg:col-span-9'
            }`}
          >
            {canvasTab === 'erd' ? (
              <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={nodeTypes}
                onInit={setRfInstance}
                onNodesChange={onNodesChange}
                onNodeDragStop={onNodeDragStop}
                onConnect={onConnect}
                onNodeClick={(_e, node) => {
                  setSelectedEntityId(node.id);
                  setShowManualEditor(true);
                }}
                minZoom={0.25}
                maxZoom={1.5}
                fitView
                fitViewOptions={{ padding: 0.18, minZoom: 0.55, maxZoom: 1.05 }}
              >
                <Background
                  variant={BackgroundVariant.Dots}
                  gap={18}
                  size={1.2}
                  color="#2D352D"
                />
                <Controls />
                <MiniMap
                  zoomable
                  pannable
                  nodeColor="#C6F277"
                  maskColor="rgba(23, 26, 24, 0.7)"
                />
              </ReactFlow>
            ) : (
              <div className="h-full overflow-auto p-5">
                <pre className="font-mono text-xs leading-relaxed text-[#C6F277]">
                  {canvasTab === 'sql'
                    ? liveSql
                    : canvasTab === 'mongo'
                    ? liveMongo
                    : JSON.stringify(schema, null, 2)}
                </pre>
              </div>
            )}
          </div>

          {/* Right Pane: Manual Schema Inspector */}
          {(showManualEditor || mobilePane === 'inspector') && (
            <div
              className={`${
                mobilePane === 'inspector' ? 'block' : 'hidden'
              } h-[520px] min-w-0 space-y-4 overflow-y-auto border-t border-[#2E362E] bg-[#1E231F] p-3.5 ${
                showManualEditor ? 'lg:block' : 'lg:hidden'
              } lg:col-span-3 lg:h-[710px] lg:border-l lg:border-t-0`}
            >
              {selectedEntity && (
                <Card className="p-3.5">
                  <div className="flex items-center justify-between gap-2 border-b border-[#313931] pb-3">
                    <div className="flex-1">
                      <label className="font-mono text-[10px] uppercase tracking-wider text-[#929A8E]">
                        Table Name
                      </label>
                      <Input
                        type="text"
                        value={selectedEntity.name}
                        onChange={(e) =>
                          updateEntityName(selectedEntity.id, e.target.value)
                        }
                        className="mt-1 h-8 font-semibold"
                      />
                    </div>
                    <button
                      onClick={() => removeEntity(selectedEntity.id)}
                      className="mt-4 rounded-md p-1.5 text-[#929A8E] transition hover:bg-red-500/15 hover:text-red-300"
                      title="Remove entity"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#E8E9DF]">
                      Columns ({selectedEntity.fields.length})
                    </span>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => addField(selectedEntity.id)}
                      className="h-7 px-2 text-xs"
                    >
                      <Plus className="h-3 w-3" />
                      Add Field
                    </Button>
                  </div>

                  <div className="mt-2 max-h-[300px] space-y-2 overflow-y-auto pr-1">
                    {selectedEntity.fields.map((field) => (
                      <div
                        key={field.id}
                        className="rounded-lg border border-[#313931] bg-[#171A18] p-2 text-xs"
                      >
                        <div className="flex items-center gap-1.5">
                          <Input
                            type="text"
                            value={field.name}
                            onChange={(e) =>
                              updateField(selectedEntity.id, field.id, {
                                name: e.target.value
                                  .replace(/[^a-zA-Z0-9_]/g, '_')
                                  .toLowerCase(),
                              })
                            }
                            className="h-7 w-1/2 px-2 text-xs font-medium"
                          />
                          <select
                            value={field.type}
                            onChange={(e) =>
                              updateField(selectedEntity.id, field.id, {
                                type: e.target.value as FieldType,
                              })
                            }
                            className="h-7 w-1/2 rounded-lg border border-[#353E35] bg-[#252B25] px-2 text-xs text-[#E8E9DF] focus:border-[#C6F277] focus:outline-none"
                          >
                            {FIELD_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                          <button
                            onClick={() =>
                              removeField(selectedEntity.id, field.id)
                            }
                            className="rounded p-1 text-[#929A8E] hover:text-red-300"
                            title="Delete field"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-[#929A8E]">
                          <label className="flex items-center gap-1">
                            <input
                              type="checkbox"
                              checked={field.primaryKey}
                              onChange={(e) =>
                                updateField(selectedEntity.id, field.id, {
                                  primaryKey: e.target.checked,
                                })
                              }
                              className="accent-[#C6F277]"
                            />
                            PK
                          </label>
                          <label className="flex items-center gap-1">
                            <input
                              type="checkbox"
                              checked={field.required}
                              onChange={(e) =>
                                updateField(selectedEntity.id, field.id, {
                                  required: e.target.checked,
                                })
                              }
                              className="accent-[#C6F277]"
                            />
                            Req
                          </label>
                          <label className="flex items-center gap-1">
                            <input
                              type="checkbox"
                              checked={field.unique}
                              onChange={(e) =>
                                updateField(selectedEntity.id, field.id, {
                                  unique: e.target.checked,
                                })
                              }
                              className="accent-[#C6F277]"
                            />
                            UQ
                          </label>
                          <select
                            value={field.foreignKey?.targetEntity || ''}
                            onChange={(e) => {
                              const targetEntity = e.target.value;
                              updateField(selectedEntity.id, field.id, {
                                foreignKey: targetEntity
                                  ? { targetEntity, targetField: 'id' }
                                  : null,
                              });
                            }}
                            className="ml-auto rounded border border-[#353E35] bg-[#252B25] px-1.5 py-0.5 text-[11px] text-[#E8E9DF] focus:border-[#C6F277] focus:outline-none"
                          >
                            <option value="">No FK</option>
                            {schema.entities
                              .filter((other) => other.id !== selectedEntity.id)
                              .map((other) => (
                                <option key={other.id} value={other.name}>
                                  FK &rarr; {other.name}.id
                                </option>
                              ))}
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              <Card className="p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#E8E9DF]">
                  <Link2 className="h-3.5 w-3.5 text-[#C6F277]" />
                  Relationships ({schema.relationships.length})
                </div>
                <p className="mt-0.5 text-[11px] text-[#929A8E]">
                  Connect handles on the diagram or add manually.
                </p>

                <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs">
                  <select
                    value={relSource}
                    onChange={(e) => setRelSource(e.target.value)}
                    className="rounded-lg border border-[#353E35] bg-[#171A18] px-2 py-1 text-[#E8E9DF]"
                  >
                    {schema.entities.map((e) => (
                      <option key={e.id} value={e.name}>
                        From: {e.name}
                      </option>
                    ))}
                  </select>
                  <Input
                    type="text"
                    placeholder="source_field"
                    value={relSourceField}
                    onChange={(e) => setRelSourceField(e.target.value)}
                    className="h-7 px-2 text-xs"
                  />
                  <select
                    value={relTarget}
                    onChange={(e) => setRelTarget(e.target.value)}
                    className="rounded-lg border border-[#353E35] bg-[#171A18] px-2 py-1 text-[#E8E9DF]"
                  >
                    {schema.entities.map((e) => (
                      <option key={e.id} value={e.name}>
                        To: {e.name}
                      </option>
                    ))}
                  </select>
                  <Input
                    type="text"
                    placeholder="target_field"
                    value={relTargetField}
                    onChange={(e) => setRelTargetField(e.target.value)}
                    className="h-7 px-2 text-xs"
                  />
                  <select
                    value={relCardinality}
                    onChange={(e) =>
                      setRelCardinality(e.target.value as Cardinality)
                    }
                    className="rounded-lg border border-[#353E35] bg-[#171A18] px-2 py-1 text-[#E8E9DF]"
                  >
                    {CARDINALITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    size="sm"
                    onClick={addRelationship}
                    className="h-7 text-xs"
                  >
                    + Add
                  </Button>
                </div>

                {schema.relationships.length > 0 && (
                  <div className="mt-3 max-h-32 space-y-1.5 overflow-y-auto">
                    {schema.relationships.map((rel) => (
                      <div
                        key={rel.id}
                        className="flex items-center justify-between rounded-md border border-[#313931] bg-[#171A18] px-2 py-1 text-[11px]"
                      >
                        <span className="truncate text-[#E8E9DF]">
                          <strong className="text-[#C6F277]">
                            {rel.sourceEntity}
                          </strong>
                          .{rel.sourceField} &rarr;{' '}
                          <strong className="text-[#C6F277]">
                            {rel.targetEntity}
                          </strong>
                          .{rel.targetField}{' '}
                          <span className="text-[#929A8E]">
                            ({rel.cardinality})
                          </span>
                        </span>
                        <button
                          onClick={() => removeRelationship(rel.id)}
                          className="ml-1 shrink-0 text-[#929A8E] hover:text-red-300"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
