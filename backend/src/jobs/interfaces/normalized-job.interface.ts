
export interface NormalizedJob {
  externalId: string;
  sourceKey: string;

  title: string;
  company: string;
  location: string | null;
  workMode: string | null;
  employmentType: string | null;

  description: string;
  applicationUrl: string;

  experienceMin: number | null;
  experienceMax: number | null;

  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;

  postedAt: Date | null;
  sourceUpdatedAt: Date | null;
}

export interface JobSourceConfig {
  sourceKey: string;
  companyName: string;
  boardToken: string;
}

export interface JobSourceAdapter {
  readonly sourceType: string;

  fetchJobs(config: JobSourceConfig): Promise<NormalizedJob[]>;
}
