import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Ollama } from '@langchain/ollama';
import { HumanMessage, SystemMessage } from '@langchain/core/messages';

@Injectable()
export class ChatService implements OnModuleInit {
  private readonly logger = new Logger(ChatService.name);
  private llm: Ollama;

  constructor(private config: ConfigService) {}

  onModuleInit() {
    this.llm = new Ollama({
      baseUrl: this.config.get<string>('ollama.baseUrl'),
      model: this.config.get<string>('ollama.model'),
      temperature: 0.7,
    });
    this.logger.log(`LLM initialized: ${this.config.get('ollama.model')}`);
  }

  async chat(message: string): Promise<{ reply: string; model: string }> {
    this.logger.log(`User: ${message}`);

    const messages = [
      new SystemMessage(
        `You are a helpful job search assistant. 
         You help users find jobs, analyze job descriptions, 
         and give career advice. Be concise and practical.`,
      ),
      new HumanMessage(message),
    ];

    const response = await this.llm.invoke(messages);
    const reply = String(response);

    this.logger.log(`Assistant: ${reply.substring(0, 100)}...`);

    return {
      reply,
      model: this.config.get<string>('ollama.model') ?? 'llama3.2',
    };
  }

  // This method will expose the context window limitation
  async chatWithContext(
    message: string,
    context: string,
  ): Promise<{ reply: string }> {
    const messages = [
      new SystemMessage(
        `You are a job search assistant. Use the following job data to answer:
         
         ${context}
         
         Answer based only on the provided data. If the answer isn't in the data, say so.`,
      ),
      new HumanMessage(message),
    ];

    const response = await this.llm.invoke(messages);
    return {
      reply: String(response),
    };
  }
}
