import { useEffect } from 'react';

export function useReveal(deps = []) {
  useEffect(() => {
    // Wait a tick for DOM
    const t = setTimeout(() => {
      const els = document.querySelectorAll('.reveal:not(.is-visible)');
      if (els.length === 0) return;
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add('is-visible');
              io.unobserve(e.target);
            }
          });
        },
        { threshold: 0.05, rootMargin: '0px 0px -40px 0px' }
      );
      els.forEach((el) => io.observe(el));
    }, 50);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, deps);
}
