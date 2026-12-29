import * as bcrypt from 'bcrypt';
import { createHash } from 'node:crypto';

const SALT_ROUNDS = 10;

export const normalizeEmail = (email: string): string =>
  email.trim().toLowerCase();

export const hashPassword = (password: string): Promise<string> =>
  bcrypt.hash(password, SALT_ROUNDS);

export const verifyPassword = (
  password: string,
  hashedPassword: string,
): Promise<boolean> => bcrypt.compare(password, hashedPassword);

export const hashOtp = (otp: string): Promise<string> =>
  bcrypt.hash(otp, SALT_ROUNDS);

export const verifyOtp = (otp: string, hashedOtp: string): Promise<boolean> =>
  bcrypt.compare(otp, hashedOtp);

export const hashToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');
