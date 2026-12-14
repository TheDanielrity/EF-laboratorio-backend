import { ApiPropertyOptional, PartialType, PickType } from '@nestjs/swagger';
import { Equals, ValidateIf } from 'class-validator';
import { CrearReservaDto } from './crear-reserva.dto';

export class ActualizarReservaDto extends PartialType(
  PickType(CrearReservaDto, ['fecha_hora_inicio', 'fecha_hora_fin', 'cantidad_personas'] as const),
  { skipNullProperties: false },
) {
  @ApiPropertyOptional({ enum: ['CANCELADA'], example: 'CANCELADA' })
  @ValidateIf((_objeto, valor) => valor !== undefined)
  @Equals('CANCELADA')
  estado?: 'CANCELADA';
}
