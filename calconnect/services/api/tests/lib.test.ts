import { describe, expect, it } from 'vitest';
import { buildAttempt, gradeAttempt } from '../src/lib/grading';
import { matchSchool } from '../src/lib/schools';
import { isFutureDate, slotMatchesDate } from '../src/lib/slots';
import type { Question, School } from '../src/lib/types';

const schools: Record<string, School> = {
  ucb: { name: 'UC Berkeley', emailDomains: ['berkeley.edu'], status: 'active', timezone: 'America/Los_Angeles' },
  stanford: { name: 'Stanford', emailDomains: ['stanford.edu'], status: 'waitlist', timezone: 'America/Los_Angeles' },
};

describe('matchSchool', () => {
  it('matches exact and subdomain addresses', () => {
    expect(matchSchool('a@berkeley.edu', schools)?.id).toBe('ucb');
    expect(matchSchool('a@cs.Berkeley.EDU', schools)?.id).toBe('ucb');
    expect(matchSchool('a@stanford.edu', schools)?.id).toBe('stanford');
  });
  it('rejects lookalike and malformed domains', () => {
    expect(matchSchool('a@evilberkeley.edu', schools)).toBeNull();
    expect(matchSchool('a@berkeley.edu.evil.com', schools)).toBeNull();
    expect(matchSchool('a@gmail.com', schools)).toBeNull();
    expect(matchSchool('not-an-email', schools)).toBeNull();
    expect(matchSchool('a@', schools)).toBeNull();
  });
});

const pool: Question[] = Array.from({ length: 12 }, (_, i) => ({
  id: `q${i}`,
  prompt: `Question ${i}`,
  choices: ['a', 'b', 'c', 'd'],
  answerIndex: i % 4,
}));

describe('grading', () => {
  it('requires a pool at least twice the test length', () => {
    expect(() => buildAttempt(pool.slice(0, 5), 5)).toThrow();
    expect(buildAttempt(pool, 6)).toHaveLength(6);
  });

  it('grades through the shuffled option order', () => {
    const items = buildAttempt(pool, 5);
    const byId = new Map(pool.map((q) => [q.id, q]));
    const perfect = items.map((it) => it.order.indexOf(byId.get(it.qid)!.answerIndex));
    expect(gradeAttempt(items, byId, perfect).score).toBe(1);
    const allWrong = items.map((it) => (it.order.indexOf(byId.get(it.qid)!.answerIndex) + 1) % 4);
    expect(gradeAttempt(items, byId, allWrong).score).toBe(0);
    expect(gradeAttempt(items, byId, items.map(() => null)).correct).toBe(0);
  });
});

describe('slots', () => {
  it('matches weekday to date', () => {
    expect(slotMatchesDate('mon-18', '2026-12-21')).toBe(true);
    expect(slotMatchesDate('tue-18', '2026-12-21')).toBe(false);
    expect(slotMatchesDate('mon-18', 'garbage')).toBe(false);
  });
  it('only accepts future dates', () => {
    const now = new Date('2026-12-17T10:00:00Z');
    expect(isFutureDate('2026-12-18', now)).toBe(true);
    expect(isFutureDate('2026-12-17', now)).toBe(false);
  });
});
