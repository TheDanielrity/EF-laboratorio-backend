import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse, ApiBearerAuth, ApiConflictResponse, ApiCreatedResponse, ApiForbiddenResponse,
  ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiParam, ApiTags, ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PersonalRestaurantesGuard, ROL_PERSONAL_RESTAURANTES } from '../../auth/roles/personal-restaurantes.guard';
import { ActualizarMesaDto } from './dto/actualizar-mesa.dto';
import { CrearMesaDto } from './dto/crear-mesa.dto';
import { MesasService } from './mesas.service';

@ApiTags('Mesas')
@Controller('restaurantes/:id/mesas')
export class MesasController {
  constructor(private readonly mesas: MesasService) {}

  @Get()
  @ApiOperation({ summary: 'Listar mesas de un restaurante' })
  @ApiParam({ name: 'id', type: 'integer', example: 1, description: 'ID del restaurante' })
  @ApiOkResponse({ description: 'Mesas del restaurante y enlace para registrar una reserva.' })
  @ApiBadRequestResponse({ description: 'Identificador inválido.' })
  @ApiNotFoundResponse({ description: 'Restaurante activo no encontrado.' })
  listarMesas(@Param('id', ParseIntPipe) id: number) {
    return this.mesas.listar(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, PersonalRestaurantesGuard)
  @ApiOperation({ summary: 'Registrar una mesa', description: `Requiere el rol ${ROL_PERSONAL_RESTAURANTES}.` })
  @ApiParam({ name: 'id', type: 'integer', example: 1, description: 'ID del restaurante' })
  @ApiBearerAuth('keycloak')
  @ApiCreatedResponse({ description: 'Mesa registrada con su identificador y enlace de reserva.' })
  @ApiBadRequestResponse({ description: 'Identificador o datos de la mesa inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token de Keycloak ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'El usuario no tiene el rol de personal de restaurantes.' })
  @ApiNotFoundResponse({ description: 'Restaurante activo no encontrado.' })
  @ApiConflictResponse({ description: 'El número de mesa ya existe en ese restaurante.' })
  crearMesa(@Param('id', ParseIntPipe) id: number, @Body() dto: CrearMesaDto) {
    return this.mesas.crear(id, dto);
  }

  @Patch(':idMesa')
  @UseGuards(JwtAuthGuard, PersonalRestaurantesGuard)
  @ApiOperation({ summary: 'Editar o desactivar una mesa', description: `Requiere el rol ${ROL_PERSONAL_RESTAURANTES}.` })
  @ApiParam({ name: 'id', type: 'integer', example: 1, description: 'ID del restaurante' })
  @ApiParam({ name: 'idMesa', type: 'integer', example: 2 })
  @ApiBearerAuth('keycloak')
  @ApiOkResponse({ description: 'Mesa actualizada.' })
  @ApiBadRequestResponse({ description: 'Datos de actualización inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token de Keycloak ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'El usuario no tiene el rol requerido.' })
  @ApiNotFoundResponse({ description: 'Mesa no encontrada en el restaurante.' })
  @ApiConflictResponse({ description: 'El número de mesa ya existe en ese restaurante.' })
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Param('idMesa', ParseIntPipe) idMesa: number,
    @Body() dto: ActualizarMesaDto,
  ) {
    return this.mesas.actualizar(id, idMesa, dto);
  }
}
