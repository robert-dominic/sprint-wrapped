import { useEffect, useRef } from 'react';
import { createRibbon } from '../ribbon/engine.js';
import { STRANDS } from '../ribbon/shapes.js';

const GROUPS = Array.from({ length: STRANDS }, (_, i) => i);

/**
 * The ribbon behind the slide: morphs to `strands` whenever they change. Drawn full bleed, across
 * the whole player: the view box is the stage's coordinates widened to the player, so strands
 * that reach a stage edge run on to the player's edge (the engine extends them).
 * @param {{ strands: import('../ribbon/shapes.js').Strand[], hold: number, reduced: boolean,
 *   view: { k: number, x: number, y: number, width: number, height: number } }} props
 *   hold: ms to wait before the morph starts (Time's pause)
 */
export default function Ribbon({ strands, hold, reduced, view }) {
  const svg = useRef(null);
  const engine = useRef(null);

  useEffect(() => {
    engine.current = createRibbon(svg.current, { reduced });
    return () => engine.current.destroy();
  }, [reduced]);

  useEffect(() => {
    engine.current.show(strands, { hold });
  }, [strands, hold, reduced]);

  return (
    <svg
      className="ribbon"
      ref={svg}
      viewBox={`${-view.x / view.k} ${-view.y / view.k} ${view.width / view.k} ${view.height / view.k}`}
      width={view.width}
      height={view.height}
      aria-hidden="true"
    >
      {GROUPS.map((i) => (
        <g key={i} fill="none" strokeLinejoin="round">
          <path />
          <path />
          <path />
        </g>
      ))}
    </svg>
  );
}
