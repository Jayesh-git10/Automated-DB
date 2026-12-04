'use client';

import { useState } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { GripVertical, Key, Link2, Table2 } from 'lucide-react';
import { SchemaEntity } from '@/lib/types';

export interface EntityNodeData extends Record<string, unknown> {
  entity: SchemaEntity;
  selected: boolean;
}

export function EntityNode({ data }: NodeProps) {
  const { entity, selected } = data as EntityNodeData;
  const [tab, setTab] = useState<'columns' | 'keys'>('columns');

  const keyFields = entity.fields.filter(
    (f) => f.primaryKey || f.unique || f.foreignKey
  );

  return (
    <div
      className={`min-w-[250px] rounded-xl border-2 bg-[#252B25] shadow-2xl transition sm:min-w-[300px] ${
        selected
          ? 'border-[#C6F277] ring-4 ring-[#C6F277]/15'
          : 'border-[#353E35] hover:border-[#C6F277]/60'
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-3 !w-3 !border-2 !border-[#171A18] !bg-[#C6F277]"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="!h-3 !w-3 !border-2 !border-[#171A18] !bg-[#C6F277]"
      />

      {/* Header bar modeled on Image 3 tabular ERD nodes */}
      <div className="flex items-center justify-between rounded-t-[10px] border-b border-[#313931] bg-[#171A18] px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <Table2 className="h-4 w-4 text-[#C6F277]" />
          <span className="text-[13px] font-semibold tracking-tight text-[#E8E9DF]">
            {entity.name}
          </span>
          <span className="rounded border border-[#313931] bg-[#252B25] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#929A8E]">
            TABLE
          </span>
        </div>
        <GripVertical className="h-3.5 w-3.5 text-[#929A8E]/60" />
      </div>

      {/* Node sub-tabs matching Image 3 (Columns | Keys) */}
      <div className="flex gap-4 border-b border-[#313931] bg-[#1E231F] px-3.5 text-[11px] font-medium">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setTab('columns');
          }}
          className={`border-b-2 py-1.5 transition ${
            tab === 'columns'
              ? 'border-[#C6F277] text-[#C6F277]'
              : 'border-transparent text-[#929A8E] hover:text-[#E8E9DF]'
          }`}
        >
          Columns ({entity.fields.length})
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setTab('keys');
          }}
          className={`border-b-2 py-1.5 transition ${
            tab === 'keys'
              ? 'border-[#C6F277] text-[#C6F277]'
              : 'border-transparent text-[#929A8E] hover:text-[#E8E9DF]'
          }`}
        >
          Keys &amp; Indexes ({keyFields.length})
        </button>
      </div>

      {/* Tabular Grid Header: NAME | TYPE | NULL */}
      <div className="grid grid-cols-12 border-b border-[#313931] bg-[#1E231F]/60 px-3.5 py-1 font-mono text-[9px] uppercase tracking-wider text-[#929A8E]">
        <span className="col-span-6">Name</span>
        <span className="col-span-4">Type</span>
        <span className="col-span-2 text-right">Null</span>
      </div>

      {/* Rows */}
      <div className="divide-y divide-[#313931]/80">
        {(tab === 'columns' ? entity.fields : keyFields).map((field) => (
          <div
            key={field.id}
            className="grid grid-cols-12 items-center px-3.5 py-1.5 text-xs"
          >
            <div className="col-span-6 flex items-center gap-1.5 truncate pr-1 font-medium text-[#E8E9DF]">
              {field.primaryKey && (
                <Key
                  className="h-3 w-3 shrink-0 text-[#C6F277]"
                  aria-label="Primary Key"
                />
              )}
              {field.foreignKey && (
                <Link2
                  className="h-3 w-3 shrink-0 text-sky-400"
                  aria-label="Foreign Key"
                />
              )}
              <span className="truncate">{field.name}</span>
            </div>
            <div className="col-span-4">
              <span className="rounded bg-[#171A18] px-1.5 py-0.5 font-mono text-[10px] text-[#C6F277]">
                {field.type}
              </span>
            </div>
            <div className="col-span-2 text-right font-mono text-[10px] text-[#929A8E]">
              {field.required || field.primaryKey ? 'No' : 'Yes'}
            </div>
          </div>
        ))}
        {tab === 'keys' && keyFields.length === 0 && (
          <div className="px-3.5 py-3 text-center text-[11px] text-[#929A8E]">
            No keys or indexes defined
          </div>
        )}
      </div>
    </div>
  );
}
