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
import { TestimonialService } from './testimonial.service';
import {
  SearchTestimonialQueryDto,
  TestimonialDto,
  TestimonialScopedIdParamDto,
  UpdateTestimonialDto,
} from './common/testimonial.dto';

@Controller('api/v1/testimonial')
export class TestimonialController {
  constructor(private readonly testimonialService: TestimonialService) {}

  @Post()
  async createTestimonial(
    @CurrentUser() user: AuthUser,
    @Body() body: TestimonialDto,
  ) {
    return await this.testimonialService.addTestimonial(user.userId, body);
  }

  @Get()
  async getAllTestimonials(@CurrentUser() user: AuthUser) {
    return await this.testimonialService.getAllTestimonials(user.userId);
  }

  @Get('search')
  async searchTestimonials(
    @CurrentUser() user: AuthUser,
    @Query() query: SearchTestimonialQueryDto,
  ) {
    return await this.testimonialService.searchTestimonials(user.userId, query);
  }

  @Get(':id')
  async getTestimonialById(
    @CurrentUser() user: AuthUser,
    @Param() params: TestimonialScopedIdParamDto,
  ) {
    return await this.testimonialService.getTestimonialById(
      params.id,
      user.userId,
    );
  }

  @Patch(':id')
  async updateTestimonial(
    @CurrentUser() user: AuthUser,
    @Param() params: TestimonialScopedIdParamDto,
    @Body() body: UpdateTestimonialDto,
  ) {
    return await this.testimonialService.updateTestimonial(
      params.id,
      user.userId,
      body,
    );
  }

  @Delete(':id')
  async deleteTestimonial(
    @CurrentUser() user: AuthUser,
    @Param() params: TestimonialScopedIdParamDto,
  ) {
    return await this.testimonialService.deleteTestimonial(
      params.id,
      user.userId,
    );
  }
}
