import { useState } from 'react';
import Icon from './Icon.jsx';
import { useFocusTrap } from '../hooks/useFocusTrap.js';

/**
 * A drawer that slides in from the right edge of the player (not the stage, so it sits flush
 * against the edge even when bands show beside the stage) over the dimmed player, and scrolls
 * inside itself. It is drawn at stage size and scaled with the stage (`k`), so it keeps its
 * proportions. Closes with ✕, Escape or a click on the dim area, sliding out the way it came
 * (at once with reduced motion).
 * @param {{ title: string, k: number, onClose: () => void, children: import('react').ReactNode }} props
 */
export default function SidePanel({ title, k, onClose, children }) {
  const [leaving, setLeaving] = useState(false);
  const close = () => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) onClose();
    else setLeaving(true);
  };
  const ref = useFocusTrap(close);
  return (
    <div className={`overlay overlay-panel ${leaving ? 'leaving' : ''}`} onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="side-panel-box" style={{ transform: `scale(${k})`, height: `${100 / k}%` }}>
        <aside
          ref={ref}
          className="side-panel"
          role="dialog"
          aria-modal="true"
          aria-label={title}
          tabIndex={-1}
          onAnimationEnd={(e) => leaving && e.target === e.currentTarget && onClose()}
        >
          <div className="side-panel-head">
            <h2 className="h t-medium clamp-2 side-panel-title">{title}</h2>
            <button type="button" className="close-button" onClick={close} aria-label="Close">
              <Icon name="close" />
            </button>
          </div>
          <div className="side-panel-body">{children}</div>
        </aside>
      </div>
    </div>
  );
}
