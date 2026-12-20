import { useEffect, useState } from 'react';

/**
 * Counts from 0 up to `target` over `ms` (ease-out), as in the prototype. Reduced motion: the
 * final number at once.
 * @param {number} target
 * @param {{ ms?: number, reduced: boolean }} options
 */
export function useCountUp(target, { ms = 1300, reduced }) {
  const [value, setValue] = useState(reduced ? target : 0);
  useEffect(() => {
    if (reduced) {
      setValue(target);
      return undefined;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now) => {
      const q = Math.min(1, (now - start) / ms);
      setValue(Math.round(target * (1 - Math.pow(1 - q, 3))));
      if (q < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, ms, reduced]);
  return value;
}
