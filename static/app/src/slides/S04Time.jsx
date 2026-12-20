import { useRef } from 'react';
import { timeLayout, TIME_BAR } from '../ribbon/shapes.js';
import { useFitSize } from '../hooks/useFitSize.js';
import { sizeRange } from './fit.js';
import { timeLine } from './text.js';

/** The ribbon waits this long before it splits; the labels arrive after it. */
export const TIME_PAUSE_MS = 700;

const TONES = { waiting: 'blue', working: 'green', review: 'coral' };
/** A label takes its segment's width, but never less than this (a narrow segment's label then pushes the next one right). */
const MIN_LABEL_WIDTH = 200;
const LABEL_GAP = 24;
/** Label sizes: Small (32) down to 18; all labels share the largest size at which each fits on one line. */
const LABEL_SIZES = sizeRange(32, 18);

/**
 * Slide 4: the biggest share of item-time first (headline), then — after a 0.7 s pause — the
 * ribbon splits into the groups and their labels appear under their parts: "55%" then the group
 * name, each on one line, as wide as the part (pushed right when a part is too narrow, so labels
 * never overlap; groups with no time have no label). When a name doesn't fit, all labels step down
 * a size together.
 * @param {{ slide: object }} props
 */
export default function S04Time({ slide }) {
  const byId = new Map(slide.groups.map((g) => [g.id, g]));
  const box = useRef(null);
  let nextFree = 0;
  const labels = timeLayout(slide)
    .filter((s) => byId.get(s.id).pct > 0)
    .map((s) => {
      const left = Math.max(s.x0, nextFree);
      const width = Math.max(s.x1 - s.x0 - LABEL_GAP, MIN_LABEL_WIDTH);
      nextFree = left + width + LABEL_GAP;
      return { ...s, left, width };
    });
  const size = useFitSize(
    LABEL_SIZES,
    (s) => {
      const els = [...box.current.querySelectorAll('.time-label')];
      for (const el of els) el.style.fontSize = `${s}px`;
      return els.every((el) => el.scrollWidth <= el.clientWidth + 1);
    },
    labels.map((l) => `${l.id}:${Math.round(l.width)}`).join('|'),
  );
  return (
    <>
      <div className="flow">
        <p className={`e t-hero ${TONES[slide.headline.id] ?? ''}`} style={{ '--d': 0 }}>
          {slide.headline.pct}%
        </p>
        <p className="e t-medium" style={{ '--d': 1 }}>
          {timeLine(slide.headline)}
        </p>
      </div>
      <div ref={box}>
        {labels.map((s) => {
          const group = byId.get(s.id);
          return (
            <p key={s.id} className="e at time-label" style={{ '--d': 12, left: s.left, top: TIME_BAR.y + TIME_BAR.height / 2 + 16, width: s.width, fontSize: size }}>
              <b>{group.pct}%</b>
              <span className="soft">{group.label}</span>
            </p>
          );
        })}
      </div>
    </>
  );
}
