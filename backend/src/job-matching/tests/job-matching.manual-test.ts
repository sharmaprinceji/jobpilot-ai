
import { JobMatchingService } from '../services/job-matching.service.js';

import type {
  CandidateMatchingProfile,
  MatchingJob,
} from '../interfaces/job-matching.interface.js';

const matchingService = new JobMatchingService();

const candidate: CandidateMatchingProfile = {
  skills: [
    'Node.js',
    'NestJS',
    'TypeScript',
    'PostgreSQL',
    'Redis',
    'Kafka',
  ],
  targetRoles: [
    'Backend Developer',
    'Node.js Developer',
  ],
  preferredCities: ['Bangalore', 'Remote'],
  preferredWorkModes: ['REMOTE', 'HYBRID'],
  minExperience: 0,
  maxExperience: 3,
};

const jobs: MatchingJob[] = [
  {
    id: 'job-001',
    title: 'Node.js Backend Developer',
    company: 'Stripe',
    location: 'Remote, India',
    workMode: 'REMOTE',
    description:
      'Looking for Node.js, NestJS, TypeScript, PostgreSQL and Redis experience.',
    experienceMin: 1,
    experienceMax: 3,
  },
  {
    id: 'job-002',
    title: 'Java Spring Boot Developer',
    company: 'Example Technologies',
    location: 'Pune',
    workMode: 'ONSITE',
    description:
      'Looking for Java, Spring Boot, MySQL and Hibernate experience.',
    experienceMin: 2,
    experienceMax: 4,
  },
];

const results = jobs
  .map((job) => matchingService.calculateMatch(candidate, job))
  .sort((a, b) => b.matchScore - a.matchScore);

console.log(
  JSON.stringify(results, null, 2),
);
