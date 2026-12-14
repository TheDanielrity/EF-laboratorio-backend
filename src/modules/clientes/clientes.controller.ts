import { Body, Controller, Delete, HttpCode, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse, ApiBearerAuth, ApiConflictResponse,
  ApiCreatedResponse, ApiForbiddenResponse, ApiNoContentResponse, ApiNotFoundResponse,
  ApiOkResponse, ApiOperation, ApiTags, ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { PersonalRestaurantesGuard } from '../../auth/roles/personal-restaurantes.guard';
import { RecepcionGuard } from '../../auth/roles/recepcion.guard';
import { ClientesService } from './clientes.service';
import { ActualizarClienteDto } from './dto/actualizar-cliente.dto';
import { CrearClienteDto } from './dto/crear-cliente.dto';

@ApiTags('Clientes')
@Controller('clientes')
export class ClientesController {
  constructor(private readonly clientes: ClientesService) {}

  @Post()
  @ApiOperation({ summary: 'Registrar un cliente' })
  @ApiBearerAuth('keycloak')
  @ApiCreatedResponse({ description: 'Cliente registrado con su identificador.' })
  @ApiBadRequestResponse({ description: 'Datos del cliente inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token de Keycloak ausente o inválido.' })
  @ApiConflictResponse({ description: 'El correo ya está registrado.' })
  @ApiForbiddenResponse({ description: 'Se requiere el rol recepcionista o personal-restaurantes.' })
  @UseGuards(JwtAuthGuard, RecepcionGuard)
  crear(@Body() dto: CrearClienteDto) {
    return this.clientes.crear(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RecepcionGuard)
  @ApiOperation({ summary: 'Actualizar un cliente' })
  @ApiBearerAuth('keycloak')
  @ApiOkResponse({ description: 'Cliente actualizado.' })
  @ApiBadRequestResponse({ description: 'Datos de actualización inválidos.' })
  @ApiUnauthorizedResponse({ description: 'Token de Keycloak ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'Se requiere el rol recepcionista o personal-restaurantes.' })
  @ApiNotFoundResponse({ description: 'Cliente no encontrado.' })
  @ApiConflictResponse({ description: 'El correo ya está registrado.' })
  actualizar(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarClienteDto) {
    return this.clientes.actualizar(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard, PersonalRestaurantesGuard)
  @ApiOperation({ summary: 'Eliminar un cliente sin reservas' })
  @ApiBearerAuth('keycloak')
  @ApiNoContentResponse({ description: 'Cliente eliminado.' })
  @ApiBadRequestResponse({ description: 'Identificador inválido.' })
  @ApiUnauthorizedResponse({ description: 'Token de Keycloak ausente o inválido.' })
  @ApiForbiddenResponse({ description: 'El usuario no tiene el rol personal-restaurantes.' })
  @ApiNotFoundResponse({ description: 'Cliente no encontrado.' })
  @ApiConflictResponse({ description: 'El cliente tiene reservas.' })
  eliminar(@Param('id', ParseIntPipe) id: number) {
    return this.clientes.eliminar(id);
  }
}
