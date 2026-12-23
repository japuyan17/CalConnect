import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const file = join(dirname(fileURLToPath(import.meta.url)), '..', '.env.production');
if (!existsSync(file)) {
  console.error('Missing apps/mobile/.env.production. Copy .env.production.example and fill it in.');
  process.exit(1);
}

const env = Object.fromEntries(
  readFileSync(file, 'utf8')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#') && l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replace(/^["']|["']$/g, '')]),
);

const problems = [];
for (const key of ['EXPO_PUBLIC_FIREBASE_API_KEY', 'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN', 'EXPO_PUBLIC_FIREBASE_PROJECT_ID', 'EXPO_PUBLIC_FIREBASE_APP_ID']) {
  if (!env[key]) problems.push(`${key} is empty`);
}
if (env.EXPO_PUBLIC_FIREBASE_API_KEY === 'demo-key') problems.push('EXPO_PUBLIC_FIREBASE_API_KEY is still the demo key');
if (env.EXPO_PUBLIC_USE_EMULATORS !== '0') problems.push('EXPO_PUBLIC_USE_EMULATORS must be 0 for a production build');
if (!/^https:\/\//.test(env.EXPO_PUBLIC_API_URL ?? '')) problems.push('EXPO_PUBLIC_API_URL must start with https://');

if (problems.length) {
  console.error('Refusing to build:\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log('Production env looks good.');
