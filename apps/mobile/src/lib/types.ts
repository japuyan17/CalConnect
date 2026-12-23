export type Questionnaire = {
  learningStyle: 'visual' | 'verbal' | 'hands_on' | 'examples';
  sessionMode: 'online' | 'in_person' | 'either';
  structure: number;
  pace: number;
  energy: number;
  feedback: number;
};

export type Me = {
  id: string;
  email: string;
  schoolId: string;
  displayName: string;
  bio: string;
  wantsToTutor: boolean;
  questionnaire: Questionnaire | null;
  availability: string[];
  qualifications: { subjectId: string; score: number; status: string }[];
};

export type Subject = {
  id: string;
  name: string;
  description: string;
  courses: string[];
  testLength: number;
  timeLimitMin: number;
};

export type Match = {
  tutorId: string;
  displayName: string;
  bio: string;
  ratingAvg: number;
  ratingCount: number;
  sessionsCompleted: number;
  sharedSlots: string[];
  score: number;
  breakdown: Record<string, number>;
};

export type SessionDoc = {
  id: string;
  studentId: string;
  tutorId: string;
  subjectId: string;
  slot: string;
  date: string;
  mode: 'online' | 'in_person';
  note: string;
  status: 'requested' | 'accepted' | 'declined' | 'cancelled' | 'completed';
  studentName: string;
  tutorName: string;
  reviewed: boolean;
};

export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21];

export function slotLabel(slot: string): string {
  const [day, hour] = slot.split('-');
  const h = Number(hour);
  const label = `${h % 12 === 0 ? 12 : h % 12}${h < 12 ? 'am' : 'pm'}`;
  return `${DAY_LABELS[DAYS.indexOf(day as (typeof DAYS)[number])]} ${label}`;
}

export function nextDatesForSlot(slot: string, count = 4, from = new Date()): string[] {
  const target = DAYS.indexOf(slot.split('-')[0] as (typeof DAYS)[number]);
  const out: string[] = [];
  for (let i = 1; out.length < count && i < 60; i++) {
    const d = new Date(Date.UTC(from.getFullYear(), from.getMonth(), from.getDate() + i, 12));
    if ((d.getUTCDay() + 6) % 7 === target) out.push(d.toISOString().slice(0, 10));
  }
  return out;
}
