import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import { Roles } from 'src/auth/roles.decorator';
import { CurrentUser } from 'src/auth/current-user.decorator';

@ApiTags('Analytics')
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get()
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Get full analytics summary (admin only)' })
  getSummary() {
    return this.analyticsService.getSummary();
  }

  @Get('store')
  @Roles('SELLER')
  @ApiOperation({ summary: "Get analytics for the current seller's stores" })
  getStoreSummary(@CurrentUser() user: { id: string; role: string }) {
    return this.analyticsService.getStoreSummary(user.id);
  }
}
