import { Client as PgClient } from 'pg';
import { MongoClient } from 'mongodb';
import { TargetDbType } from '@prisma/client';
import { MongoMigrationPlan } from './migrationGenerator';

export function maskConnectionMetadata(
  dbType: TargetDbType,
  connectionString: string
): string {
  try {
    const parsed = new URL(connectionString);
    const dbName = parsed.pathname.replace(/^\//, '') || 'default';
    return `${dbType.toLowerCase()}://${parsed.hostname}/${dbName}`;
  } catch {
    return `${dbType.toLowerCase()}://configured-host`;
  }
}

function normalizePgConnectionString(connectionString: string): string {
  if (
    connectionString.includes('sslmode=require') &&
    !connectionString.includes('uselibpqcompat=')
  ) {
    return connectionString.replace(
      'sslmode=require',
      'uselibpqcompat=true&sslmode=require'
    );
  }
  return connectionString;
}

export async function validateTargetConnection(
  dbType: TargetDbType,
  connectionString: string
): Promise<{ valid: true; metadata: string }> {
  if (!connectionString.trim()) {
    throw new Error('Connection string cannot be empty');
  }

  if (dbType === 'POSTGRESQL') {
    const pgUrl = normalizePgConnectionString(connectionString);
    const client = new PgClient({
      connectionString: pgUrl,
      connectionTimeoutMillis: 8000,
      ssl: pgUrl.includes('sslmode=') ? { rejectUnauthorized: false } : undefined,
    });
    try {
      await client.connect();
      await client.query('SELECT 1');
      return {
        valid: true,
        metadata: maskConnectionMetadata(dbType, connectionString),
      };
    } finally {
      await client.end().catch(() => {});
    }
  }

  if (dbType === 'MONGODB') {
    const client = new MongoClient(connectionString, {
      serverSelectionTimeoutMS: 8000,
    });
    try {
      await client.connect();
      await client.db().command({ ping: 1 });
      return {
        valid: true,
        metadata: maskConnectionMetadata(dbType, connectionString),
      };
    } finally {
      await client.close().catch(() => {});
    }
  }

  throw new Error(`Unsupported database type: ${dbType}`);
}

export async function applyPostgresMigration(
  connectionString: string,
  sqlScript: string
): Promise<void> {
  const pgUrl = normalizePgConnectionString(connectionString);
  const client = new PgClient({
    connectionString: pgUrl,
    connectionTimeoutMillis: 10000,
    ssl: pgUrl.includes('sslmode=') ? { rejectUnauthorized: false } : undefined,
  });

  try {
    await client.connect();
    await client.query('BEGIN');
    await client.query(sqlScript);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    await client.end().catch(() => {});
  }
}

export async function applyMongoMigration(
  connectionString: string,
  plan: MongoMigrationPlan
): Promise<void> {
  const client = new MongoClient(connectionString, {
    serverSelectionTimeoutMS: 10000,
  });

  try {
    await client.connect();
    const db = client.db();
    const existing = await db.listCollections().toArray();
    const existingNames = new Set(existing.map((c) => c.name));

    for (const col of plan.collections) {
      if (!existingNames.has(col.name)) {
        await db.createCollection(col.name, {
          validator: col.validator,
          validationLevel: 'moderate',
        });
      } else {
        await db.command({
          collMod: col.name,
          validator: col.validator,
          validationLevel: 'moderate',
        });
      }

      const collection = db.collection(col.name);
      for (const idx of col.indexes) {
        await collection.createIndex(idx.keys, idx.options);
      }
    }
  } finally {
    await client.close().catch(() => {});
  }
}
