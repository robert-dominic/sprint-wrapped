/**
 * Pure: where the user is ↔ the path after the project page's URL, kept in Jira's URL history
 * (`view.createHistory`), so a refresh or Back / Forward reopens the same place. Tested in
 * test/ui/route.test.js. Slide numbers in paths count from 1.
 *   Home                    /
 *   a sprint being wrapped  /sprint/4
 *   a sprint's story        /sprint/4/slide/3
 *   the sample story        /sample/slide/3
 */

/**
 * @typedef {{ name: 'home' } | { name: 'sample', slide: number } | { name: 'sprint', sprintId: number, slide: number }} Route
 *   slide: 0-based index (0 when the path has none)
 */

/** @param {Route} route @returns {string} */
export function toPath(route) {
  if (route.name === 'sample') return `/sample/slide/${route.slide + 1}`;
  if (route.name === 'sprint') return route.slide == null ? `/sprint/${route.sprintId}` : `/sprint/${route.sprintId}/slide/${route.slide + 1}`;
  return '/';
}

/**
 * Anything unknown is Home.
 * @param {string | null | undefined} pathname
 * @returns {Route}
 */
export function parsePath(pathname) {
  const parts = String(pathname ?? '').split('/').filter(Boolean);
  const slideOf = (rest) => (rest[0] === 'slide' && /^\d+$/.test(rest[1] ?? '') ? Math.max(0, Number(rest[1]) - 1) : 0);
  if (parts[0] === 'sample') return { name: 'sample', slide: slideOf(parts.slice(1)) };
  if (parts[0] === 'sprint' && /^\d+$/.test(parts[1] ?? '')) return { name: 'sprint', sprintId: Number(parts[1]), slide: slideOf(parts.slice(2)) };
  return { name: 'home' };
}
