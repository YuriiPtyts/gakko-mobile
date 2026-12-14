const GUARD = `if (!['https://gakko.pjwstk.edu.pl','https://gakko.pja.edu.pl'].includes(location.origin) || location.pathname !== '/dashboard') return;`;

export function readyScript(channel: string, attempt: number): string {
  return `(() => {
    ${GUARD}
    const key = ${JSON.stringify(`${channel}:${attempt}`)};
    if (window.__gakkoReadyAttempt === key) return;
    if (document.querySelector('.kt-content .kt-portlet') && !document.querySelector('input[type="password"]')) {
      window.__gakkoReadyAttempt = key;
      window.ReactNativeWebView?.postMessage(JSON.stringify({type:'session-ready',channel:${JSON.stringify(channel)},attempt:${attempt}}));
    }
  })(); true;`;
}

export function logoutScript(channel: string, attempt: number): string {
  return `void (async () => {
    ${GUARD}
    const key = ${JSON.stringify(`${channel}:${attempt}`)};
    if (window.__gakkoLogoutAttempt === key) return;
    window.__gakkoLogoutAttempt = key;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const options = {method:'GET',credentials:'same-origin',redirect:'manual',cache:'no-store',signal:controller.signal};
    const send = type => window.ReactNativeWebView?.postMessage(JSON.stringify({type,channel:${JSON.stringify(channel)},attempt:${attempt}}));
    try {
      const logout = await fetch('/Account/Logout', options);
      if (logout.type !== 'opaqueredirect' && logout.status >= 400) { send('session-logout-error'); return; }
      const check = await fetch('/dashboard', options);
      send(check.type === 'opaqueredirect' || check.status === 401 || check.status === 403 ? 'session-signed-out' : 'session-logout-error');
    } catch { send('session-logout-error'); }
    finally { clearTimeout(timer); }
  })(); true;`;
}
