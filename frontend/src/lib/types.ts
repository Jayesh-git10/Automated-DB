export type FieldType =
  | 'uuid'
  | 'string'
  | 'text'
  | 'integer'
  | 'float'
  | 'boolean'
  | 'timestamp'
  | 'json';

export type Cardinality = 'one-to-one' | 'one-to-many' | 'many-to-many';

export interface ForeignKeyRef {
  targetEntity: string;
  targetField: string;
}

export interface SchemaField {
  id: string;
  name: string;
  type: FieldType;
  primaryKey: boolean;
  required: boolean;
  unique: boolean;
  foreignKey?: ForeignKeyRef | null;
}

export interface SchemaEntity {
  id: string;
  name: string;
  position?: { x: number; y: number };
  fields: SchemaField[];
}

export interface SchemaRelationship {
  id: string;
  sourceEntity: string;
  sourceField: string;
  targetEntity: string;
  targetField: string;
  cardinality: Cardinality;
}

export interface DatabaseSchema {
  entities: SchemaEntity[];
  relationships: SchemaRelationship[];
}

export type TargetDbType = 'POSTGRESQL' | 'MONGODB';
export type MigrationStatus = 'PENDING' | 'APPLIED' | 'FAILED';

export interface DatabaseConnection {
  id: string;
  dbType: TargetDbType;
  label: string;
  hostMetadata: string;
  isValid: boolean;
  lastValidatedAt: string | null;
  createdAt: string;
}

export interface MigrationRecord {
  id: string;
  projectId: string;
  connectionId: string | null;
  dbType: TargetDbType;
  script: string;
  status: MigrationStatus;
  errorMessage: string | null;
  appliedAt: string | null;
  createdAt: string;
  project?: { id: string; name: string };
  connection?: {
    id: string;
    label: string;
    hostMetadata: string;
    dbType: TargetDbType;
  } | null;
}

export interface Project {
  id: string;
  name: string;
  prompt: string;
  generatedSchema: DatabaseSchema;
  editedSchema: DatabaseSchema;
  createdAt: string;
  updatedAt: string;
  connections?: DatabaseConnection[];
  migrations?: MigrationRecord[];
  _count?: { connections: number; migrations: number };
}
