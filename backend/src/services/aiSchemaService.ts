import {
  DatabaseSchema,
  DatabaseSchemaValidator,
  FieldType,
  Cardinality,
} from '../types/schema';

const SYSTEM_PROMPT = `You are a database architect AI. Given a natural-language application description, output ONLY valid JSON (no markdown, no explanation, no extra text) representing a normalized database schema.

The JSON must strictly follow this structure:
{
  "entities": [
    {
      "id": "ent_users",
      "name": "users",
      "fields": [
        { "id": "fld_1", "name": "id", "type": "uuid", "primaryKey": true, "required": true, "unique": true, "foreignKey": null },
        { "id": "fld_2", "name": "email", "type": "string", "primaryKey": false, "required": true, "unique": true, "foreignKey": null }
      ]
    }
  ],
  "relationships": [
    {
      "id": "rel_1",
      "sourceEntity": "orders",
      "sourceField": "user_id",
      "targetEntity": "users",
      "targetField": "id",
      "cardinality": "one-to-many"
    }
  ]
}

Rules:
- Allowed field types: "uuid", "string", "text", "integer", "float", "boolean", "timestamp", "json".
- Allowed cardinalities: "one-to-one", "one-to-many", "many-to-many".
- Use snake_case for entity and field names (letters, numbers, underscores only).
- Every entity must have at least one primaryKey field (usually "id" of type "uuid" or "integer").
- Include foreignKey objects on foreign key fields, e.g. { "targetEntity": "users", "targetField": "id" }, and matching entries in "relationships".
- Output ONLY raw JSON.`;

const VALID_TYPES = new Set<FieldType>([
  'uuid',
  'string',
  'text',
  'integer',
  'float',
  'boolean',
  'timestamp',
  'json',
]);

const VALID_CARDINALITIES = new Set<Cardinality>([
  'one-to-one',
  'one-to-many',
  'many-to-many',
]);

function normalizeType(raw: string): FieldType {
  const lower = String(raw || '').toLowerCase().trim();
  if (VALID_TYPES.has(lower as FieldType)) return lower as FieldType;
  if (lower.includes('int') || lower === 'serial' || lower === 'number') return 'integer';
  if (lower.includes('float') || lower.includes('dec') || lower.includes('num') || lower === 'double') return 'float';
  if (lower.includes('bool')) return 'boolean';
  if (lower.includes('date') || lower.includes('time')) return 'timestamp';
  if (lower.includes('uuid')) return 'uuid';
  if (lower.includes('text')) return 'text';
  if (lower.includes('json') || lower.includes('obj') || lower.includes('array')) return 'json';
  return 'string';
}

function sanitizeIdentifier(name: string, fallback: string): string {
  const cleaned = String(name || '')
    .trim()
    .replace(/[^a-zA-Z0-9_]/g, '_')
    .replace(/^([0-9])/, '_$1');
  return cleaned.length > 0 ? cleaned.toLowerCase() : fallback;
}

function extractJsonFromText(text: string): unknown {
  const trimmed = text.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('AI response did not contain a JSON object');
  }
  return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
}

function normalizeAndValidateSchema(raw: unknown): DatabaseSchema {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Schema payload must be a JSON object');
  }
  const obj = raw as Record<string, unknown>;
  const rawEntities = Array.isArray(obj.entities) ? obj.entities : [];
  const rawRelationships = Array.isArray(obj.relationships) ? obj.relationships : [];

  const entities = rawEntities.map((ent, idx) => {
    const e = (ent || {}) as Record<string, unknown>;
    const name = sanitizeIdentifier(String(e.name || ''), `entity_${idx + 1}`);
    const rawFields = Array.isArray(e.fields) ? e.fields : [];
    const fields = rawFields.map((fld, fIdx) => {
      const f = (fld || {}) as Record<string, unknown>;
      const fkRaw = f.foreignKey as Record<string, unknown> | null | undefined;
      return {
        id: String(f.id || `fld_${idx}_${fIdx}`),
        name: sanitizeIdentifier(String(f.name || ''), `field_${fIdx + 1}`),
        type: normalizeType(String(f.type || 'string')),
        primaryKey: Boolean(f.primaryKey),
        required: f.required === undefined ? true : Boolean(f.required),
        unique: Boolean(f.unique || f.primaryKey),
        foreignKey:
          fkRaw && fkRaw.targetEntity && fkRaw.targetField
            ? {
                targetEntity: sanitizeIdentifier(String(fkRaw.targetEntity), ''),
                targetField: sanitizeIdentifier(String(fkRaw.targetField), 'id'),
              }
            : null,
      };
    });

    if (fields.length === 0) {
      fields.push({
        id: `fld_${idx}_0`,
        name: 'id',
        type: 'uuid',
        primaryKey: true,
        required: true,
        unique: true,
        foreignKey: null,
      });
    }

    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const pos = e.position as { x?: number; y?: number } | undefined;

    return {
      id: String(e.id || `ent_${name}`),
      name,
      position: {
        x: typeof pos?.x === 'number' ? pos.x : 60 + col * 340,
        y: typeof pos?.y === 'number' ? pos.y : 60 + row * 280,
      },
      fields,
    };
  });

  const entityNames = new Set(entities.map((e) => e.name));

  const relationships = rawRelationships
    .map((rel, rIdx) => {
      const r = (rel || {}) as Record<string, unknown>;
      const sourceEntity = sanitizeIdentifier(String(r.sourceEntity || ''), '');
      const targetEntity = sanitizeIdentifier(String(r.targetEntity || ''), '');
      const card = String(r.cardinality || 'one-to-many').toLowerCase();
      return {
        id: String(r.id || `rel_${rIdx + 1}`),
        sourceEntity,
        sourceField: sanitizeIdentifier(String(r.sourceField || ''), 'id'),
        targetEntity,
        targetField: sanitizeIdentifier(String(r.targetField || ''), 'id'),
        cardinality: (VALID_CARDINALITIES.has(card as Cardinality)
          ? card
          : 'one-to-many') as Cardinality,
      };
    })
    .filter((r) => entityNames.has(r.sourceEntity) && entityNames.has(r.targetEntity));

  return DatabaseSchemaValidator.parse({ entities, relationships });
}

async function requestRouterChat(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userMessage: string
): Promise<{ ok: boolean; status: number; content?: string; errorText?: string }> {
  const res = await fetch('https://router.huggingface.co/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.2,
      max_tokens: 2048,
    }),
  });

  if (res.ok) {
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (content) return { ok: true, status: res.status, content };
  }

  return {
    ok: false,
    status: res.status,
    errorText: await res.text().catch(() => 'Unknown error'),
  };
}

async function callHuggingFace(systemPrompt: string, userMessage: string): Promise<string> {
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  const configuredModel = process.env.HF_MODEL || 'mistralai/Mistral-7B-Instruct-v0.3';
  const fallbackModel = 'meta-llama/Llama-3.1-8B-Instruct';

  if (!apiKey) {
    throw new Error('HUGGINGFACE_API_KEY is not configured');
  }

  const primary = await requestRouterChat(apiKey, configuredModel, systemPrompt, userMessage);
  if (primary.ok && primary.content) {
    return primary.content;
  }

  if (configuredModel !== fallbackModel) {
    const fallback = await requestRouterChat(apiKey, fallbackModel, systemPrompt, userMessage);
    if (fallback.ok && fallback.content) {
      return fallback.content;
    }
    throw new Error(
      `Hugging Face API error (${fallback.status}): ${fallback.errorText}`
    );
  }

  throw new Error(
    `Hugging Face API error (${primary.status}): ${primary.errorText}`
  );
}

async function callGemini(systemPrompt: string, userMessage: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured');
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userMessage }],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => 'Unknown error');
    throw new Error(`Gemini API error (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const content = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!content) {
    throw new Error('Gemini API returned an empty response');
  }
  return content;
}

async function callGroq(systemPrompt: string, userMessage: string): Promise<string> {
  const apiKey = process.env.GROQ_API_KEY;
  const model = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';

  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not configured');
  }

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.2,
      max_tokens: 8192,
      ...(model.includes('gpt-oss') ? { reasoning_effort: 'low' } : {}),
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => 'Unknown error');
    throw new Error(`Groq API error (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('Groq API returned an empty response');
  }
  return content;
}

async function callConfiguredAI(systemPrompt: string, userMessage: string): Promise<string> {
  if (process.env.GROQ_API_KEY) {
    return callGroq(systemPrompt, userMessage);
  }
  if (process.env.GEMINI_API_KEY) {
    return callGemini(systemPrompt, userMessage);
  }
  return callHuggingFace(systemPrompt, userMessage);
}

export async function generateSchemaFromPrompt(prompt: string): Promise<DatabaseSchema> {
  const rawText = await callConfiguredAI(
    SYSTEM_PROMPT,
    `Create a database schema for: ${prompt}`
  );
  const parsedJson = extractJsonFromText(rawText);
  return normalizeAndValidateSchema(parsedJson);
}

export async function refineSchemaWithPrompt(
  currentSchema: DatabaseSchema,
  instruction: string
): Promise<DatabaseSchema> {
  const positionByEntity = new Map(
    currentSchema.entities.map((e) => [e.name, e.position])
  );

  const userMessage = `Here is the current database schema JSON:\n${JSON.stringify(
    currentSchema,
    null,
    2
  )}\n\nModify the schema according to this instruction: ${instruction}\n\nReturn the COMPLETE updated schema JSON following the exact same format. Keep unaffected entities, fields, and relationships intact.`;

  const rawText = await callConfiguredAI(SYSTEM_PROMPT, userMessage);
  const parsedJson = extractJsonFromText(rawText);
  const validated = normalizeAndValidateSchema(parsedJson);

  return {
    ...validated,
    entities: validated.entities.map((ent, idx) => ({
      ...ent,
      position: positionByEntity.get(ent.name) || {
        x: 60 + (idx % 3) * 380,
        y: 60 + Math.floor(idx / 3) * 340,
      },
    })),
  };
}

export function validateEditedSchema(schema: unknown): DatabaseSchema {
  return normalizeAndValidateSchema(schema);
}
