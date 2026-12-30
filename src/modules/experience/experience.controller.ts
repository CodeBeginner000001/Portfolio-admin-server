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
import { ExperienceService } from './experience.service';
import {
  ExperienceDto,
  ExperienceScopedIdParamDto,
  SearchExperienceQueryDto,
  UpdateExperienceDto,
} from './common/experience.dto';

@Controller('api/v1/experience')
export class ExperienceController {
  constructor(private readonly experienceService: ExperienceService) {}

  @Post()
  async create(@CurrentUser() user: AuthUser, @Body() body: ExperienceDto) {
    return await this.experienceService.createExperience(user.userId, body);
  }

  @Get()
  async findAll(@CurrentUser() user: AuthUser) {
    return await this.experienceService.getAllExperiences(user.userId);
  }

  @Get('search')
  async search(
    @CurrentUser() user: AuthUser,
    @Query() query: SearchExperienceQueryDto,
  ) {
    return await this.experienceService.searchExperiences(user.userId, query);
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: AuthUser,
    @Param() params: ExperienceScopedIdParamDto,
  ) {
    return await this.experienceService.getExperienceById(
      params.id,
      user.userId,
    );
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthUser,
    @Param() params: ExperienceScopedIdParamDto,
    @Body() body: UpdateExperienceDto,
  ) {
    return await this.experienceService.updateExperience(
      params.id,
      user.userId,
      body,
    );
  }

  @Delete(':id')
  async remove(
    @CurrentUser() user: AuthUser,
    @Param() params: ExperienceScopedIdParamDto,
  ) {
    return await this.experienceService.deleteExperience(
      params.id,
      user.userId,
    );
  }
}
