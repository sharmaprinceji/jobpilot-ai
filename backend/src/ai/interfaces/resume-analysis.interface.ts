export interface ResumeSkill {
  name: string;
  category:
    | 'PROGRAMMING_LANGUAGE'
    | 'FRAMEWORK'
    | 'DATABASE'
    | 'CLOUD'
    | 'DEVOPS'
    | 'TOOL'
    | 'CONCEPT'
    | 'OTHER';
}

export interface ResumeExperience {
  company: string | null;
  jobTitle: string | null;
  startDate: string | null;
  endDate: string | null;
  responsibilities: string[];
}

export interface ResumeEducation {
  institution: string | null;
  degree: string | null;
  fieldOfStudy: string | null;
  graduationYear: number | null;
}

export interface ResumeProject {
  name: string;
  description: string;
  technologies: string[];
}

export interface ResumeAnalysis {
  candidateName: string | null;
  professionalHeadline: string | null;
  professionalSummary: string;
  totalExperienceYears: number | null;
  skills: ResumeSkill[];
  experience: ResumeExperience[];
  education: ResumeEducation[];
  projects: ResumeProject[];
  strengths: string[];
  missingInformation: string[];
  suggestedRoles: string[];
}