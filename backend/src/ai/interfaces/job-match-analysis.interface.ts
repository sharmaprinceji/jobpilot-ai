export interface JobMatchAnalysis {
  overallScore: number;

  matchLevel:
    | 'EXCELLENT'
    | 'GOOD'
    | 'MODERATE'
    | 'LOW';

  summary: string;

  matchedSkills: string[];

  missingSkills: string[];

  additionalSkills: string[];

  experienceMatch: {
    candidateExperience: number | null;
    requiredExperience: string | null;
    assessment: string;
  };

  qualificationMatch: {
    assessment: string;
    details: string[];
  };

  strengths: string[];

  gaps: string[];

  recommendations: string[];

  suggestedImprovements: string[];
}