import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import type { AuthUser } from '../auth/common/auth-user';
import { CurrentUser } from '../../decorators/current-user.decorator';
import { UserService } from './user.service';
import { UpdateUserDto } from './common/user.dto';

@Controller('api/v1/user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('me/download-resume')
  async downloadResume(@CurrentUser() user: AuthUser, @Res() res: Response) {
    const resume = await this.userService.downloadResume(user.userId);

    res.set({
      'Content-Type': resume.contentType,
      'Content-Disposition': `attachment; filename="${resume.fileName}"`,
      'Content-Length': resume.buffer.length.toString(),
    });

    return res.send(resume.buffer);
  }

  @Get('me/contributions')
  getContributions(
    @CurrentUser() user: AuthUser,
    @Query('year') year?: string,
  ) {
    console.log('Received year query parameter:', year);
    const selectedYear = year ? Number(year) : new Date().getFullYear();

    return this.userService.getContributions(user.userId, selectedYear);
  }

  @Get('me')
  async findOne(@CurrentUser() user: AuthUser) {
    return await this.userService.getUserById(user.userId);
  }

  @Patch('me')
  async update(@CurrentUser() user: AuthUser, @Body() body: UpdateUserDto) {
    return await this.userService.updateUser(user.userId, body);
  }

  @Delete('me')
  async remove(@CurrentUser() user: AuthUser) {
    return await this.userService.deleteUser(user.userId);
  }
}
