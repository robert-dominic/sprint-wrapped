import { useLayoutEffect, useRef, useState } from 'react';

const WIDTH = 1920;
const HEIGHT = 1080;

/**
 * The fixed 1920×1080 stage, scaled with transform: scale(k) to fit its box,
 * k = min(width / 1920, height / 1080), and centred. The box is the player (exactly the visible
 * height), so the stage never makes the page scroll.
 * - `back(view)` renders behind the stage across the whole player (the ribbon, full bleed); view
 *   gives the stage's place in the player: { k, x, y, width, height }.
 * - `dimBands` dims the bands beside the stage (a popup dims the stage itself).
 * - `edge(k)` renders things that belong to the whole player box rather than the stage (the side
 *   panel, flush with the player's right edge), at the stage's scale k.
 * @param {{ children: import('react').ReactNode, back?: (view: { k: number, x: number, y: number, width: number, height: number }) => import('react').ReactNode,
 *   dimBands?: boolean, edge?: (k: number) => import('react').ReactNode }} props
 */
export default function Stage({ children, back, dimBands = false, edge }) {
  const hold = useRef(null);
  const [box, setBox] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const el = hold.current;
    const measure = () => setBox({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const k = box.width && box.height ? Math.min(box.width / WIDTH, box.height / HEIGHT) : 0;
  const x = (box.width - WIDTH * k) / 2;
  const y = (box.height - HEIGHT * k) / 2;

  return (
    <div className="stage-hold" ref={hold}>
      {back && k > 0 && <div className="stage-back">{back({ k, x, y, width: box.width, height: box.height })}</div>}
      {dimBands && k > 0 && <div className="band-dim" aria-hidden="true" style={{ left: x, top: y, width: WIDTH * k, height: HEIGHT * k }} />}
      <div className="stage" style={{ transform: `translate(${x}px, ${y}px) scale(${k})` }}>
        {children}
      </div>
      {edge && k > 0 && <div className="stage-edge">{edge(k)}</div>}
    </div>
  );
}
