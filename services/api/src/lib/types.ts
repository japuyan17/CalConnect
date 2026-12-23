export type School = {
  name: string;
  emailDomains: string[];
  status: 'active' | 'waitlist';
  timezone: string;
};

export type Question = {
  id: string;
  prompt: string;
  choices: string[];
  answerIndex: number;
};

export type AttemptItem = { qid: string; order: number[] };

export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export const SLOT_RE = /^(mon|tue|wed|thu|fri|sat|sun)-([0-9]|1[0-9]|2[0-3])$/;
