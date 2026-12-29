import { Controller, Get } from '@nestjs/common';
import type { AuthUser } from '../auth/common/auth-user';
import { CurrentUser } from '../../decorators/current-user.decorator';
import { AnalyticsService } from './analytics.service';

@Controller('api/v1/analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}
  @Get('/profile-data')
  async profileDataCount(@CurrentUser() user: AuthUser) {
    return await this.analyticsService.profileDataCount(user.userId);
  }
  @Get('/insights')
  async insights(@CurrentUser() user: AuthUser) {
    return await this.analyticsService.insights(user.userId);
  }
  @Get('/recent-data')
  async recentData(@CurrentUser() user: AuthUser) {
    return await this.analyticsService.recentData(user.userId);
  }
}
