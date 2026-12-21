const TIP_ID = 'story-tip';
/** Half the tooltip's widest box, so a tip near the stage's side stays on the stage. */
const HALF_WIDTH = 280;
const GAP = 12;
/** Hover this long before a tip shows (also in Present mode: the tip is drawn on the stage). */
export const TIP_DELAY_MS = 400;
let pending = 0;

/** Drops a tip that is still waiting for its delay (slide change, popup opening). */
export const cancelTip = () => clearTimeout(pending);

/**
 * The one hover tip of the story (award pills, team numbers), drawn on the stage above
 * everything, so no card or popup clips it. `tip` comes from `tipProps`.
 * @param {{ tip: { text: string, x: number, top: number, bottom: number } | null }} props
 */
export default function Tooltip({ tip }) {
  if (!tip) return null;
  const below = tip.top < 200;
  const left = Math.max(HALF_WIDTH + 16, Math.min(1920 - HALF_WIDTH - 16, tip.x));
  return (
    <p id={TIP_ID} role="tooltip" className={`tooltip t-xsmall ${below ? 'tooltip-below' : ''}`} style={{ left, top: below ? tip.bottom + GAP : tip.top - GAP }}>
      {tip.text}
    </p>
  );
}

/**
 * Props that show `text` as the tip while the element is hovered or focused, after a short delay
 * (TIP_DELAY_MS); only one tip is ever pending. Elements that
 * aren't buttons get `focusable`, so keyboard users can reach the tip too.
 * @param {(tip: object | null) => void} setTip
 * @param {string | undefined} text
 * @param {{ focusable?: boolean }} [options]
 */
export function tipProps(setTip, text, { focusable = false } = {}) {
  if (!text) return {};
  const show = (event) => {
    const el = event.currentTarget;
    const stage = el.closest('.stage');
    if (!stage) return;
    const r = el.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    const k = s.width / 1920;
    const tip = { text, x: (r.left + r.width / 2 - s.left) / k, top: (r.top - s.top) / k, bottom: (r.bottom - s.top) / k };
    clearTimeout(pending);
    pending = setTimeout(() => setTip(tip), TIP_DELAY_MS);
  };
  const hide = () => {
    clearTimeout(pending);
    setTip(null);
  };
  return { onMouseEnter: show, onMouseLeave: hide, onFocus: show, onBlur: hide, 'aria-describedby': TIP_ID, ...(focusable ? { tabIndex: 0 } : {}) };
}
