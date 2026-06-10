import { Controller, Post, Get, Body } from '@nestjs/common';
import { RagService } from './rag.service';
import { QueryDto } from './dto/query.dto';

@Controller('rag')
export class RagController {
  constructor(private readonly ragService: RagService) {}

  // build the vector index from job-platform data
  @Post('index')
  indexJobs() {
    return this.ragService.indexJobs();
  }

  // query with RAG
  @Post('query')
  query(@Body() dto: QueryDto) {
    return this.ragService.query(dto.question, dto.k);
  }

  @Get('status')
  status() {
    return this.ragService.getIndexStatus();
  }
}
