import { describe, it, expect } from 'vitest';
import { pickFields } from '../../src/jira/fieldRules.js';
import fields from '../fixtures/jira/fields.json' with { type: 'json' };

describe('pickFields', () => {
  it('finds the Sprint field by schema and number points fields by name', () => {
    expect(pickFields(fields)).toEqual({ sprintFieldId: 'customfield_10020', pointsFieldIds: ['customfield_10016', 'customfield_10028'] });
  });

  it('returns nothing when the site has neither', () => {
    expect(pickFields([{ id: 'summary', name: 'Summary', schema: { type: 'string' } }])).toEqual({ sprintFieldId: null, pointsFieldIds: [] });
  });
});
