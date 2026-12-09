import { ApiProperty } from '@nestjs/swagger';
import {
  StoreBrand,
  StoreType,
  StoreUnitType,
} from '@compliance/shared';

export class StoreResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() name: string;
  @ApiProperty({ nullable: true }) groupName: string | null;
  @ApiProperty({ nullable: true }) owners: string | null;
  @ApiProperty() code: string;
  @ApiProperty({ nullable: true }) document: string | null;
  @ApiProperty({ enum: StoreUnitType, nullable: true }) unitType: StoreUnitType | null;
  @ApiProperty({ enum: StoreBrand, isArray: true }) brands: StoreBrand[];
  @ApiProperty({ nullable: true }) address: string | null;
  @ApiProperty({ nullable: true }) addressNumber: string | null;
  @ApiProperty({ nullable: true }) neighborhood: string | null;
  @ApiProperty({ nullable: true }) region: string | null;
  @ApiProperty({ nullable: true }) city: string | null;
  @ApiProperty({ nullable: true }) state: string | null;
  @ApiProperty({ enum: StoreType, nullable: true }) type: StoreType | null;
  @ApiProperty({ nullable: true }) zipCode: string | null;
  @ApiProperty({ nullable: true }) managerName: string | null;
  @ApiProperty({ nullable: true }) contactPhone: string | null;
  @ApiProperty({ nullable: true }) email: string | null;
  @ApiProperty() active: boolean;
  @ApiProperty() createdAt: Date;
  @ApiProperty() updatedAt: Date;
}
