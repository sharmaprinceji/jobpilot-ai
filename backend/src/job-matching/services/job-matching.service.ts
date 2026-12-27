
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

    calculateMatch(
        candidate: CandidateMatchingProfile,
        job: MatchingJob,
    ): JobMatchResult {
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

        const roleMatched = candidate.targetRoles.some((role) =>
            this.containsTerm(job.title, role),
        );

        const roleScore = roleMatched ? this.weights.role : 0;

        const experienceScore = this.calculateExperienceScore(
            candidate.minExperience,
            candidate.maxExperience,
            job.experienceMin,
            job.experienceMax,
        );

        const locationMatched =
            candidate.preferredCities.length === 0 ||
            candidate.preferredCities.some(
                (city) =>
                    job.location?.toLowerCase().includes(city.toLowerCase()),
            );

        const locationScore = locationMatched
            ? this.weights.location
            : 0;

        const workModeMatched =
            candidate.preferredWorkModes.length === 0 ||
            candidate.preferredWorkModes.some(
                (mode) =>
                    job.workMode?.toLowerCase() === mode.toLowerCase(),
            );

        const workModeScore = workModeMatched
            ? this.weights.workMode
            : 0;

        const matchScore = Math.min(
            100,
            skillsScore +
            roleScore +
            experienceScore +
            locationScore +
            workModeScore,
        );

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
            reasons.push('Experience requirements are compatible.');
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

    private calculateExperienceScore(
        candidateMin: number,
        candidateMax: number,
        jobMin: number | null,
        jobMax: number | null,
    ): number {
        // Unknown job experience requirements: neutral partial score.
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


    rankJobs(
        candidate: CandidateMatchingProfile,
        jobs: MatchingJob[],
    ): JobMatchResult[] {
        return jobs
            .map((job) => this.calculateMatch(candidate, job))
            .sort((a, b) => b.matchScore - a.matchScore);
    }

}
