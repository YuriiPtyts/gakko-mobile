import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** Keep time-sensitive headings and countdowns in sync, including after app suspension. */
export function useClock() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    const listener = AppState.addEventListener('change', state => { if (state === 'active') setNow(Date.now()); });
    return () => { clearInterval(timer); listener.remove(); };
  }, []);
  return now;
}
