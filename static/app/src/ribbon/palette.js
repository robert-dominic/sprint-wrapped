/** The story palette as values (the ribbon draws SVG, which can't read CSS variables). Same as tokens.css. */
export const PALETTE = Object.freeze({
  bg: '#14101F',
  ink: '#FFF4E6',
  blue: '#669DF1',
  green: '#4BCE97',
  coral: '#F87168',
  yellow: '#EED12B',
  purple: '#C97CF4',
  dim: '#51456B',
});

/** Person colours in the order Rodie used them (Jane blue, Ada green, Tom yellow, Sam purple, Kofi coral). */
export const PERSON_COLOURS = Object.freeze([PALETTE.blue, PALETTE.green, PALETTE.yellow, PALETTE.purple, PALETTE.coral]);

/**
 * A stable colour per person: their place in the sprint's people list, round the five colours.
 * @param {Array<{ id: string }>} people story.sprint.people
 * @returns {(id: string | null) => string}
 */
export function personColours(people) {
  const index = new Map(people.map((p, i) => [p.id, i]));
  return (id) => PERSON_COLOURS[(index.get(id) ?? 0) % PERSON_COLOURS.length];
}
