import { Controller, Post, Body } from '@nestjs/common';
import { ContactUsService } from './contact-us.service';
import { ContactUsBody } from './common/contact-us.dto';

@Controller('api/v1/contact-us')
export class ContactUsController {
  constructor(private readonly contactUsService: ContactUsService) {}
  @Post()
  async contactUs(@Body() body: ContactUsBody) {
    return await this.contactUsService.contactUs(body);
  }
}
