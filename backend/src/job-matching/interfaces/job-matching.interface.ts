
export interface CandidateMatchingProfile {
  skills: readonly string[];
  targetRoles: readonly string[];
  preferredCities: readonly string[];
  preferredWorkModes: readonly string[];
  minExperience: number;
  maxExperience: number;
}

export interface MatchingJob {
  id: string;
  title: string;
  company: string;
  location: string | null;
  workMode: string | null;
  description: string;
  experienceMin: number | null;
  experienceMax: number | null;
}

export interface MatchBreakdown {
  skills: number;
  role: number;
  experience: number;
  location: number;
  workMode: number;
}

export interface JobMatchResult {
  jobId: string;
  company: string;
  title: string;
  matchScore: number;
  matchLevel: 'EXCELLENT' | 'GOOD' | 'MODERATE' | 'LOW';
  matchedSkills: string[];
  missingSkills: string[];
  reasons: string[];
  breakdown: MatchBreakdown;
}
