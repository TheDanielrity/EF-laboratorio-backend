import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsInt, Matches, Max, Min } from 'class-validator';

const fechaConZona = /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;

export class CrearReservaDto {
  @ApiProperty({ type: 'integer', minimum: 1, maximum: 2_147_483_647, example: 1 })
  @IsInt()
  @Min(1)
  @Max(2_147_483_647)
  id_cliente!: number;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 2_147_483_647, example: 2 })
  @IsInt()
  @Min(1)
  @Max(2_147_483_647)
  id_mesa!: number;

  @ApiProperty({ format: 'date-time', example: '2027-01-15T19:00:00-05:00' })
  @IsDateString({ strict: true })
  @Matches(fechaConZona, { message: 'fecha_hora_inicio debe incluir hora y zona horaria' })
  fecha_hora_inicio!: string;

  @ApiProperty({ format: 'date-time', example: '2027-01-15T20:30:00-05:00' })
  @IsDateString({ strict: true })
  @Matches(fechaConZona, { message: 'fecha_hora_fin debe incluir hora y zona horaria' })
  fecha_hora_fin!: string;

  @ApiProperty({ type: 'integer', minimum: 1, maximum: 2_147_483_647, example: 2 })
  @IsInt()
  @Min(1)
  @Max(2_147_483_647)
  cantidad_personas!: number;
}
