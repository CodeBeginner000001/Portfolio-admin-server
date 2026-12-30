import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

// Skips the global JwtAuthGuard. Use @Public(false) to protect one route.
export const Public = (isPublic = true) => SetMetadata(IS_PUBLIC_KEY, isPublic);
