import { z } from 'zod';
import { SLOT_RE } from './types';

export const questionnaireSchema = z.object({
  learningStyle: z.enum(['visual', 'verbal', 'hands_on', 'examples']),
  sessionMode: z.enum(['online', 'in_person', 'either']),
  structure: z.number().int().min(1).max(5),
  pace: z.number().int().min(1).max(5),
  energy: z.number().int().min(1).max(5),
  feedback: z.number().int().min(1).max(5),
});

export const availabilitySchema = z.array(z.string().regex(SLOT_RE)).max(112);

export const profileSchema = z.object({
  displayName: z.string().trim().min(1).max(60),
  bio: z.string().trim().max(500).default(''),
  wantsToTutor: z.boolean(),
  questionnaire: questionnaireSchema,
  availability: availabilitySchema,
});

export type Profile = z.infer<typeof profileSchema>;
