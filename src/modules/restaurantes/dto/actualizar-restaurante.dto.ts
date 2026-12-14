import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsBoolean, ValidateIf } from 'class-validator';
import { CrearRestauranteDto } from './crear-restaurante.dto';

export class ActualizarRestauranteDto extends PartialType(CrearRestauranteDto, { skipNullProperties: false }) {
  @ApiPropertyOptional({ example: false })
  @ValidateIf((_objeto, valor) => valor !== undefined)
  @IsBoolean()
  activo?: boolean;
}
