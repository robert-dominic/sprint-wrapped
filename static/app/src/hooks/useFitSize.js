import { useLayoutEffect, useState } from 'react';
import { firstFitting } from '../slides/fit.js';

/**
 * The largest of `sizes` at which `measure` says the content fits, re-measured when `key` changes
 * and once the story fonts have loaded. `measure(size)` applies the size to the DOM and checks it;
 * the last size it tries is always the one returned, so the DOM is left at the chosen size.
 * @param {number[]} sizes largest first
 * @param {(size: number) => boolean} measure
 * @param {string} key re-measure when this changes (the content)
 * @returns {number}
 */
export function useFitSize(sizes, measure, key) {
  const [size, setSize] = useState(sizes[0]);
  useLayoutEffect(() => {
    let live = true;
    const run = () => live && setSize(firstFitting(sizes, measure));
    run();
    document.fonts?.ready.then(run);
    document.fonts?.addEventListener?.('loadingdone', run);
    return () => {
      live = false;
      document.fonts?.removeEventListener?.('loadingdone', run);
    };
    // `sizes` and `measure` are fixed per use; `key` stands for the content.
  }, [key]);
  return size;
}
