import { useEffect, useRef } from 'react';

// For a row of tabs that can be wider than the screen: brings the current tab into view, and marks the
// sides that have more tabs to scroll to (the styles fade those edges).
export function useTabScroll(current) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const mark = () => {
      el.classList.toggle('more-left', el.scrollLeft > 4);
      el.classList.toggle('more-right', el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    };
    const tab = el.querySelector('.active');
    if (tab) el.scrollLeft += tab.getBoundingClientRect().left - el.getBoundingClientRect().left - (el.clientWidth - tab.offsetWidth) / 2;
    mark();
    el.addEventListener('scroll', mark, { passive: true });
    window.addEventListener('resize', mark);
    return () => { el.removeEventListener('scroll', mark); window.removeEventListener('resize', mark); };
  }, [current]);
  return ref;
}
