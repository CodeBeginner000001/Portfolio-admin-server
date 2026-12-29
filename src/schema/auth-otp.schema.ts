import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type OtpPurpose = 'login' | 'reset';

@Schema({ collection: 'auth-otps', timestamps: true, versionKey: false })
export class AuthOtp {
  @Prop({ type: String, required: true })
  email!: string;

  @Prop({ type: String, enum: ['login', 'reset'], required: true })
  purpose!: OtpPurpose;

  @Prop({ type: String })
  otpHash?: string;

  @Prop({ type: Date })
  otpExpiresAt?: Date;

  @Prop({ type: Number, default: 0 })
  failedAttempts!: number;

  @Prop({ type: Date })
  lastSentAt?: Date;

  @Prop({ type: String })
  resetTokenHash?: string;

  @Prop({ type: Date })
  resetTokenExpiresAt?: Date;
}

export type AuthOtpDocument = HydratedDocument<AuthOtp>;
export const AuthOtpSchema = SchemaFactory.createForClass(AuthOtp);

AuthOtpSchema.index({ email: 1, purpose: 1 }, { unique: true });
AuthOtpSchema.index({ resetTokenHash: 1 }, { sparse: true });
AuthOtpSchema.index({ lastSentAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 });
