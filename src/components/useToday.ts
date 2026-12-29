import { useEffect, useState } from 'react';
import { localDate, millisecondsUntilMidnight } from '../logic/dates';

export function useToday(): string {
  const [today, setToday] = useState(localDate);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function refresh() {
      setToday(localDate());
      clearTimeout(timer);
      timer = setTimeout(refresh, millisecondsUntilMidnight() + 20);
    }
    function onVisibility() { if (document.visibilityState === 'visible') refresh(); }
    refresh();
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);
  return today;
}
