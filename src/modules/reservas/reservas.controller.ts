import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse, ApiBearerAuth, ApiBody, ApiConflictResponse, ApiCreatedResponse, ApiForbiddenResponse,
  ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiServiceUnavailableResponse,
  ApiTags, ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { RecepcionGuard } from '../../auth/roles/recepcion.guard';
import { ActualizarReservaDto } from './dto/actualizar-reserva.dto';
import { CrearReservaDto } from './dto/crear-reserva.dto';
import { ReservasService } from './reservas.service';

@ApiTags('Reservas')
@UseGuards(JwtAuthGuard, RecepcionGuard)
@ApiBearerAuth('keycloak')
@ApiUnauthorizedResponse({ description: 'Token de Keycloak ausente o inválido.' })
@ApiForbiddenResponse({ description: 'Se requiere el rol recepcionista o personal-restaurantes.' })
@Controller('reservas')
export class ReservasController {
  constructor(private readonly reservas: ReservasService) {}

  @Get()
  @ApiOperation({ summary: 'Listar reservas' })
  @ApiOkResponse({ description: 'Reservas con el ID del cliente y los datos de la mesa.' })
  listar() {
    return this.reservas.listar();
  }

  @Post()
  @ApiOperation({ summary: 'Registrar una reserva' })
  @ApiCreatedResponse({
    description: 'Reserva registrada con código de confirmación.',
    schema: {
      type: 'object',
      example: {
        id_reserva: 3,
        id_cliente: 1,
        id_mesa: 2,
        id_restaurante: 1,
        fecha_hora_inicio: '2027-01-16T00:00:00.000Z',
        fecha_hora_fin: '2027-01-16T01:30:00.000Z',
        cantidad_personas: 2,
        fecha_creacion: '2027-01-15T15:00:00.000Z',
        estado: 'confirmada',
        codigo_confirmacion: 'RES-000003',
        resumen: 'Reserva confirmada para 2 persona(s) en la mesa 2.',
        _links: {
          reservas: { href: '/api/reservas', method: 'GET' },
          gestionar: { href: '/api/reservas/3', method: 'PATCH', auth: true },
        },
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Datos inválidos, intervalo incorrecto o capacidad insuficiente.' })
  @ApiNotFoundResponse({ description: 'Cliente o mesa inexistente.' })
  @ApiConflictResponse({
    description: 'Bloqueo temporal, mesa o restaurante inactivo, o cruce con una reserva confirmada.',
    content: {
      'application/json': {
        examples: {
          bloqueo: {
            summary: 'Bloqueo temporal en Redis',
            value: { statusCode: 409, message: 'Hay una solicitud reciente para esta mesa. Reintente en unos segundos', path: '/api/reservas' },
          },
          cruce: {
            summary: 'Cruce detectado por SQL Server',
            value: { statusCode: 409, message: 'La mesa ya tiene una reserva confirmada que cruza el horario solicitado.', path: '/api/reservas' },
          },
        },
      },
    },
  })
  @ApiServiceUnavailableResponse({ description: 'Redis no está disponible para registrar la reserva.' })
  crear(@Body() dto: CrearReservaDto) {
    return this.reservas.crear(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Reprogramar o cancelar una reserva' })
  @ApiBody({
    type: ActualizarReservaDto,
    examples: {
      reprogramar: { value: { fecha_hora_inicio: '2027-01-15T20:00:00-05:00', fecha_hora_fin: '2027-01-15T21:30:00-05:00' } },
      cancelar: { value: { estado: 'CANCELADA' } },
    },
  })
  @ApiOkResponse({ description: 'Reserva reprogramada o cancelada.' })
  @ApiBadRequestResponse({ description: 'Cambios inválidos, intervalo incorrecto o capacidad insuficiente.' })
  @ApiNotFoundResponse({ description: 'Reserva no encontrada.' })
  @ApiConflictResponse({ description: 'Cruce de horario, reserva cancelada, mesa o restaurante inactivo.' })
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarReservaDto) {
    return this.reservas.actualizar(id, dto);
  }
}
