import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(8787),
  FIREBASE_PROJECT_ID: z.string().min(1),
  CORS_ORIGINS: z.string().default(''),
  AI_SERVICE_URL: z.string().default(''),
  AI_SERVICE_KEY: z.string().default(''),
  REQUIRE_APP_CHECK: z.enum(['true', 'false']).default('false'),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  corsOrigins: parsed.data.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean),
  requireAppCheck: parsed.data.REQUIRE_APP_CHECK === 'true',
  isProd: parsed.data.NODE_ENV === 'production',
};

if (env.isProd && env.AI_SERVICE_URL && env.AI_SERVICE_KEY.length < 32) {
  console.error('AI_SERVICE_KEY must be at least 32 characters in production');
  process.exit(1);
}
