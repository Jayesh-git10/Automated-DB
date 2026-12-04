import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthenticatedRequest, requireAuth } from '../lib/auth';
import {
  generateSchemaFromPrompt,
  refineSchemaWithPrompt,
  validateEditedSchema,
} from '../services/aiSchemaService';

const router = Router();
router.use(requireAuth);

const CreateProjectSchema = z.object({
  name: z.string().min(1, 'Project name is required').max(100),
  prompt: z.string().min(10, 'Prompt must be at least 10 characters').max(4000),
});

router.get('/', async (req: AuthenticatedRequest, res) => {
  try {
    const projects = await prisma.project.findMany({
      where: { userId: req.user!.id },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: { select: { connections: true, migrations: true } },
        migrations: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { id: true, status: true, dbType: true, createdAt: true },
        },
      },
    });
    res.json({ projects });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post('/', async (req: AuthenticatedRequest, res) => {
  try {
    const parsed = CreateProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
      return;
    }

    const { name, prompt } = parsed.data;
    const generatedSchema = await generateSchemaFromPrompt(prompt);

    const project = await prisma.project.create({
      data: {
        userId: req.user!.id,
        name,
        prompt,
        generatedSchema: generatedSchema as unknown as object,
        editedSchema: generatedSchema as unknown as object,
      },
    });

    res.status(201).json({ project });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get('/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const project = await prisma.project.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
      include: {
        connections: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            dbType: true,
            label: true,
            hostMetadata: true,
            isValid: true,
            lastValidatedAt: true,
            createdAt: true,
          },
        },
        migrations: {
          orderBy: { createdAt: 'desc' },
          include: {
            connection: {
              select: { id: true, label: true, hostMetadata: true, dbType: true },
            },
          },
        },
      },
    });

    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    res.json({ project });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.patch('/:id/schema', async (req: AuthenticatedRequest, res) => {
  try {
    const existing = await prisma.project.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
      select: { id: true },
    });
    if (!existing) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    const validated = validateEditedSchema(req.body.schema);
    const project = await prisma.project.update({
      where: { id: existing.id },
      data: {
        editedSchema: validated as unknown as object,
      },
    });
    res.json({ project });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

const AiEditSchema = z.object({
  instruction: z.string().min(3, 'Instruction must be at least 3 characters').max(2000),
  currentSchema: z.unknown().optional(),
});

router.post('/:id/ai-edit', async (req: AuthenticatedRequest, res) => {
  try {
    const parsed = AiEditSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
      return;
    }

    const existing = await prisma.project.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });
    if (!existing) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    const baseSchema = validateEditedSchema(
      parsed.data.currentSchema ?? existing.editedSchema
    );
    const updatedSchema = await refineSchemaWithPrompt(
      baseSchema,
      parsed.data.instruction
    );

    const project = await prisma.project.update({
      where: { id: existing.id },
      data: {
        editedSchema: updatedSchema as unknown as object,
      },
    });

    res.json({ project });
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.delete('/:id', async (req: AuthenticatedRequest, res) => {
  try {
    const existing = await prisma.project.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
      select: { id: true },
    });
    if (!existing) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    await prisma.project.delete({ where: { id: existing.id } });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
