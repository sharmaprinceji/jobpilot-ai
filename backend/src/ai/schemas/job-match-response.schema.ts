
export const JOB_MATCH_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    overallScore: {
      type: 'integer',
      minimum: 0,
      maximum: 100,
    },
    matchLevel: {
      type: 'string',
      enum: ['EXCELLENT', 'GOOD', 'MODERATE', 'LOW'],
    },
    summary: {
      type: 'string',
    },
    matchedSkills: {
      type: 'array',
      items: { type: 'string' },
    },
    missingSkills: {
      type: 'array',
      items: { type: 'string' },
    },
    additionalSkills: {
      type: 'array',
      items: { type: 'string' },
    },
    experienceMatch: {
      type: 'object',
      properties: {
        candidateExperience: {
          anyOf: [
            { type: 'number', minimum: 0 },
            { type: 'null' },
          ],
        },
        requiredExperience: {
          anyOf: [
            { type: 'string' },
            { type: 'null' },
          ],
        },
        assessment: {
          type: 'string',
        },
      },
      required: [
        'candidateExperience',
        'requiredExperience',
        'assessment',
      ],
      additionalProperties: false,
    },
    qualificationMatch: {
      type: 'object',
      properties: {
        assessment: {
          type: 'string',
        },
        details: {
          type: 'array',
          items: { type: 'string' },
        },
      },
      required: ['assessment', 'details'],
      additionalProperties: false,
    },
    strengths: {
      type: 'array',
      items: { type: 'string' },
    },
    gaps: {
      type: 'array',
      items: { type: 'string' },
    },
    recommendations: {
      type: 'array',
      items: { type: 'string' },
    },
    suggestedImprovements: {
      type: 'array',
      items: { type: 'string' },
    },
  },
  required: [
    'overallScore',
    'matchLevel',
    'summary',
    'matchedSkills',
    'missingSkills',
    'additionalSkills',
    'experienceMatch',
    'qualificationMatch',
    'strengths',
    'gaps',
    'recommendations',
    'suggestedImprovements',
  ],
  additionalProperties: false,
};
