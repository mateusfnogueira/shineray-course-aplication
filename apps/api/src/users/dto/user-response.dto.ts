import { ApiProperty } from '@nestjs/swagger';
import { StoreType, UserRole, UserStatus } from '@compliance/shared';

export class UserResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() name: string;
  @ApiProperty() email: string;
  @ApiProperty({ nullable: true }) cpf: string | null;
  @ApiProperty({ enum: UserRole }) role: UserRole;
  @ApiProperty({ enum: UserStatus }) status: UserStatus;
  @ApiProperty({ nullable: true }) storeId: string | null;
  @ApiProperty({ nullable: true }) storeName: string | null;
  @ApiProperty({ nullable: true }) storeCity: string | null;
  @ApiProperty({ nullable: true }) storeState: string | null;
  @ApiProperty({ enum: StoreType, nullable: true }) storeType: StoreType | null;
  @ApiProperty({ nullable: true }) phone: string | null;
  @ApiProperty({ nullable: true }) position: string | null;
  @ApiProperty({ nullable: true }) admissionDate: Date | null;
  @ApiProperty({ nullable: true }) firstAccessCompletedAt: Date | null;
  @ApiProperty({ nullable: true }) lastLoginAt: Date | null;
  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;
}
