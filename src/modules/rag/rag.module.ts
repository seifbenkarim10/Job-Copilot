import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { RagService } from './rag.service';
import { RagController } from './rag.controller';
import { JobsFetcher } from './jobs.fetcher';
import { MongooseModule } from '@nestjs/mongoose';
import { Job, JobSchema } from './schemas/job.schema';
import { Company, CompanySchema } from './schemas/company.schema';
import { Skill, SkillSchema } from './schemas/skill.schema';

@Module({
  imports: [
    HttpModule,
    MongooseModule.forFeature([
      { name: Job.name, schema: JobSchema },
      { name: Company.name, schema: CompanySchema },
      { name: Skill.name, schema: SkillSchema },
    ]),
  ],
  controllers: [RagController],
  providers: [RagService, JobsFetcher],
  exports: [RagService],
})
export class RagModule {}
