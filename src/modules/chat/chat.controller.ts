import { Controller, Post, Body, Get } from '@nestjs/common';
import { ChatService } from './chat.service';
import { ChatDto } from './dto/chat.dto';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('health')
  health() {
    return { status: 'ok', model: 'llama3.2' };
  }

  //require auth
  @Post()
  chat(@Body() dto: ChatDto) {
    return this.chatService.chat(dto.message);
  }
}
