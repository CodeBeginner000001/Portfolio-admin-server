import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import type { AuthUser } from '../auth/common/auth-user';
import { CurrentUser } from '../../decorators/current-user.decorator';
import { AchievementService } from './achievement.service';
import {
  AchievementDto,
  AchievementScopedIdParamDto,
  SearchAchievementQueryDto,
  UpdateAchievementDto,
} from './common/achievement.dto';

@Controller('api/v1/achievement')
export class AchievementController {
  constructor(private readonly achievementService: AchievementService) {}

  @Post()
  async create(@CurrentUser() user: AuthUser, @Body() body: AchievementDto) {
    return await this.achievementService.createAchievement(user.userId, body);
  }

  @Get()
  async findAll(@CurrentUser() user: AuthUser) {
    return await this.achievementService.getAllAchievements(user.userId);
  }

  @Get('search')
  async search(
    @CurrentUser() user: AuthUser,
    @Query() query: SearchAchievementQueryDto,
  ) {
    return await this.achievementService.searchAchievements(user.userId, query);
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: AuthUser,
    @Param() params: AchievementScopedIdParamDto,
  ) {
    return await this.achievementService.getAchievementById(
      params.id,
      user.userId,
    );
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthUser,
    @Param() params: AchievementScopedIdParamDto,
    @Body() body: UpdateAchievementDto,
  ) {
    return await this.achievementService.updateAchievement(
      params.id,
      user.userId,
      body,
    );
  }

  @Delete(':id')
  async remove(
    @CurrentUser() user: AuthUser,
    @Param() params: AchievementScopedIdParamDto,
  ) {
    return await this.achievementService.deleteAchievement(
      params.id,
      user.userId,
    );
  }
}
