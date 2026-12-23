import { GoogleAuth } from 'google-auth-library';
import { env } from '../config/env';

const googleAuth = new GoogleAuth();

async function serviceHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'content-type': 'application/json', 'x-service-key': env.AI_SERVICE_KEY };
  if (!env.isProd) return headers;
  const client = await googleAuth.getIdTokenClient(env.AI_SERVICE_URL);
  const h = (await client.getRequestHeaders()) as Headers | Record<string, string>;
  const bearer = h instanceof Headers ? h.get('authorization') : (h['Authorization'] ?? h['authorization']);
  if (bearer) headers['authorization'] = bearer;
  return headers;
}

export type Questionnaire = {
  learningStyle: string;
  sessionMode: string;
  structure: number;
  pace: number;
  energy: number;
  feedback: number;
};

export type Candidate = {
  id: string;
  questionnaire: Questionnaire | null;
  availability: string[];
  ratingAvg: number;
  ratingCount: number;
  sessionsCompleted: number;
};

export type Ranked = { id: string; score: number; breakdown: Record<string, number> };

export async function rankCandidates(
  student: { questionnaire: Questionnaire | null; availability: string[] },
  candidates: Candidate[],
  limit: number,
): Promise<Ranked[]> {
  if (env.AI_SERVICE_URL) {
    try {
      const res = await fetch(`${env.AI_SERVICE_URL}/v1/rank`, {
        method: 'POST',
        headers: await serviceHeaders(),
        body: JSON.stringify({ student, candidates, limit }),
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) return ((await res.json()) as { results: Ranked[] }).results;
      console.error('AI service returned', res.status);
    } catch (e) {
      console.error('AI service unavailable, using fallback', e);
    }
  }
  return fallbackRank(candidates, limit);
}

export function fallbackRank(candidates: Candidate[], limit: number): Ranked[] {
  return candidates
    .map((c) => {
      const prior = (c.ratingAvg * c.ratingCount + 4 * 5) / (c.ratingCount + 5) / 5;
      return { id: c.id, score: Math.round(prior * 1000) / 1000, breakdown: { quality: prior } };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
