
export interface ParsedResume {
  personalInfo: {
    fullName: string | null;
    email: string | null;
    phone: string | null;
    location: string | null;
    headline: string | null;
  };

  professionalSummary: string | null;

  skills: string[];

  totalExperience: number | null;

  workExperience: Array<{
    company: string | null;
    jobTitle: string | null;
    startDate: string | null;
    endDate: string | null;
    description: string[];
  }>;

  education: Array<{
    institution: string | null;
    degree: string | null;
    fieldOfStudy: string | null;
    graduationYear: number | null;
  }>;
}
