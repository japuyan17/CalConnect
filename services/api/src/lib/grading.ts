import { randomInt } from 'node:crypto';
import type { AttemptItem, Question } from './types';

export function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export function buildAttempt(pool: Question[], length: number): AttemptItem[] {
  if (pool.length < length * 2) {
    throw new Error(`Question pool (${pool.length}) must be at least 2x test length (${length})`);
  }
  return shuffle(pool)
    .slice(0, length)
    .map((q) => ({ qid: q.id, order: shuffle(q.choices.map((_, i) => i)) }));
}

export function gradeAttempt(
  items: AttemptItem[],
  questions: Map<string, Question>,
  answers: (number | null)[],
): { correct: number; total: number; score: number } {
  let correct = 0;
  items.forEach((item, i) => {
    const q = questions.get(item.qid);
    const picked = answers[i];
    if (!q || picked === null || picked === undefined) return;
    if (item.order[picked] === q.answerIndex) correct++;
  });
  return { correct, total: items.length, score: items.length ? correct / items.length : 0 };
}
