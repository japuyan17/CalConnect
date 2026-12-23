import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env';
import { requireAppCheck } from './middleware/auth';
import { errorHandler } from './middleware/http';
import { authRouter } from './routes/auth';
import { matchesRouter } from './routes/matches';
import { meRouter } from './routes/me';
import { reportsRouter } from './routes/reports';
import { sessionsRouter } from './routes/sessions';
import { subjectsRouter } from './routes/subjects';
import { vettingRouter } from './routes/vetting';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, cb) => cb(null, !origin || env.corsOrigins.includes(origin)),
      allowedHeaders: ['authorization', 'content-type', 'x-firebase-appcheck'],
    }),
  );
  app.use(express.json({ limit: '50kb' }));
  app.get('/health', (_req, res) => res.json({ ok: true }));

  app.use(rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: true, legacyHeaders: false }));
  app.use('/auth', rateLimit({ windowMs: 15 * 60_000, limit: 30, standardHeaders: true, legacyHeaders: false }));
  app.use('/vetting/start', rateLimit({ windowMs: 60 * 60_000, limit: 10, standardHeaders: true, legacyHeaders: false }));

  app.use(requireAppCheck);
  app.use(authRouter, meRouter, subjectsRouter, vettingRouter, matchesRouter, sessionsRouter, reportsRouter);
  app.use((_req, res) => res.status(404).json({ error: 'Not found' }));
  app.use(errorHandler);
  return app;
}
