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
import { BlogService } from './blog.service';
import {
  BlogDto,
  BlogScopedIdParamDto,
  SearchBlogQueryDto,
  UpdateBlogDto,
} from './common/blog.dto';

@Controller('api/v1/blog')
export class BlogController {
  constructor(private readonly blogService: BlogService) {}

  @Post()
  async create(@CurrentUser() user: AuthUser, @Body() body: BlogDto) {
    return await this.blogService.createBlog(user.userId, body);
  }

  @Get()
  async findAll(@CurrentUser() user: AuthUser) {
    return await this.blogService.getAllBlogs(user.userId);
  }

  @Get('search')
  async search(
    @CurrentUser() user: AuthUser,
    @Query() query: SearchBlogQueryDto,
  ) {
    return await this.blogService.searchBlogs(user.userId, query);
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: AuthUser,
    @Param() params: BlogScopedIdParamDto,
  ) {
    return await this.blogService.getBlogById(params.id, user.userId);
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: AuthUser,
    @Param() params: BlogScopedIdParamDto,
    @Body() body: UpdateBlogDto,
  ) {
    return await this.blogService.updateBlog(params.id, user.userId, body);
  }

  @Delete(':id')
  async remove(
    @CurrentUser() user: AuthUser,
    @Param() params: BlogScopedIdParamDto,
  ) {
    return await this.blogService.deleteBlog(params.id, user.userId);
  }
}
