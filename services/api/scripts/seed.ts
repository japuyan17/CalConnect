import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const useEmulator = args.includes('--emulator');
const useProd = args.includes('--prod');

if (useEmulator === useProd) {
  console.error('Pass exactly one of --emulator or --prod');
  process.exit(1);
}
if (useEmulator) {
  process.env['FIRESTORE_EMULATOR_HOST'] ??= '127.0.0.1:8080';
  process.env['FIREBASE_PROJECT_ID'] ??= 'calconnect-dev';
}

async function main() {
  const { db } = await import('../src/lib/firebase');
  const dir = join(__dirname, '..', '..', '..', 'data', 'seed');
  const schools = JSON.parse(readFileSync(join(dir, 'schools.json'), 'utf8')) as Record<string, object>;
  const subjects = JSON.parse(readFileSync(join(dir, 'subjects.json'), 'utf8')) as Record<
    string,
    { questions: object[] } & Record<string, unknown>
  >;

  for (const [id, school] of Object.entries(schools)) await db.collection('schools').doc(id).set(school);

  for (const [id, { questions, ...meta }] of Object.entries(subjects)) {
    const ref = db.collection('subjects').doc(id);
    await ref.set(meta);
    const existing = await ref.collection('questions').get();
    const batch = db.batch();
    existing.docs.forEach((d) => batch.delete(d.ref));
    questions.forEach((q, i) => batch.set(ref.collection('questions').doc(`q${String(i + 1).padStart(3, '0')}`), q));
    await batch.commit();
  }
  console.log(`Seeded ${Object.keys(schools).length} schools and ${Object.keys(subjects).length} subjects`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
