import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../../schema/user.schema';
import { hashPassword, normalizeEmail, verifyPassword } from '../../utils/auth';
import { handleError } from '../../utils/error-handler';
import { UserEmailAlreadyExistsException } from '../user/common/user.exceptions';
import { AuthLoginDto, AuthRegisterDto } from './common/auth.dto';
import { InvalidCredentialsException } from './common/auth.exceptions';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name)
    private readonly userCollection: Model<UserDocument>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async register(body: AuthRegisterDto) {
    try {
      const email = normalizeEmail(body.email);
      const existingUser = await this.userCollection.findOne({ email });

      if (existingUser) {
        throw new UserEmailAlreadyExistsException();
      }

      await this.userCollection.create({
        name: body.name,
        email,
        password_hash: await hashPassword(body.password),
      });

      return {
        success: true,
        data: {},
        message: 'User registered successfully.',
      };
    } catch (e: unknown) {
      handleError(e, 'Failed to register user');
    }
  }

  async login(body: AuthLoginDto) {
    try {
      const user = await this.userCollection
        .findOne({ email: normalizeEmail(body.email) })
        .select('+password_hash');

      if (!user?.password_hash) {
        throw new InvalidCredentialsException();
      }

      const isPasswordValid = await verifyPassword(
        body.password,
        user.password_hash,
      );

      if (!isPasswordValid) {
        throw new InvalidCredentialsException();
      }

      return this.authSuccess(String(user._id), user.email ?? body.email);
    } catch (e: unknown) {
      handleError(e, 'Failed to authenticate user');
    }
  }

  async me(userId: string) {
    try {
      const user = await this.userCollection
        .findById(userId)
        .select('name email');

      if (!user) {
        throw new UnauthorizedException({
          message: 'Invalid or expired token.',
          error: 'Unauthorized',
        });
      }

      return {
        success: true,
        data: {
          name: user.name,
          email: user.email,
        },
        message: 'Authenticated user fetched successfully.',
      };
    } catch (e: unknown) {
      handleError(e, 'Failed to fetch authenticated user');
    }
  }

  signAccessToken(userId: string, email: string): string {
    return this.jwtService.sign(
      { sub: userId, email: normalizeEmail(email) },
      {
        secret: this.configService.getOrThrow<string>('jwt.secret'),
        expiresIn: this.configService.getOrThrow<string>(
          'jwt.expiresIn',
        ) as JwtSignOptions['expiresIn'],
      },
    );
  }

  authSuccess(userId: string, email: string) {
    return {
      success: true,
      data: {
        accessToken: this.signAccessToken(userId, email),
      },
      message: 'Authentication successful.',
    };
  }
}
