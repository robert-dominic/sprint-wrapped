import { useEffect, useRef } from 'react';

const COLOURS = ['#669DF1', '#4BCE97', '#F87168', '#EED12B', '#C97CF4', '#FFF4E6'];
const PIECES = 140;
const DURATION_MS = 3200;

/**
 * A short burst of confetti on a canvas over the stage (hand-made, bundled). Never blocks clicks
 * (pointer-events: none). The player shows it once per visit, and not at all with reduced motion.
 */
export default function Celebration() {
  const canvas = useRef(null);

  useEffect(() => {
    const ctx = canvas.current.getContext('2d');
    const pieces = Array.from({ length: PIECES }, (_, i) => ({
      x: 960 + (Math.random() - 0.5) * 400,
      y: 700,
      vx: (Math.random() - 0.5) * 26,
      vy: -18 - Math.random() * 22,
      size: 10 + Math.random() * 14,
      turn: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 0.3,
      colour: COLOURS[i % COLOURS.length],
    }));
    const start = performance.now();
    let last = start;
    let frame = 0;
    const draw = (now) => {
      const dt = Math.min(2, (now - last) / 16.7);
      last = now;
      ctx.clearRect(0, 0, 1920, 1080);
      const fade = Math.max(0, 1 - (now - start) / DURATION_MS);
      for (const p of pieces) {
        p.vy += 0.6 * dt;
        p.vx *= 0.99;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.turn += p.spin * dt;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.turn);
        ctx.fillStyle = p.colour;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      }
      if (fade > 0) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={canvas} className="celebration" width="1920" height="1080" aria-hidden="true" />;
}
