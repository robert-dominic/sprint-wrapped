import { useRef } from 'react';
import { useFitSize } from '../hooks/useFitSize.js';
import { sizeRange } from '../slides/fit.js';

/** Label sizes: Extra small (25) down to 16, so a column name never truncates. */
const SIZES = sizeRange(25, 16);

/**
 * Where an unfinished item stopped: one bar per board column, filled up to the column it stopped
 * in. Each name is centred under its own bar, with clear space between slots; the names share one
 * size, the largest at which every name fits its slot.
 * @param {{ columns: string[], stoppedIndex: number, stoppedIn: string }} props
 */
export default function ColumnTrack({ columns, stoppedIndex, stoppedIn }) {
  const ref = useRef(null);
  const size = useFitSize(
    SIZES,
    (s) => {
      const el = ref.current;
      el.style.fontSize = `${s}px`;
      return [...el.querySelectorAll('.track-name')].every((n) => n.scrollWidth <= n.clientWidth + 1);
    },
    columns.join('|'),
  );
  return (
    <ol ref={ref} className="column-track" style={{ fontSize: size }} aria-label={`Stopped in ${stoppedIn}`}>
      {columns.map((name, i) => (
        <li key={name} className={i <= stoppedIndex ? 'reached' : ''} aria-current={i === stoppedIndex ? 'step' : undefined}>
          <span className="track-bar" />
          <span className="track-name">{name}</span>
        </li>
      ))}
    </ol>
  );
}
