import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional } from 'class-validator';
import { type Role, ROLES, type UserDocument } from './user.schema.js';

/** What the website may see about a user. The password hash is never part of it. */
export class UserDto {
  id: string;
  name: string;
  email: string;
  @ApiProperty({ enum: ROLES })
  role: Role;
  active: boolean;
  favoriteColors: string[];
  favoritePatterns: string[];
  createdAt: Date;
  lastLoginAt?: Date;

  static from(user: UserDocument): UserDto {
    return {
      id: user.id as string,
      name: user.name,
      email: user.email,
      role: user.role,
      active: user.active,
      favoriteColors: user.favoriteColors.map(String),
      favoritePatterns: user.favoritePatterns.map(String),
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt,
    };
  }
}

export class AdminUserDto extends UserDto {
  photoCount: number;
  projectCount: number;
  activeSeconds: number;
}

export class UpdateUserDto {
  @ApiPropertyOptional({ enum: ROLES })
  @IsOptional()
  @IsIn(ROLES)
  role?: Role;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
