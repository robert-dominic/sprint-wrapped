const LABELS = {
  wrapped: 'Wrapped',
  'not-wrapped': 'Not wrapped yet',
  'in-progress': 'In progress',
};

/**
 * @param {{ kind: 'wrapped' | 'not-wrapped' | 'in-progress' }} props
 */
export default function Badge({ kind }) {
  return <span className={`badge badge-${kind}`}>{LABELS[kind]}</span>;
}
