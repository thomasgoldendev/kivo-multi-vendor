import { Controller, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ChatService } from './chat.service';
import { ChatMessageDto } from './dto/chat-message.dto';
import { Roles } from 'src/auth/roles.decorator';

@ApiTags('Chat')
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Send a message to the AI assistant' })
  sendMessage(@Body() dto: ChatMessageDto) {
    return this.chatService.sendMessage(dto.message, dto.sessionId);
  }
}
