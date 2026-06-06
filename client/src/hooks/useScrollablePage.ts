import { useEffect } from 'react';

/** Allow vertical document scroll on phone/admin pages (booth uses overflow-hidden). */
export function useScrollablePage() {
  useEffect(() => {
    document.documentElement.classList.add('scrollable-page');
    return () => document.documentElement.classList.remove('scrollable-page');
  }, []);
}

/** Gallery row — lock viewport height, scroll strips horizontally only. */
export function useHorizontalScrollPage() {
  useEffect(() => {
    document.documentElement.classList.add('horizontal-scroll-page');
    return () => document.documentElement.classList.remove('horizontal-scroll-page');
  }, []);
}
