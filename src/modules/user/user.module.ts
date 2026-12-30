import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UserController } from './user.controller';
import { UserService } from './user.service';
import { GithubCache, GithubCacheSchema } from '../../schema/github.schema';
import { Skill, SkillSchema } from '../../schema/skill.schema';
import { User, UserSchema } from '../../schema/user.schema';
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Skill.name, schema: SkillSchema },
      { name: GithubCache.name, schema: GithubCacheSchema },
    ]),
  ],
  controllers: [UserController],
  providers: [UserService],
  exports: [UserService],
})
export class UserModule { }
