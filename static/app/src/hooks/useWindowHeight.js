import { useEffect, useState } from 'react';

/**
 * The iframe's own height. With `layout: blank`, Jira gives our iframe a fixed height: exactly the
 * visible area below its tabs (measured in Jira: innerHeight stays put when the content grows).
 * So the player fills window.innerHeight and follows resizes; no measuring is needed.
 * @returns {number}
 */
export function useWindowHeight() {
  const [height, setHeight] = useState(() => window.innerHeight);
  useEffect(() => {
    const onResize = () => setHeight(window.innerHeight);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return height;
}
