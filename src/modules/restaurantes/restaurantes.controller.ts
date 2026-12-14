import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse, ApiBearerAuth, ApiCreatedResponse, ApiForbiddenResponse,
  ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiParam, ApiTags, ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PersonalRestaurantesGuard, ROL_PERSONAL_RESTAURANTES } from '../../auth/roles/personal-restaurantes.guard';
import { ActualizarRestauranteDto } from './dto/actualizar-restaurante.dto';
import { CrearRestauranteDto } from './dto/crear-restaurante.dto';
import { RestaurantesService } from './restaurantes.service';

@ApiTags('Restaurantes')
@Controller('restaurantes')
export class RestaurantesController {
  constructor(private readonly restaurantes: RestaurantesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar restaurantes activos' })
  @ApiOkResponse({ description: 'Catálogo con un enlace a las mesas de cada restaurante.' })
  listar() {
    return this.restaurantes.listar();
  }

  @Post()
  @UseGuards(JwtAuthGuard, PersonalRestaurantesGuard)
  @ApiOperation({ summary: 'Registrar un restaurante', description: `Requiere el rol ${ROL_PERSONAL_RESTAURANTES}.` })
  @ApiBearerAuth('keycloak')
  @ApiCreatedResponse({ description: 'Restaurante activo registrado con su identificador y enlaces.' })
  @ApiBadRequestResponse({ description: 'Datos del restaurante inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token de Keycloak ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'El usuario no tiene el rol de personal de restaurantes.' })
  crear(@Body() dto: CrearRestauranteDto) {
    return this.restaurantes.crear(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, PersonalRestaurantesGuard)
  @ApiOperation({ summary: 'Editar o desactivar un restaurante', description: `Requiere el rol ${ROL_PERSONAL_RESTAURANTES}.` })
  @ApiParam({ name: 'id', type: 'integer', example: 1 })
  @ApiBearerAuth('keycloak')
  @ApiOkResponse({ description: 'Restaurante actualizado.' })
  @ApiBadRequestResponse({ description: 'Datos de actualización inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token de Keycloak ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'El usuario no tiene el rol requerido.' })
  @ApiNotFoundResponse({ description: 'Restaurante no encontrado.' })
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarRestauranteDto) {
    return this.restaurantes.actualizar(id, dto);
  }
}
