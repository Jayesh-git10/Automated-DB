import { DatabaseSchema, FieldType } from '../types/schema';

function mapPostgresType(type: FieldType): string {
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

function mapMongoBsonType(type: FieldType): string {
  switch (type) {
    case 'uuid':
    case 'string':
    case 'text':
      return 'string';
    case 'integer':
      return 'int';
    case 'float':
      return 'double';
    case 'boolean':
      return 'bool';
    case 'timestamp':
      return 'date';
    case 'json':
      return 'object';
    default:
      return 'string';
  }
}

function quoteIdent(ident: string): string {
  return `"${ident.replace(/"/g, '""')}"`;
}

export function generatePostgresMigration(schema: DatabaseSchema): string {
  const statements: string[] = [
    '-- Auto-generated PostgreSQL Migration',
    'CREATE EXTENSION IF NOT EXISTS "pgcrypto";',
    '',
  ];

  const entityMap = new Map(schema.entities.map((e) => [e.name, e]));
  const referencedTargets = new Map<string, Set<string>>();

  const markReferenced = (entityName: string, fieldName: string) => {
    const targetEnt = entityMap.get(entityName);
    if (!targetEnt) return;
    if (!targetEnt.fields.some((f) => f.name === fieldName)) return;
    const set = referencedTargets.get(entityName) ?? new Set<string>();
    set.add(fieldName);
    referencedTargets.set(entityName, set);
  };

  for (const entity of schema.entities) {
    for (const field of entity.fields) {
      if (field.foreignKey) {
        markReferenced(field.foreignKey.targetEntity, field.foreignKey.targetField);
      }
    }
  }
  for (const rel of schema.relationships) {
    if (rel.cardinality === 'many-to-many') {
      markReferenced(rel.sourceEntity, rel.sourceField);
      markReferenced(rel.targetEntity, rel.targetField);
    }
  }

  const alterStatements: string[] = [];
  const indexStatements: string[] = [];

  // Ensure every referenced non-single-PK column has a UNIQUE index so PostgreSQL FKs succeed
  for (const [entName, fieldsSet] of referencedTargets.entries()) {
    const ent = entityMap.get(entName);
    if (!ent) continue;
    const pkFields = ent.fields.filter((f) => f.primaryKey).map((f) => f.name);
    for (const fName of fieldsSet) {
      const isSinglePk = pkFields.length === 1 && pkFields[0] === fName;
      if (!isSinglePk) {
        indexStatements.push(
          `CREATE UNIQUE INDEX IF NOT EXISTS ${quoteIdent(`uq_${entName}_${fName}`)} ON ${quoteIdent(entName)} (${quoteIdent(fName)});`
        );
      }
    }
  }

  for (const entity of schema.entities) {
    const colDefs: string[] = [];
    const pkFields = entity.fields.filter((f) => f.primaryKey).map((f) => f.name);
    const refSet = referencedTargets.get(entity.name);

    for (const field of entity.fields) {
      let sqlType = mapPostgresType(field.type);

      if (field.foreignKey) {
        const targetEnt = entityMap.get(field.foreignKey.targetEntity);
        const targetField = targetEnt?.fields.find(
          (f) => f.name === field.foreignKey!.targetField
        );
        if (targetField) {
          sqlType = mapPostgresType(targetField.type);
        }
      }

      const parts = [`  ${quoteIdent(field.name)} ${sqlType}`];

      if (field.primaryKey && field.type === 'uuid' && pkFields.length === 1) {
        parts.push('DEFAULT gen_random_uuid()');
      } else if (
        field.type === 'timestamp' &&
        (field.name === 'created_at' || field.name === 'updated_at')
      ) {
        parts.push('DEFAULT NOW()');
      }

      if (field.required || field.primaryKey) {
        parts.push('NOT NULL');
      }

      const isSinglePk = pkFields.length === 1 && pkFields[0] === field.name;
      const needsUnique = (field.unique && !isSinglePk) || Boolean(refSet?.has(field.name) && !isSinglePk);
      if (needsUnique) {
        parts.push('UNIQUE');
      }

      colDefs.push(parts.join(' '));

      if (field.foreignKey) {
        const targetEnt = entityMap.get(field.foreignKey.targetEntity);
        const targetField = targetEnt?.fields.find(
          (f) => f.name === field.foreignKey!.targetField
        );
        if (targetEnt && targetField) {
          const constraintName = `fk_${entity.name}_${field.name}`;
          alterStatements.push(
            `ALTER TABLE ${quoteIdent(entity.name)} DROP CONSTRAINT IF EXISTS ${quoteIdent(constraintName)};\n` +
              `ALTER TABLE ${quoteIdent(entity.name)} ADD CONSTRAINT ${quoteIdent(constraintName)} ` +
              `FOREIGN KEY (${quoteIdent(field.name)}) REFERENCES ${quoteIdent(field.foreignKey.targetEntity)} (${quoteIdent(field.foreignKey.targetField)}) ON DELETE CASCADE;`
          );
          indexStatements.push(
            `CREATE INDEX IF NOT EXISTS ${quoteIdent(`idx_${entity.name}_${field.name}`)} ON ${quoteIdent(entity.name)} (${quoteIdent(field.name)});`
          );
        }
      }
    }

    if (pkFields.length > 0) {
      colDefs.push(`  PRIMARY KEY (${pkFields.map(quoteIdent).join(', ')})`);
    }

    statements.push(
      `CREATE TABLE IF NOT EXISTS ${quoteIdent(entity.name)} (\n${colDefs.join(',\n')}\n);`
    );
    statements.push('');
  }

  if (indexStatements.length > 0) {
    statements.push('-- Indexes & Unique Constraints');
    statements.push(...indexStatements);
    statements.push('');
  }

  // Handle explicit many-to-many relationships that aren't already represented as an entity
  for (const rel of schema.relationships) {
    if (rel.cardinality === 'many-to-many') {
      const joinTable = `${rel.sourceEntity}_${rel.targetEntity}`;
      if (!entityMap.has(joinTable)) {
        const srcEnt = entityMap.get(rel.sourceEntity);
        const tgtEnt = entityMap.get(rel.targetEntity);
        const srcField = srcEnt?.fields.find((f) => f.name === rel.sourceField);
        const tgtField = tgtEnt?.fields.find((f) => f.name === rel.targetField);
        if (srcEnt && tgtEnt && srcField && tgtField) {
          const srcSqlType = mapPostgresType(srcField.type);
          const tgtSqlType = mapPostgresType(tgtField.type);
          statements.push(
            `CREATE TABLE IF NOT EXISTS ${quoteIdent(joinTable)} (\n` +
              `  ${quoteIdent(`${rel.sourceEntity}_id`)} ${srcSqlType} NOT NULL REFERENCES ${quoteIdent(rel.sourceEntity)}(${quoteIdent(rel.sourceField)}) ON DELETE CASCADE,\n` +
              `  ${quoteIdent(`${rel.targetEntity}_id`)} ${tgtSqlType} NOT NULL REFERENCES ${quoteIdent(rel.targetEntity)}(${quoteIdent(rel.targetField)}) ON DELETE CASCADE,\n` +
              `  PRIMARY KEY (${quoteIdent(`${rel.sourceEntity}_id`)}, ${quoteIdent(`${rel.targetEntity}_id`)})\n` +
              `);`
          );
          statements.push('');
        }
      }
    }
  }

  if (alterStatements.length > 0) {
    statements.push('-- Foreign Key Constraints');
    statements.push(...alterStatements);
    statements.push('');
  }

  return statements.join('\n');
}

export interface MongoCollectionPlan {
  name: string;
  validator: {
    $jsonSchema: {
      bsonType: 'object';
      required: string[];
      properties: Record<string, { bsonType: string; description?: string }>;
    };
  };
  indexes: Array<{
    keys: Record<string, 1 | -1>;
    options: { unique?: boolean; name: string };
  }>;
}

export interface MongoMigrationPlan {
  collections: MongoCollectionPlan[];
}

export function buildMongoMigrationPlan(schema: DatabaseSchema): MongoMigrationPlan {
  const collections: MongoCollectionPlan[] = [];
  const entityNames = new Set(schema.entities.map((e) => e.name));

  for (const entity of schema.entities) {
    const required: string[] = [];
    const properties: Record<string, { bsonType: string; description?: string }> = {};
    const indexes: MongoCollectionPlan['indexes'] = [];

    for (const field of entity.fields) {
      if (field.name === '_id') continue;
      const bsonType = mapMongoBsonType(field.type);
      properties[field.name] = {
        bsonType,
        ...(field.foreignKey
          ? {
              description: `Reference to ${field.foreignKey.targetEntity}.${field.foreignKey.targetField}`,
            }
          : {}),
      };

      if (field.required) {
        required.push(field.name);
      }

      if (field.unique && !field.primaryKey) {
        indexes.push({
          keys: { [field.name]: 1 },
          options: { unique: true, name: `uniq_${entity.name}_${field.name}` },
        });
      } else if (field.foreignKey) {
        indexes.push({
          keys: { [field.name]: 1 },
          options: { name: `idx_${entity.name}_${field.name}` },
        });
      }
    }

    collections.push({
      name: entity.name,
      validator: {
        $jsonSchema: {
          bsonType: 'object',
          required,
          properties,
        },
      },
      indexes,
    });
  }

  for (const rel of schema.relationships) {
    if (rel.cardinality === 'many-to-many') {
      const joinName = `${rel.sourceEntity}_${rel.targetEntity}`;
      if (!entityNames.has(joinName)) {
        const srcKey = `${rel.sourceEntity}_id`;
        const tgtKey = `${rel.targetEntity}_id`;
        collections.push({
          name: joinName,
          validator: {
            $jsonSchema: {
              bsonType: 'object',
              required: [srcKey, tgtKey],
              properties: {
                [srcKey]: { bsonType: 'string', description: `Ref to ${rel.sourceEntity}` },
                [tgtKey]: { bsonType: 'string', description: `Ref to ${rel.targetEntity}` },
              },
            },
          },
          indexes: [
            {
              keys: { [srcKey]: 1, [tgtKey]: 1 },
              options: { unique: true, name: `uniq_${joinName}` },
            },
          ],
        });
      }
    }
  }

  return { collections };
}

export function generateMongoMigrationPreview(schema: DatabaseSchema): string {
  const plan = buildMongoMigrationPlan(schema);
  return JSON.stringify(plan, null, 2);
}
