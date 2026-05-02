import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  Sse,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from 'src/auth/auth.guard';
import { CurrentUser } from 'src/auth/current-user.decorator';
import { NotificationService } from './notification.service';
import { Observable } from 'rxjs';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

class NotificationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number;
}

@ApiTags('notification')
@UseGuards(AuthGuard)
@Controller('notification')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Sse('stream')
  @ApiOperation({ summary: 'SSE stream for real-time notifications' })
  stream(@CurrentUser() user: { id: string }): Observable<MessageEvent> {
    return new Observable((subscriber) => {
      const subject = this.notificationService.getStream(user.id);
      const sub = subject.subscribe(subscriber);

      // Heartbeat every 30s to keep the connection alive through proxies
      const heartbeat = setInterval(() => {
        subscriber.next({ data: '' } as MessageEvent);
      }, 30_000);

      return () => {
        clearInterval(heartbeat);
        sub.unsubscribe();
        this.notificationService.removeStream(user.id);
      };
    });
  }

  @Get()
  @ApiOperation({ summary: 'Get notifications (paginated)' })
  findAll(
    @CurrentUser() user: { id: string },
    @Query() query: NotificationQueryDto,
  ) {
    return this.notificationService.findAll(
      user.id,
      query.page ?? 1,
      query.limit ?? 20,
    );
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get unread notification count' })
  unreadCount(@CurrentUser() user: { id: string }) {
    return this.notificationService.getUnreadCount(user.id);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Mark a notification as read' })
  markRead(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: { id: string },
  ) {
    return this.notificationService.markRead(id, user.id);
  }

  @Patch('read-all')
  @ApiOperation({ summary: 'Mark all notifications as read' })
  markAllRead(@CurrentUser() user: { id: string }) {
    return this.notificationService.markAllRead(user.id);
  }
}
