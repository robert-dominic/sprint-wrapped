/**
 * A person's initials on their colour, as in Rodie's frames (Jira avatar images would load from
 * outside the app).
 * @param {{ name: string, colour: string, size?: number, className?: string }} props
 */
export default function Avatar({ name, colour, size = 72, className = '' }) {
  const initials = initialsOf(name);
  return (
    <span className={`avatar ${className}`} style={{ background: colour, width: size, height: size, fontSize: size * 0.38 }} aria-hidden="true">
      {initials}
    </span>
  );
}

/** "Jane Doe" → "JD"; a single name gives its first two letters: "Ada" → "AD". */
function initialsOf(name) {
  const words = String(name || '?').trim().split(/\s+/);
  if (words.length > 1) return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  return words[0].slice(0, 2).toUpperCase();
}
