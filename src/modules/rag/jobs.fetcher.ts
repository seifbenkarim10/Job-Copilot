import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Job, JobDocument } from './schemas/job.schema';

export interface RawJob {
  _id: string;
  title: string;
  description: string;
  location?: string;
  isRemote: boolean;
  type: string;
  experienceLevel?: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  applyUrl?: string;
  postedAt?: string;
  company?: { name: string; logo?: string };
  skills?: { name: string }[];
}

@Injectable()
export class JobsFetcher {
  private readonly logger = new Logger(JobsFetcher.name);

  constructor(@InjectModel(Job.name) private jobModel: Model<JobDocument>) {}

  async fetchJobs(limit = 200): Promise<RawJob[]> {
    try {
      this.logger.log(`Fetching ${limit} jobs from MongoDB directly`);

      const jobs = await this.jobModel
        .find({ isActive: true })
        .populate('company', 'name logo')
        .populate('skills', 'name')
        .limit(limit)
        .lean();

      this.logger.log(`Fetched ${jobs.length} jobs`);
      return jobs as unknown as RawJob[];
    } catch (err: any) {
      this.logger.error('Failed to fetch jobs from DB', err?.message);
      return [];
    }
  }

  jobToText(job: RawJob): string {
    const skills = job.skills?.map((s) => s.name).join(', ') ?? 'not specified';
    const salary =
      job.salaryMin && job.salaryMax
        ? `${job.salaryMin}–${job.salaryMax} ${job.salaryCurrency ?? 'USD'}`
        : 'not specified';

    return `
Job Title: ${job.title}
Company: ${job.company?.name ?? 'Unknown'}
Location: ${job.location ?? 'Not specified'}
Remote: ${job.isRemote ? 'Yes' : 'No'}
Type: ${job.type}
Experience Level: ${job.experienceLevel ?? 'Not specified'}
Salary: ${salary}
Skills: ${skills}
Description: ${job.description?.replace(/<[^>]*>/g, '').substring(0, 500)}
Apply: ${job.applyUrl ?? 'N/A'}
    `.trim();
  }
}
