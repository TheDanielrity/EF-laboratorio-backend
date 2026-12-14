import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsBoolean, ValidateIf } from 'class-validator';
import { CrearMesaDto } from './crear-mesa.dto';

export class ActualizarMesaDto extends PartialType(CrearMesaDto, { skipNullProperties: false }) {
  @ApiPropertyOptional({ example: false })
  @ValidateIf((_objeto, valor) => valor !== undefined)
  @IsBoolean()
  activo?: boolean;
}
