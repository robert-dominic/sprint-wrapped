const PATHS = {
  'arrow-right': 'M4 12h15M13 6l6 6-6 6',
  'arrow-left': 'M20 12H5M11 6l-6 6 6 6',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7',
  'chevron-down': 'M6 9l6 6 6-6',
  'chevron-left': 'M15 6l-6 6 6 6',
  'chevron-right': 'M9 6l6 6-6 6',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',
};

/**
 * A small line icon drawn in the text colour, sized to the font (1em) and centred on the text's
 * middle, so icons and words share one centre line in buttons and chips (glyphs like "→" and "✕"
 * sit at different heights in each font).
 * Decorative: buttons that show only an icon carry their own aria-label.
 * @param {{ name: keyof typeof PATHS }} props
 */
export default function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
