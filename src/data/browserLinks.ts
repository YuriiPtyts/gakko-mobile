export const WEEKLY_TIMETABLE_URL = 'https://planzajec.pjwstk.edu.pl/Logowanie.aspx';

/** URLs are data, never scripts. Also used inside the explicitly generated WebView parser. */
export function safeBrowserUrl(value: string, origin = 'https://gakko.pjwstk.edu.pl'): string | null {
  if (!['https://gakko.pjwstk.edu.pl', 'https://gakko.pja.edu.pl'].includes(origin)) return null;
  const raw = value.trim();
  if (!raw || raw.startsWith('#') || raw.length > 2048 || /[\s\\]/.test(raw)) return null;
  try {
    const url = new URL(raw, origin);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
    const host = url.hostname.replace(/\.$/, '');
    if (!host.includes('.') || /\.(?:local|localhost)$/.test(host) || /^[\d.]+$/.test(host) || host.includes(':')) return null;
    const path = decodeURIComponent(url.pathname);
    if (/\/(?:account|logout|signout|delete|remove|submit|apply|edit|update|pay)(?:[\/.;]|$)/i.test(path)) return null;
    if ([...url.searchParams.keys()].some(key => /token|password|passwd|session|saml|assertion|authorization|^code$|^action$|^method$/i.test(key))) return null;
    if (/token|password|saml|authorization/i.test(url.hash)) return null;
    return url.href;
  } catch { return null; }
}
