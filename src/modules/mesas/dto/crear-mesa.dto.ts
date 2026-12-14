import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsString, Matches, Max, MaxLength, Min } from 'class-validator';

export class CrearMesaDto {
  @ApiProperty({ type: 'integer', minimum: 1, maximum: 2_147_483_647, example: 1 })
  @IsInt()
  @Min(1)
  @Max(2_147_483_647)
  numero_mesa!: number;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 2_147_483_647, example: 4 })
  @IsInt()
  @Min(1)
  @Max(2_147_483_647)
  capacidad!: number;

  @ApiProperty({ example: 'Terraza', maxLength: 60 })
  @IsString()
  @Matches(/\S/)
  @MaxLength(60)
  ubicacion!: string;
}
