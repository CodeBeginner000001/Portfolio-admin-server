import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { IS_GUEST_ONLY_KEY } from '../decorators/guest-only.decorator';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { AuthUser, JwtPayload } from '../modules/auth/common/auth-user';
import { AlreadySignedInException } from '../modules/auth/common/auth.exceptions';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly logger = new Logger(JwtAuthGuard.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthUser }>();

    // Checked before @Public() so it also applies inside a public controller.
    if (this.reflector.getAllAndOverride<boolean>(IS_GUEST_ONLY_KEY, targets)) {
      if (this.verifyUser(this.readBearerToken(request))) {
        this.logger.log(
          `Rejected ${request.method} ${request.originalUrl || request.url}; already signed in.`,
        );
        throw new AlreadySignedInException();
      }
      return true;
    }

    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) {
      return true;
    }

    const token = this.readBearerToken(request);

    if (!token) {
      throw new UnauthorizedException({
        message: 'Authentication required.',
        error: 'Unauthorized',
      });
    }

    const user = this.verifyUser(token);

    if (!user) {
      throw new UnauthorizedException({
        message: 'Invalid or expired token.',
        error: 'Unauthorized',
      });
    }

    request.user = user;
    return true;
  }

  private verifyUser(token: string | undefined): AuthUser | undefined {
    if (!token) {
      return undefined;
    }

    try {
      const payload = this.jwtService.verify<JwtPayload>(token, {
        secret: this.configService.getOrThrow<string>('jwt.secret'),
      });

      if (!payload.sub || !payload.email) {
        return undefined;
      }

      return {
        userId: payload.sub,
        email: payload.email,
      };
    } catch {
      return undefined;
    }
  }

  private readBearerToken(request: Request): string | undefined {
    const header = request.headers.authorization;
    if (!header) {
      return undefined;
    }

    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return undefined;
    }

    return token;
  }
}
