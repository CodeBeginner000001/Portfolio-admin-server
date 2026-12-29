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
import { ProjectService } from './project.service';
import {
  ProjectDto,
  ProjectScopedIdParamDto,
  SearchProjectQueryDto,
  UpdateProjectDto,
} from './common/project.dto';

@Controller('api/v1/project')
export class ProjectController {
  constructor(private readonly projectService: ProjectService) {}

  @Post()
  async createProject(@CurrentUser() user: AuthUser, @Body() body: ProjectDto) {
    return this.projectService.createProject(user.userId, body);
  }

  @Get()
  async getAllProjects(@CurrentUser() user: AuthUser) {
    return this.projectService.getAllProjects(user.userId);
  }

  @Get('search')
  async searchProjects(
    @CurrentUser() user: AuthUser,
    @Query() query: SearchProjectQueryDto,
  ) {
    return this.projectService.searchProjects(user.userId, query);
  }

  @Get(':id')
  async getProjectById(
    @CurrentUser() user: AuthUser,
    @Param() params: ProjectScopedIdParamDto,
  ) {
    return this.projectService.getProjectById(params.id, user.userId);
  }

  @Patch(':id')
  async updateProject(
    @CurrentUser() user: AuthUser,
    @Param() params: ProjectScopedIdParamDto,
    @Body() body: UpdateProjectDto,
  ) {
    return this.projectService.updateProject(params.id, user.userId, body);
  }

  @Delete(':id')
  async deleteProject(
    @CurrentUser() user: AuthUser,
    @Param() params: ProjectScopedIdParamDto,
  ) {
    return this.projectService.deleteProject(params.id, user.userId);
  }
}
