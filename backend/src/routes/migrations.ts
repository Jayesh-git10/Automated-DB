import { Router } from 'express';
import { z } from 'zod';
import { TargetDbType } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest, requireAuth } from '../lib/auth';
import { decryptSecret } from '../lib/crypto';
import { validateEditedSchema } from '../services/aiSchemaService';
import {
  buildMongoMigrationPlan,
  generateMongoMigrationPreview,
  generatePostgresMigration,
} from '../services/migrationGenerator';
import {
  applyMongoMigration,
  applyPostgresMigration,
} from '../services/dbConnector';

const router = Router();
router.use(requireAuth);

const PreviewSchema = z.object({
  dbType: z.enum(['POSTGRESQL', 'MONGODB']),
});

const ApplySchema = z.object({
  connectionId: z.string().min(1),
  confirmed: z.literal(true, {
    errorMap: () => ({ message: 'Explicit user confirmation is required' }),
  }),
  script: z.string().optional(),
});

router.get('/migrations', async (req: AuthenticatedRequest, res) => {
  try {
    const migrations = await prisma.migration.findMany({
      where: { project: { userId: req.user!.id } },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        project: { select: { id: true, name: true } },
        connection: {
          select: { id: true, label: true, hostMetadata: true, dbType: true },
        },
      },
    });
    res.json({ migrations });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post('/projects/:id/migrations/preview', async (req: AuthenticatedRequest, res) => {
  try {
    const parsed = PreviewSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
      return;
    }

    const project = await prisma.project.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    const schema = validateEditedSchema(project.editedSchema);
    const dbType = parsed.data.dbType as TargetDbType;

    const script =
      dbType === 'POSTGRESQL'
        ? generatePostgresMigration(schema)
        : generateMongoMigrationPreview(schema);

    res.json({ dbType, script });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post('/projects/:id/migrations/apply', async (req: AuthenticatedRequest, res) => {
  try {
    const parsed = ApplySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
      return;
    }

    const project = await prisma.project.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    const connection = await prisma.databaseConnection.findFirst({
      where: { id: parsed.data.connectionId, projectId: project.id },
    });
    if (!connection) {
      res.status(404).json({ error: 'Database connection not found for this project' });
      return;
    }

    const schema = validateEditedSchema(project.editedSchema);
    const script =
      connection.dbType === 'POSTGRESQL'
        ? parsed.data.script?.trim() || generatePostgresMigration(schema)
        : generateMongoMigrationPreview(schema);

    const migration = await prisma.migration.create({
      data: {
        projectId: project.id,
        connectionId: connection.id,
        dbType: connection.dbType,
        script,
        status: 'PENDING',
      },
    });

    try {
      const decrypted = JSON.parse(decryptSecret(connection.encryptedConfig)) as {
        connectionString: string;
      };

      if (connection.dbType === 'POSTGRESQL') {
        await applyPostgresMigration(decrypted.connectionString, script);
      } else {
        const plan = buildMongoMigrationPlan(schema);
        await applyMongoMigration(decrypted.connectionString, plan);
      }

      const updated = await prisma.migration.update({
        where: { id: migration.id },
        data: {
          status: 'APPLIED',
          appliedAt: new Date(),
        },
        include: {
          connection: {
            select: { id: true, label: true, hostMetadata: true, dbType: true },
          },
        },
      });

      res.json({ migration: updated });
    } catch (execErr) {
      const errorMessage = (execErr as Error).message || 'Migration execution failed';
      const failed = await prisma.migration.update({
        where: { id: migration.id },
        data: {
          status: 'FAILED',
          errorMessage,
        },
        include: {
          connection: {
            select: { id: true, label: true, hostMetadata: true, dbType: true },
          },
        },
      });

      res.status(500).json({ error: errorMessage, migration: failed });
    }
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get('/projects/:id/migrations', async (req: AuthenticatedRequest, res) => {
  try {
    const project = await prisma.project.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
      select: { id: true },
    });
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    const migrations = await prisma.migration.findMany({
      where: { projectId: project.id },
      orderBy: { createdAt: 'desc' },
      include: {
        connection: {
          select: { id: true, label: true, hostMetadata: true, dbType: true },
        },
      },
    });
    res.json({ migrations });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
