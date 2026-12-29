import { SetMetadata } from '@nestjs/common';

export const IS_GUEST_ONLY_KEY = 'isGuestOnly';

// Marks a route for signed-out users. JwtAuthGuard rejects a valid JWT with 409.
export const GuestOnly = () => SetMetadata(IS_GUEST_ONLY_KEY, true);
