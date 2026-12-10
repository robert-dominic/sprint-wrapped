/** Pure: finding the Sprint and story-points fields in GET /rest/api/3/field. */

const SPRINT_SCHEMA = 'com.pyxis.greenhopper.jira:gh-sprint';
const POINTS_NAMES = ['story point estimate', 'story points'];

/**
 * @param {Array<{ id: string, name: string, schema?: { custom?: string, type?: string } }>} fields
 * @returns {{ sprintFieldId: string | null, pointsFieldIds: string[] }} points fields in name order
 */
export function pickFields(fields) {
  const sprint = fields.find((f) => f.schema?.custom === SPRINT_SCHEMA);
  const pointsFieldIds = POINTS_NAMES.flatMap((name) =>
    fields.filter((f) => f.name?.toLowerCase() === name && f.schema?.type === 'number').map((f) => f.id)
  );
  return { sprintFieldId: sprint?.id ?? null, pointsFieldIds };
}
