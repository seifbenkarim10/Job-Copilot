import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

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

  constructor(
    private http: HttpService,
    private config: ConfigService,
  ) {}

  async fetchJobs(limit = 200): Promise<RawJob[]> {
    try {
      this.logger.log(`Fetching ${limit} jobs from job-platform`);
      const url = `${this.config.get('jobPlatformUrl')}/jobs`;

      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      const { data } = await firstValueFrom(
        this.http.get(url, { params: { limit, page: 1 } }),
      );

      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      this.logger.log(`Fetched ${data.data.length} jobs`);
      // eslint-disable-next-line @typescript-eslint/no-unsafe-return,@typescript-eslint/no-unsafe-member-access
      return data.data;
    } catch (err: any) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
      this.logger.error('Failed to fetch jobs', err?.message);
      return [];
    }
  }

  // convert a job to a string for embedding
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
