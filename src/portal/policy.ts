export const HOME_URL = 'https://gakko.pjwstk.edu.pl/dashboard';
export const PORTAL_ORIGINS = [
  'https://gakko.pjwstk.edu.pl',
  'https://gakko.pja.edu.pl',
];
export const AUTH_ORIGINS = [
  'https://adfs.pjwstk.edu.pl',
  'https://adfs.pja.edu.pl',
];

export type NavigationDecision = 'internal' | 'external' | 'blocked';

export function isPortalUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return !url.username && !url.password && PORTAL_ORIGINS.includes(url.origin);
  } catch {
    return false;
  }
}

export function navigationDecision(value: string): NavigationDecision {
  try {
    const url = new URL(value);
    if (url.username || url.password) return 'blocked';
    if ([...PORTAL_ORIGINS, ...AUTH_ORIGINS].includes(url.origin)) return 'internal';
    if (['https:', 'mailto:', 'tel:'].includes(url.protocol)) return 'external';
    return 'blocked';
  } catch {
    return 'blocked';
  }
}

export function displayHost(value: string): string {
  try {
    return new URL(value).hostname;
  } catch {
    return 'gakko.pjwstk.edu.pl';
  }
}

