import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Achievement, AchievementSchema } from '../../schema/achievement.schema';
import { Blog, BlogSchema } from '../../schema/blog.schema';
import { Experience, ExperienceSchema } from '../../schema/experience.schema';
import { Project, ProjectSchema } from '../../schema/project.schema';
import { Skill, SkillSchema } from '../../schema/skill.schema';
import { Testimonial, TestimonialSchema } from '../../schema/testimonial.schema';
import { User, UserSchema } from '../../schema/user.schema';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Achievement.name, schema: AchievementSchema },
      { name: Blog.name, schema: BlogSchema },
      { name: Experience.name, schema: ExperienceSchema },
      { name: Project.name, schema: ProjectSchema },
      { name: Skill.name, schema: SkillSchema },
      { name: Testimonial.name, schema: TestimonialSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [AnalyticsController],
  providers: [AnalyticsService],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
