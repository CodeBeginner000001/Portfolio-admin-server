import { Body, Controller, Post } from '@nestjs/common';
import { CurrentUser } from '../../decorators/current-user.decorator';
import type { AuthUser } from '../../modules/auth/common/auth-user';
import { CloudinaryService } from './cloudinary.service';
import { GenerateSignedUploadDto } from './common/cloudinary.dto';

@Controller('api/v1/cloudinary')
export class CloudinaryController {
  constructor(private readonly cloudinaryService: CloudinaryService) {}

  @Post('signed-uploads')
  generateSignedUploads(
    @CurrentUser() user: AuthUser,
    @Body() body: GenerateSignedUploadDto,
  ) {
    // Skills are shared across users; everything else is per user.
    const folder =
      body.folder === 'skills'
        ? 'portfolio/skills'
        : `portfolio/${user.userId}/${body.folder}`;

    return this.cloudinaryService.generateSignedUploadUrls(
      folder,
      body.count,
      body.resourceType as 'image' | 'raw' | 'video' | 'auto' | undefined,
    );
  }
}
