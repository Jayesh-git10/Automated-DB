import 'dotenv/config';
import express from 'express';
import cors, { CorsOptions } from 'cors';
import authRouter from './routes/auth';
import projectsRouter from './routes/projects';
import connectionsRouter from './routes/connections';
import migrationsRouter from './routes/migrations';

const app = express();
const PORT = Number(process.env.PORT || 4000);

const defaultOrigins = [
  'http://localhost:3000',
  'https://automated-db.vercel.app',
];

const envOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = new Set([...defaultOrigins, ...envOrigins]);

function isAllowedOrigin(origin?: string): boolean {
  if (!origin) return true;
  const normalized = origin.replace(/\/+$/, '');
  if (allowedOrigins.has(normalized)) return true;
  // Allow Vercel preview deployments for automated-db
  if (/^https:\/\/automated-db(-[a-z0-9-]+)?\.vercel\.app$/i.test(normalized)) {
    return true;
  }
  return false;
}

const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    if (isAllowedOrigin(origin)) {
      callback(null, true);
    } else {
      callback(null, false);
    }
  },
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'autodb-backend' });
});

app.use('/api/auth', authRouter);
app.use('/api/projects', projectsRouter);
app.use('/api', connectionsRouter);
app.use('/api', migrationsRouter);

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
