import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';

export class AuthLoginDto {
  @IsNotEmpty({ message: 'email: email is required' })
  @IsEmail({}, { message: 'email: email must be a valid email address' })
  email!: string;

  @IsString({ message: 'password: password must be a string' })
  @IsNotEmpty({ message: 'password: password is required' })
  @MinLength(8, {
    message: 'password: password must be at least 8 characters long',
  })
  password!: string;
}

export class AuthRegisterDto {
  @IsString({ message: 'name: name must be a string' })
  @IsNotEmpty({ message: 'name: name is required' })
  name!: string;

  @IsNotEmpty({ message: 'email: email is required' })
  @IsEmail({}, { message: 'email: email must be a valid email address' })
  email!: string;

  @IsString({ message: 'password: password must be a string' })
  @IsNotEmpty({ message: 'password: password is required' })
  @MinLength(8, {
    message: 'password: password must be at least 8 characters long',
  })
  password!: string;
}

export class SendOtpDto {
  @IsNotEmpty({ message: 'email: email is required' })
  @IsEmail({}, { message: 'email: email must be a valid email address' })
  email!: string;
}

export class VerifyOtpDto extends SendOtpDto {
  @IsString({ message: 'otp: otp must be a string' })
  @Matches(/^\d{6}$/, { message: 'otp: otp must be a 6-digit code' })
  otp!: string;
}

export class ResetPasswordDto {
  @IsString({ message: 'resetToken: resetToken must be a string' })
  @Matches(/^[a-f0-9]{64}$/, {
    message: 'resetToken: resetToken is invalid',
  })
  resetToken!: string;

  @IsString({ message: 'password: password must be a string' })
  @MinLength(8, {
    message: 'password: password must be at least 8 characters long',
  })
  @MaxLength(128, {
    message: 'password: password must be at most 128 characters long',
  })
  password!: string;

  @IsString({ message: 'confirmPassword: confirmPassword must be a string' })
  @MinLength(8, {
    message:
      'confirmPassword: confirmPassword must be at least 8 characters long',
  })
  @MaxLength(128, {
    message:
      'confirmPassword: confirmPassword must be at most 128 characters long',
  })
  confirmPassword!: string;
}
