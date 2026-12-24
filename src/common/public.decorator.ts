import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = 'isPublic';

/** Marks a route that works without logging in. Every other route needs a token. */
export const Public = () => SetMetadata(IS_PUBLIC, true);
