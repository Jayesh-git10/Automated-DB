import { Router } from 'express';
import { z } from 'zod';
import { TargetDbType } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest, requireAuth } from '../lib/auth';
import { encryptSecret } from '../lib/crypto';
import { validateTargetConnection } from '../services/dbConnector';

const router = Router();
router.use(requireAuth);

const ConnectionInputSchema = z.object({
  dbType: z.enum(['POSTGRESQL', 'MONGODB']),
  label: z.string().min(1).max(80).default('Primary Target'),
  connectionString: z.string().min(5, 'Connection string is required'),
});

router.post('/projects/:id/connections/validate', async (req: AuthenticatedRequest, res) => {
  try {
    const project = await prisma.project.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
      select: { id: true },
    });
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    const parsed = ConnectionInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
      return;
    }

    const result = await validateTargetConnection(
      parsed.data.dbType as TargetDbType,
      parsed.data.connectionString
    );
    res.json(result);
  } catch (err) {
    res.status(400).json({
      valid: false,
      error: (err as Error).message || 'Failed to connect to target database',
    });
  }
});

router.post('/projects/:id/connections', async (req: AuthenticatedRequest, res) => {
  try {
    const parsed = ConnectionInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
      return;
    }

    const project = await prisma.project.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
      select: { id: true },
    });
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    const { dbType, label, connectionString } = parsed.data;
    const validation = await validateTargetConnection(
      dbType as TargetDbType,
      connectionString
    );

    const encryptedConfig = encryptSecret(
      JSON.stringify({ connectionString })
    );

    const connection = await prisma.databaseConnection.create({
      data: {
        projectId: project.id,
        dbType: dbType as TargetDbType,
        label,
        hostMetadata: validation.metadata,
        encryptedConfig,
        isValid: true,
        lastValidatedAt: new Date(),
      },
      select: {
        id: true,
        dbType: true,
        label: true,
        hostMetadata: true,
        isValid: true,
        lastValidatedAt: true,
        createdAt: true,
      },
    });

    res.status(201).json({ connection });
  } catch (err) {
    res.status(400).json({
      error: (err as Error).message || 'Could not validate and save connection',
    });
  }
});

router.delete('/connections/:connectionId', async (req: AuthenticatedRequest, res) => {
  try {
    const connection = await prisma.databaseConnection.findFirst({
      where: {
        id: String(req.params.connectionId),
        project: { userId: req.user!.id },
      },
      select: { id: true },
    });
    if (!connection) {
      res.status(404).json({ error: 'Connection not found' });
      return;
    }

    await prisma.databaseConnection.delete({
      where: { id: connection.id },
    });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
