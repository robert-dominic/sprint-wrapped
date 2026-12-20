import { STRANDS, startStrands, bleedEnds } from './shapes.js';

/**
 * The ribbon engine, ported from Rodie's prototype: 5 strands of 60 points travel from one shape
 * to the next with an eased 1.1 s morph, 60 ms apart per strand, blending width and colour, with a
 * gentle sway. Draws into an <svg> that has 5 <g> children of 3 <path>s each (outline, colour,
 * highlight). Pauses while the tab is hidden; destroy() stops it. With reduced motion every shape
 * is drawn final at once and nothing moves.
 */

const MORPH_MS = 1100;
const STAGGER_MS = 60;
const OUTLINE = '#14101F';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/**
 * A smooth SVG path through the points (Catmull-Rom turned into cubic Béziers), so 60 points draw
 * round loops instead of corners. Ends that touch a stage edge run on straight past it, along the
 * strand's direction there (bleedEnds), so the full-bleed ribbon shows no cut ends.
 * @param {Array<[number, number]>} p
 */
function smoothPath(p) {
  const f = (v) => v.toFixed(1);
  const [before, after] = bleedEnds(p);
  let d = before ? `M${f(before[0])} ${f(before[1])}L${f(p[0][0])} ${f(p[0][1])}` : `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let k = 0; k < p.length - 1; k++) {
    const a = p[k - 1] ?? p[k];
    const b = p[k];
    const c = p[k + 1];
    const e = p[k + 2] ?? c;
    d += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (e[0] - b[0]) / 6)} ${f(c[1] - (e[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  if (after) d += `L${f(after[0])} ${f(after[1])}`;
  return d;
}

const norm = (s) => ({ p: s.points, w: s.width, b: s.sway, c: hex(s.colour) });

/**
 * @param {SVGSVGElement} svg
 * @param {{ reduced: boolean }} options
 * @returns {{ show: (strands: import('./shapes.js').Strand[], options?: { hold?: number }) => void, destroy: () => void }}
 */
export function createRibbon(svg, { reduced }) {
  const groups = [...svg.querySelectorAll('g')].slice(0, STRANDS).map((g) => [...g.querySelectorAll('path')]);
  let now = startStrands().map(norm);
  let from = now;
  let to = now;
  let t0 = 0;
  let hold = 0;
  let frameId = 0;
  let stopped = false;

  function step(ts) {
    now = to.map((b, i) => {
      const a = from[i];
      const q = reduced ? 1 : ease(Math.max(0, Math.min(1, (ts - t0 - hold - i * STAGGER_MS) / MORPH_MS)));
      if (q === 1) return b;
      return {
        p: b.p.map((pt, k) => [lerp(a.p[k][0], pt[0], q), lerp(a.p[k][1], pt[1], q)]),
        w: lerp(a.w, b.w, q),
        b: lerp(a.b, b.b, q),
        c: b.c.map((v, k) => lerp(a.c[k], v, q)),
      };
    });
    now.forEach((s, i) => {
      const pts = s.p.map((pt, k) => [pt[0], pt[1] + (s.b && !reduced ? s.b * Math.sin(ts / 900 + k * 0.16 + i) : 0)]);
      const d = smoothPath(pts);
      const [outline, body, shine] = groups[i];
      for (const el of [outline, body, shine]) el.setAttribute('d', d);
      outline.setAttribute('stroke', OUTLINE);
      outline.setAttribute('stroke-width', String(s.w + (s.w < 110 && s.w > 10 ? 10 : 0)));
      body.setAttribute('stroke-width', String(s.w));
      body.setAttribute('stroke', `rgb(${s.c.map(Math.round).join(',')})`);
      shine.setAttribute('stroke', '#fff');
      shine.setAttribute('stroke-opacity', '0.28');
      shine.setAttribute('stroke-width', String(s.w < 70 ? s.w * 0.1 : 0));
    });
  }

  function loop(ts) {
    step(ts);
    if (!stopped && !document.hidden && !reduced) frameId = requestAnimationFrame(loop);
  }

  function start() {
    cancelAnimationFrame(frameId);
    frameId = requestAnimationFrame(loop);
  }

  const onVisibility = () => {
    if (!document.hidden && !stopped) start();
  };
  document.addEventListener('visibilitychange', onVisibility);

  return {
    show(strands, options = {}) {
      from = now;
      to = strands.map(norm);
      t0 = performance.now();
      hold = options.hold ?? 0;
      start();
    },
    destroy() {
      stopped = true;
      cancelAnimationFrame(frameId);
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
}
