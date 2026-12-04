import { z } from 'zod';

export const FieldTypeEnum = z.enum([
  'uuid',
  'string',
  'text',
  'integer',
  'float',
  'boolean',
  'timestamp',
  'json',
]);

export type FieldType = z.infer<typeof FieldTypeEnum>;

export const CardinalityEnum = z.enum([
  'one-to-one',
  'one-to-many',
  'many-to-many',
]);

export type Cardinality = z.infer<typeof CardinalityEnum>;

export const ForeignKeyRefSchema = z.object({
  targetEntity: z.string().min(1),
  targetField: z.string().min(1),
});

export const FieldSchema = z.object({
  id: z.string().min(1),
  name: z
    .string()
    .min(1)
    .regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/, 'Field name must be a valid identifier'),
  type: FieldTypeEnum,
  primaryKey: z.boolean().default(false),
  required: z.boolean().default(true),
  unique: z.boolean().default(false),
  foreignKey: ForeignKeyRefSchema.nullable().optional(),
});

export type SchemaField = z.infer<typeof FieldSchema>;

export const EntitySchema = z.object({
  id: z.string().min(1),
  name: z
    .string()
    .min(1)
    .regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/, 'Entity name must be a valid identifier'),
  position: z
    .object({
      x: z.number(),
      y: z.number(),
    })
    .optional(),
  fields: z.array(FieldSchema).min(1),
});

export type SchemaEntity = z.infer<typeof EntitySchema>;

export const RelationshipSchema = z.object({
  id: z.string().min(1),
  sourceEntity: z.string().min(1),
  sourceField: z.string().min(1),
  targetEntity: z.string().min(1),
  targetField: z.string().min(1),
  cardinality: CardinalityEnum,
});

export type SchemaRelationship = z.infer<typeof RelationshipSchema>;

export const DatabaseSchemaValidator = z.object({
  entities: z.array(EntitySchema).min(1),
  relationships: z.array(RelationshipSchema).default([]),
});

export type DatabaseSchema = z.infer<typeof DatabaseSchemaValidator>;
