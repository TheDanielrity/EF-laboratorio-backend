import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

export class CrearRestauranteDto {
  @ApiProperty({ example: 'Casa del Campo', maxLength: 100 })
  @IsString()
  @Matches(/\S/)
  @MaxLength(100)
  nombre!: string;

  @ApiProperty({ example: 'Av. Primavera 120, Santiago de Surco', maxLength: 200 })
  @IsString()
  @Matches(/\S/)
  @MaxLength(200)
  direccion!: string;

  @ApiProperty({ example: '+5115550110', maxLength: 20 })
  @IsString()
  @Matches(/^\+?\d[\d -]{5,18}\d$/)
  telefono!: string;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 2_147_483_647, example: 40 })
  @IsInt()
  @Min(1)
  @Max(2_147_483_647)
  aforo_total!: number;
}
