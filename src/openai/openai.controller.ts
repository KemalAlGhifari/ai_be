import { Controller, Post, Body } from '@nestjs/common';
import { OpenAIService } from './openai.service';

@Controller('ai')
export class OpenAIController {
  constructor(private readonly openaiService: OpenAIService) {}

  @Post('chat')
  async chat(
    @Body('message') message: string,
    @Body('file') file: string,
    @Body('sessionId') sessionId?: string,
  ) {
    return this.openaiService.chat(message, file, sessionId);
  }
}