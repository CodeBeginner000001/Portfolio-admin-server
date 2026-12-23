import { Body, Controller, Post } from '@nestjs/common';
import { CloudinaryService } from './cloudinary.service';
import { GenerateSignedUploadDto } from './common/cloudinary.dto';

@Controller('api/v1/cloudinary')
export class CloudinaryController {
  constructor(private readonly cloudinaryService: CloudinaryService) {}

  @Post('signed-uploads')
  generateSignedUploads(@Body() body: GenerateSignedUploadDto) {
    return this.cloudinaryService.generateSignedUploadUrls(
      body.folder,
      body.count,
      body.resourceType as 'image' | 'raw' | 'video' | 'auto' | undefined,
    );
  }
}
