import { DatabaseSchema, FieldType } from './types';

function mapSqlType(type: FieldType): string {
  switch (type) {
    case 'uuid':
      return 'UUID';
    case 'string':
      return 'VARCHAR(255)';
    case 'text':
      return 'TEXT';
    case 'integer':
      return 'INTEGER';
    case 'float':
      return 'DOUBLE PRECISION';
    case 'boolean':
      return 'BOOLEAN';
    case 'timestamp':
      return 'TIMESTAMPTZ';
    case 'json':
      return 'JSONB';
    default:
      return 'VARCHAR(255)';
  }
}

export function buildSqlPreview(schema: DatabaseSchema): string {
  const lines: string[] = ['-- Live PostgreSQL DDL Preview', ''];
  const entityMap = new Map(schema.entities.map((e) => [e.name, e]));

  for (const ent of schema.entities) {
    const pks = ent.fields.filter((f) => f.primaryKey).map((f) => `"${f.name}"`);
    const cols = ent.fields.map((f) => {
      const parts = [`  "${f.name}" ${mapSqlType(f.type)}`];
      if (f.primaryKey && f.type === 'uuid' && pks.length === 1) {
        parts.push('DEFAULT gen_random_uuid()');
      }
      if (f.required || f.primaryKey) parts.push('NOT NULL');
      if (f.unique && pks.length !== 1) parts.push('UNIQUE');
      return parts.join(' ');
    });
    if (pks.length > 0) cols.push(`  PRIMARY KEY (${pks.join(', ')})`);
    lines.push(`CREATE TABLE IF NOT EXISTS "${ent.name}" (\n${cols.join(',\n')}\n);`);
    lines.push('');
  }

  for (const ent of schema.entities) {
    for (const f of ent.fields) {
      if (f.foreignKey && entityMap.has(f.foreignKey.targetEntity)) {
        lines.push(
          `ALTER TABLE "${ent.name}" ADD CONSTRAINT "fk_${ent.name}_${f.name}" ` +
            `FOREIGN KEY ("${f.name}") REFERENCES "${f.foreignKey.targetEntity}" ("${f.foreignKey.targetField}") ON DELETE CASCADE;`
        );
      }
    }
  }

  return lines.join('\n');
}

export function buildMongoPreview(schema: DatabaseSchema): string {
  return JSON.stringify(
    {
      collections: schema.entities.map((ent) => ({
        name: ent.name,
        validator: {
          $jsonSchema: {
            bsonType: 'object',
            required: ent.fields.filter((f) => f.required).map((f) => f.name),
            properties: Object.fromEntries(
              ent.fields
                .filter((f) => f.name !== '_id')
                .map((f) => [
                  f.name,
                  {
                    bsonType:
                      f.type === 'integer'
                        ? 'int'
                        : f.type === 'float'
                        ? 'double'
                        : f.type === 'boolean'
                        ? 'bool'
                        : f.type === 'timestamp'
                        ? 'date'
                        : f.type === 'json'
                        ? 'object'
                        : 'string',
                  },
                ])
            ),
          },
        },
      })),
    },
    null,
    2
  );
}
