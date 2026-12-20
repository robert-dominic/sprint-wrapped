import { useLayoutEffect, useRef, useState } from 'react';
import { fitFontSize } from '../slides/fit.js';

const LINE_HEIGHT = 1.08;

/**
 * A big slide title that shrinks to fit its width on 1 line (`lines` at most), re-measured once the
 * story fonts have loaded. Sizes are stage pixels; layout sizes aren't affected by the stage's scale.
 * @param {{ text: string, max?: number, min?: number, lines?: number, wrapMax?: number, className?: string,
 *   style?: object, as?: string }} props
 */
export default function FitTitle({ text, max = 88, min = 56, lines = 2, wrapMax = max, className = '', style, as: Tag = 'h1' }) {
  const ref = useRef(null);
  const [fit, setFit] = useState({ size: max, wrap: false });

  useLayoutEffect(() => {
    const el = ref.current;
    let live = true;
    const fits = (size, wrap) => {
      el.style.fontSize = `${size}px`;
      el.style.whiteSpace = wrap ? 'normal' : 'nowrap';
      if (el.scrollWidth > el.clientWidth + 1) return false;
      return !wrap || el.scrollHeight <= Math.ceil(size * LINE_HEIGHT * lines) + 2;
    };
    const run = () => live && setFit(fitFontSize({ max, min, lines, wrapMax }, fits));
    run();
    document.fonts?.ready.then(run);
    document.fonts?.addEventListener?.('loadingdone', run);
    return () => {
      live = false;
      document.fonts?.removeEventListener?.('loadingdone', run);
    };
  }, [text, max, min, lines, wrapMax]);

  return (
    <Tag ref={ref} className={`h fit-title ${className}`} style={{ ...style, fontSize: fit.size, whiteSpace: fit.wrap ? 'normal' : 'nowrap' }}>
      {text}
    </Tag>
  );
}
