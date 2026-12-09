import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';
import { Transform } from 'class-transformer';
import {
  BrazilianState,
  StoreBrand,
  StoreRegion,
  StoreType,
  StoreUnitType,
} from '@compliance/shared';

export class CreateStoreDto {
  @ApiProperty({ example: 'Loja Centro São Paulo' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

  @ApiProperty({ example: 'Grupo Shineray' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  groupName: string;

  @ApiProperty({ example: 'João da Silva e Maria de Souza' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(500)
  owners: string;

  @ApiPropertyOptional({ example: '12345678000199', description: 'Gerado automaticamente pelo CNPJ quando omitido' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(20)
  @Matches(/^[A-Z0-9_-]+$/)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  code?: string;

  @ApiProperty({ enum: StoreType, description: 'Categoria de veículo comercializada' })
  @IsEnum(StoreType)
  type: StoreType;

  @ApiProperty({ enum: StoreUnitType })
  @IsEnum(StoreUnitType)
  unitType: StoreUnitType;

  @ApiProperty({ example: '12345678000199' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.replace(/\D/g, '') : value,
  )
  @IsString()
  @Matches(/^\d{14}$/, { message: 'CNPJ deve conter 14 dígitos' })
  document: string;

  @ApiProperty({ example: 'Avenida Brasil' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  address: string;

  @ApiProperty({ example: '123A' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  addressNumber: string;

  @ApiProperty({ example: 'Centro' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  neighborhood: string;

  @ApiProperty({ example: 'São Paulo' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  city: string;

  @ApiProperty({ example: 'SP' })
  @IsEnum(BrazilianState)
  state: BrazilianState;

  @ApiProperty({ example: '01001000' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.replace(/\D/g, '') : value,
  )
  @IsString()
  @Matches(/^\d{8}$/, { message: 'CEP deve conter 8 dígitos' })
  zipCode: string;

  @ApiProperty({ enum: StoreRegion })
  @IsEnum(StoreRegion)
  region: StoreRegion;

  @ApiProperty({ example: 'João da Silva' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  managerName: string;

  @ApiProperty({ example: '11999999999' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.replace(/\D/g, '') : value,
  )
  @IsString()
  @Matches(/^\d{10,11}$/, { message: 'Telefone deve conter DDD e 10 ou 11 dígitos' })
  contactPhone: string;

  @ApiProperty({ example: 'gerente@revenda.com.br' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email: string;

  @ApiProperty({ enum: StoreBrand, isArray: true, example: [StoreBrand.SHINERAY] })
  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(StoreBrand, { each: true })
  brands: StoreBrand[];

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  active?: boolean;
}
