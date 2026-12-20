import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const STAGE_HEIGHT = 1080;
const GAP = 8;
const MARGIN = 16;

/**
 * A floating box (dropdown list, calendar) under its anchor, drawn on the stage itself so a
 * popup's scroll box never clips it, and scaled with the stage. It flips above the anchor when
 * there isn't room below. Closes on a press outside it and its anchor.
 * @param {{ anchor: import('react').RefObject<HTMLElement>, width?: number, onClose: () => void,
 *   className?: string, children: import('react').ReactNode }} props
 */
export default function Popover({ anchor, width, onClose, className = '', children }) {
  const box = useRef(null);
  const [place, setPlace] = useState(null);
  const stage = anchor.current?.closest('.stage');

  useLayoutEffect(() => {
    const a = anchor.current.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    const k = s.width / 1920;
    const left = (a.left - s.left) / k;
    const below = (a.bottom - s.top) / k + GAP;
    const above = (a.top - s.top) / k - GAP;
    const height = box.current.offsetHeight;
    const fitsBelow = below + height <= STAGE_HEIGHT - MARGIN;
    setPlace({ left, width: width ?? a.width / k, top: fitsBelow || above < height ? Math.min(below, STAGE_HEIGHT - MARGIN - height) : above - height });
  }, [anchor, stage, width]);

  useEffect(() => {
    const onDown = (e) => {
      if (!box.current?.contains(e.target) && !anchor.current?.contains(e.target)) onClose();
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [anchor, onClose]);

  if (!stage) return null;
  return createPortal(
    <div ref={box} className={`popover ${className}`} data-own-escape="" style={place ? { left: place.left, top: place.top, width: place.width } : { visibility: 'hidden', width }}>
      {children}
    </div>,
    stage,
  );
}
