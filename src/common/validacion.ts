import { BadRequestException } from '@nestjs/common';

export function validarId(id: number) {
  if (!Number.isInteger(id) || id < 1 || id > 2_147_483_647) {
    throw new BadRequestException('Identificador fuera de rango');
  }
}

export function validarCambios(dto: object) {
  if (!Object.values(dto).some((valor) => valor !== undefined)) {
    throw new BadRequestException('Indique al menos un campo para actualizar');
  }
}
