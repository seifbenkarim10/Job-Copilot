import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { RagService } from './rag.service';
import { RagController } from './rag.controller';
import { JobsFetcher } from './jobs.fetcher';

@Module({
  imports: [HttpModule],
  controllers: [RagController],
  providers: [RagService, JobsFetcher],
  exports: [RagService],
})
export class RagModule {}
