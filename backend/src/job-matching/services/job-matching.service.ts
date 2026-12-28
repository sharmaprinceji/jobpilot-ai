
import { Injectable } from '@nestjs/common';

import type {
    CandidateMatchingProfile,
    MatchingJob,
    JobMatchResult,
} from '../interfaces/job-matching.interface.js';

@Injectable()
export class JobMatchingService {
    private readonly weights = {
        skills: 35,
        role: 25,
        experience: 20,
        location: 10,
        workMode: 10,
    };

    /**
     * Maps candidate target roles to relevant job-title keywords.
     * Keep aliases specific to avoid unrelated job recommendations.
     */
    private readonly roleAliases: Record<string, string[]> = {
        'node.js backend developer': [
            'node.js developer',
            'nodejs developer',
            'node.js backend',
            'nodejs backend',
            'node.js engineer',
            'nodejs engineer',
            'backend engineer',
            'backend developer',
        ],

        'nestjs developer': [
            'nestjs developer',
            'nest.js developer',
            'nestjs engineer',
            'nest.js engineer',
            'nestjs backend',
            'nest.js backend',
        ],

        'java spring boot developer': [
            'java developer',
            'java backend developer',
            'spring boot developer',
            'spring boot engineer',
            'java software engineer',
            'java backend engineer',
        ],

        'full stack developer': [
            'full stack developer',
            'fullstack developer',
            'full stack engineer',
            'fullstack engineer',
            'software engineer full stack',
        ],
    };

    calculateMatch(
        candidate: CandidateMatchingProfile,
        job: MatchingJob,
    ): JobMatchResult {
        // 1. Skill matching
        const matchedSkills = candidate.skills.filter((skill) =>
            this.containsTerm(job.description, skill),
        );

        const missingSkills = candidate.skills.filter(
            (skill) => !matchedSkills.includes(skill),
        );

        const skillsScore =
            candidate.skills.length === 0
                ? 0
                : Math.round(
                    (matchedSkills.length / candidate.skills.length) *
                    this.weights.skills,
                );

        // 2. Role matching
        const roleMatched = this.isRoleMatched(
            candidate.targetRoles,
            job.title,
        );

        const roleScore = roleMatched ? this.weights.role : 0;

        // 3. Experience matching
        const experienceScore = this.calculateExperienceScore(
            candidate.minExperience,
            candidate.maxExperience,
            job.experienceMin,
            job.experienceMax,
        );

        // 4. Location matching
        const locationMatched = this.isLocationMatched(
            candidate.preferredCities,
            job.location,
        );

        const locationScore = locationMatched
            ? this.weights.location
            : 0;

        // 5. Work mode matching
        const workModeMatched =
            candidate.preferredWorkModes.length === 0 ||
            candidate.preferredWorkModes.some(
                (mode) =>
                    job.workMode?.toLowerCase() === mode.toLowerCase(),
            );

        const workModeScore = workModeMatched
            ? this.weights.workMode
            : 0;

        // Final score
        const matchScore = Math.min(
            100,
            skillsScore +
            roleScore +
            experienceScore +
            locationScore +
            workModeScore,
        );

        // Match reasons
        const reasons: string[] = [];

        if (matchedSkills.length > 0) {
            reasons.push(
                `Matched ${matchedSkills.length} candidate skills.`,
            );
        }

        if (roleMatched) {
            reasons.push('Job title matches your target roles.');
        }

        if (experienceScore > 0) {
            reasons.push('Experience requirements are compatible or unknown.');
        }

        if (locationMatched) {
            reasons.push('Location matches your preferences.');
        }

        if (workModeMatched) {
            reasons.push('Work mode matches your preferences.');
        }

        return {
            jobId: job.id,
            company: job.company,
            title: job.title,
            matchScore,
            matchLevel: this.getMatchLevel(matchScore),
            matchedSkills,
            missingSkills,
            reasons,
            breakdown: {
                skills: skillsScore,
                role: roleScore,
                experience: experienceScore,
                location: locationScore,
                workMode: workModeScore,
            },
        };
    }

    /**
     * Calculates experience compatibility.
     * Unknown job experience receives a neutral partial score.
     */
    private calculateExperienceScore(
        candidateMin: number,
        candidateMax: number,
        jobMin: number | null,
        jobMax: number | null,
    ): number {
        if (jobMin === null && jobMax === null) {
            return Math.round(this.weights.experience / 2);
        }

        const requiredMin = jobMin ?? 0;
        const requiredMax = jobMax ?? 50;

        const overlaps =
            candidateMin <= requiredMax &&
            candidateMax >= requiredMin;

        return overlaps ? this.weights.experience : 0;
    }

    private containsTerm(text: string, term: string): boolean {
        const normalizedText = text.toLowerCase();
        const normalizedTerm = term.trim().toLowerCase();

        if (!normalizedTerm) {
            return false;
        }

        return normalizedText.includes(normalizedTerm);
    }

    private getMatchLevel(
        score: number,
    ): JobMatchResult['matchLevel'] {
        if (score >= 85) return 'EXCELLENT';
        if (score >= 70) return 'GOOD';
        if (score >= 50) return 'MODERATE';

        return 'LOW';
    }

    /**
     * Calculates and sorts job recommendations.
     */
    rankJobs(
        candidate: CandidateMatchingProfile,
        jobs: MatchingJob[],
    ): JobMatchResult[] {
        return jobs
            .map((job) => this.calculateMatch(candidate, job))
            .sort((a, b) => b.matchScore - a.matchScore);
    }

    /**
     * Filters jobs that are not eligible for the candidate.
     */

    isEligible(
        candidate: CandidateMatchingProfile,
        job: MatchingJob,
    ): boolean {
        // Reject incompatible experience requirements.
        if (
            job.experienceMin !== null &&
            job.experienceMin > candidate.maxExperience
        ) {
            return false;
        }

        if (
            job.experienceMax !== null &&
            job.experienceMax < candidate.minExperience
        ) {
            return false;
        }

        // Reject roles that do not match candidate targets.
        if (!this.isRoleMatched(candidate.targetRoles, job.title)) {
            return false;
        }

        // Reject clearly senior positions.
        if (!this.isSeniorityEligible(job.title)) {
            return false;
        }

        // Apply India / India-compatible remote location policy.
        if (!this.isLocationEligible(job.location)) {
            return false;
        }

        return true;
    }


    /**
     * Normalizes common Indian city name variations.
     */
    private normalizeLocation(value: string): string {
        const normalized = value.trim().toLowerCase();

        const aliases: Record<string, string> = {
            bangalore: 'bengaluru',
            bengaluru: 'bengaluru',
            gurgaon: 'gurugram',
            gurugram: 'gurugram',
            bombay: 'mumbai',
            mumbai: 'mumbai',
        };

        return aliases[normalized] ?? normalized;
    }

    private isLocationMatched(
        preferredCities: readonly string[],
        jobLocation: string | null,
    ): boolean {
        if (preferredCities.length === 0) {
            return true;
        }

        if (!jobLocation) {
            return false;
        }

        const job = this.normalizeLocation(jobLocation);

        return preferredCities.some((city) => {
            const preferred = this.normalizeLocation(city);

            return (
                job.includes(preferred) ||
                preferred.includes(job)
            );
        });
    }

    /**
     * Matches job titles against candidate target roles and aliases.
     */
    private isRoleMatched(
        targetRoles: readonly string[],
        jobTitle: string,
    ): boolean {
        if (targetRoles.length === 0) {
            return true;
        }

        const title = jobTitle.trim().toLowerCase();

        return targetRoles.some((role) => {
            const normalizedRole = role.trim().toLowerCase();

            const aliases: string[] =
                this.roleAliases[normalizedRole] ?? [normalizedRole];

            return aliases.some((alias: string) =>
                title.includes(alias.toLowerCase()),
            );
        });
    }


    private isSeniorityEligible(jobTitle: string): boolean {
        const title = jobTitle.toLowerCase();

        const seniorityPatterns = [
            /\bstaff\b/,
            /\bprincipal\b/,
            /\bdistinguished\b/,
            /\bengineering manager\b/,
            /\bmanager\b/,
            /\bdirector\b/,
            /\bvice president\b/,
            /\bvp\b/,
            /\bhead of\b/,
            /\bchief\b/,
        ];

        return !seniorityPatterns.some((pattern) => pattern.test(title));
    }

    private isLocationEligible(jobLocation: string | null): boolean {
        if (!jobLocation) {
            // Unknown location should not automatically be considered eligible.
            return false;
        }

        const location = jobLocation.toLowerCase().trim();

        const indiaLocations = [
            'india',
            'bengaluru',
            'bangalore',
            'noida',
            'delhi',
            'gurugram',
            'gurgaon',
            'mumbai',
            'hyderabad',
            'pune',
            'chennai',
            'kolkata',
            'ranchi',
            'patna',
            'varanasi',
        ];

        const isIndiaJob = indiaLocations.some((city) =>
            location.includes(city),
        );

        const supportsIndiaRemote =
            /\bremote\b/.test(location) &&
            (
                /\bworldwide\b/.test(location) ||
                /\bglobal\b/.test(location) ||
                /\banywhere\b/.test(location) ||
                /\bindia\b/.test(location)
            );

        return isIndiaJob || supportsIndiaRemote;
    }

}
