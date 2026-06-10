import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Ollama } from '@langchain/ollama';
import { OllamaEmbeddings } from '@langchain/ollama';
import { QdrantVectorStore } from '@langchain/qdrant';
import { Document } from '@langchain/core/documents';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';
import { JobsFetcher } from './jobs.fetcher';

@Injectable()
export class RagService implements OnModuleInit {
  private readonly logger = new Logger(RagService.name);
  private llm: Ollama;
  private embeddings: OllamaEmbeddings;
  private vectorDB: QdrantVectorStore;
  private isIndexed = false;
  private model: string;

  constructor(
    private config: ConfigService,
    private jobsFetcher: JobsFetcher,
  ) {}

  async onModuleInit() {
    this.llm = new Ollama({
      baseUrl: this.config.get<string>('ollama.baseUrl'),
      model: 'llama3.2',
      temperature: 0.3,
    });

    // nomic-embed-text is the best local embedding model
    this.embeddings = new OllamaEmbeddings({
      baseUrl: 'http://localhost:11434',
      model: 'nomic-embed-text',
    });

    // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment,@typescript-eslint/no-unsafe-call,@typescript-eslint/no-unsafe-member-access
    this.vectorDB = await QdrantVectorStore.fromExistingCollection(
      this.embeddings,
      {
        url: 'http://localhost:6335',
        collectionName: 'jobs',
      },
    );

    this.logger.log('RAG service initialized');
  }

  // INDEXING — embed all jobs into vector store
  async indexJobs(): Promise<{ indexed: number }> {
    this.logger.log('Starting job indexing...');
    const jobs = await this.jobsFetcher.fetchJobs(200);

    if (!jobs.length) {
      this.logger.warn('No jobs to index');
      return { indexed: 0 };
    }

    const documents: Document[] = jobs.map((job) => ({
      pageContent: this.jobsFetcher.jobToText(job),
      metadata: {
        jobId: job._id,
        title: job.title,
        company: job.company?.name ?? '',
        isRemote: job.isRemote,
        type: job.type,
        experienceLevel: job.experienceLevel ?? '',
        salaryMin: job.salaryMin ?? 0,
        salaryMax: job.salaryMax ?? 0,
        applyUrl: job.applyUrl ?? '',
      },
    }));

    // add in batches to avoid overwhelming Ollama
    const batchSize = 5;
    for (let i = 0; i < documents.length; i += batchSize) {
      const batch = documents.slice(i, i + batchSize);
      await this.vectorDB.addDocuments(batch);
      this.logger.log(
        `Indexed batch ${i / batchSize + 1}/${Math.ceil(documents.length / batchSize)}`,
      );
    }

    this.isIndexed = true;
    this.logger.log(`Indexed ${documents.length} jobs successfully`);
    return { indexed: documents.length };
  }

  // RETRIEVAL + GENERATION
  async query(
    question: string,
    k = 5,
  ): Promise<{
    answer: string;
    sources: { title: string; company: string; applyUrl: string }[];
  }> {
    if (!this.isIndexed) {
      return {
        answer: 'Job index not built yet. Call POST /rag/index first.',
        sources: [],
      };
    }

    this.logger.log(`Query: ${question}`);

    // step 1: retrieve relevant jobs
    const results = await this.vectorDB.similaritySearch(question, k);
    this.logger.log(`Retrieved ${results.length} relevant jobs`);

    if (!results.length) {
      return { answer: 'No relevant jobs found for your query.', sources: [] };
    }

    // step 2: build context from retrieved jobs
    const context = results
      .map((doc, i) => `[Job ${i + 1}]\n${doc.pageContent}`)
      .join('\n\n---\n\n');

    // step 3: pass context + question to LLM
    const messages = [
      new SystemMessage(
        `You are a job search assistant with access to real job listings.
         Use ONLY the following job data to answer the user's question.
         Be specific — mention company names, salaries, and skills when available.
         If the data doesn't contain the answer, say so clearly.
         
         JOB DATA:
         ${context}`,
      ),
      new HumanMessage(question),
    ];

    /* eslint-disable @typescript-eslint/no-unsafe-assignment */
    /* eslint-disable @typescript-eslint/no-unsafe-member-access */
    const response = (await this.llm.invoke(messages)) as any;
    const answer = (
      typeof response === 'string' ? response : (response?.content ?? '')
    ) as string;

    // step 4: return answer + source jobs
    const sources = results.map((doc) => ({
      title: doc.metadata['title'] as string,
      company: doc.metadata['company'] as string,
      applyUrl: doc.metadata['applyUrl'] as string,
    }));

    return { answer, sources };
  }

  getIndexStatus() {
    return { isIndexed: this.isIndexed };
  }
}
