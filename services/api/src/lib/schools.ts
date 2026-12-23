import type { School } from './types';

export type SchoolMatch = { id: string; school: School };

export function emailDomain(email: string): string | null {
  const at = email.lastIndexOf('@');
  if (at < 1 || at === email.length - 1) return null;
  return email.slice(at + 1).toLowerCase();
}

export function domainMatches(domain: string, allowed: string): boolean {
  const a = allowed.toLowerCase();
  return domain === a || domain.endsWith(`.${a}`);
}

export function matchSchool(email: string, schools: Record<string, School>): SchoolMatch | null {
  const domain = emailDomain(email);
  if (!domain) return null;
  for (const [id, school] of Object.entries(schools)) {
    if (school.emailDomains.some((d) => domainMatches(domain, d))) return { id, school };
  }
  return null;
}
