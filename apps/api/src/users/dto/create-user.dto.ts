import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsDateString,
  IsEnum,
  Matches,
  MinLength,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { UserPosition, UserRole } from '@compliance/shared';

export class CreateUserDto {
  @ApiProperty({ example: 'João Silva' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: 'joao.silva@loja.com' })
  @IsEmail({}, { message: 'E-mail inválido' })
  @Transform(({ value }: { value: string }) => value.toLowerCase().trim())
  email: string;

  @ApiProperty({ enum: UserRole })
  @IsEnum(UserRole, { message: 'Perfil inválido' })
  role: UserRole;

  @ApiPropertyOptional({ description: 'Obrigatório para STORE_ADMIN e STUDENT' })
  @IsOptional()
  @IsUUID('4', { message: 'storeId inválido' })
  storeId?: string | null;

  @ApiPropertyOptional({ example: '12345678901', description: 'Obrigatório para usuários de loja' })
  @ValidateIf((dto: CreateUserDto) => dto.role !== UserRole.MASTER_ADMIN)
  @IsString()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.replace(/\D/g, '') : value,
  )
  @Matches(/^\d{11}$/, { message: 'CPF deve conter 11 dígitos' })
  cpf?: string;

  @ApiPropertyOptional({ description: 'Obrigatório para usuários de loja' })
  @ValidateIf((dto: CreateUserDto) => dto.role !== UserRole.MASTER_ADMIN)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(8)
  @MaxLength(20)
  phone?: string;

  @ApiPropertyOptional({ enum: UserPosition, description: 'Obrigatória para usuários de loja' })
  @ValidateIf((dto: CreateUserDto) => dto.role !== UserRole.MASTER_ADMIN)
  @IsEnum(UserPosition, { message: 'Função inválida' })
  position?: UserPosition;

  @ApiPropertyOptional({ example: '2026-01-15', description: 'Obrigatória para usuários de loja' })
  @ValidateIf((dto: CreateUserDto) => dto.role !== UserRole.MASTER_ADMIN)
  @IsDateString({ strict: true }, { message: 'Data de admissão inválida' })
  admissionDate?: string;
}
