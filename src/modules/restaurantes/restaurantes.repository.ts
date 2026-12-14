import { Inject, Injectable } from '@nestjs/common';
import sql from 'mssql';
import { MSSQL_CONNECTION } from '../../database/database.tokens';
import type { ActualizarRestauranteDto } from './dto/actualizar-restaurante.dto';
import type { CrearRestauranteDto } from './dto/crear-restaurante.dto';

export interface Restaurante {
  id_restaurante: number;
  nombre: string;
  direccion: string;
  telefono: string;
  aforo_total: number;
  activo: boolean;
}

@Injectable()
export class RestaurantesRepository {
  constructor(@Inject(MSSQL_CONNECTION) private readonly pool: sql.ConnectionPool) {}

  async listar() {
    const pool = await this.pool.connect();
    const resultado = await pool.request().query<Restaurante>(`
      SELECT id_restaurante, nombre, direccion, telefono, aforo_total, activo
      FROM dbo.RESTAURANTE WHERE activo = 1 ORDER BY id_restaurante;
    `);
    return resultado.recordset;
  }

  async crear(dto: CrearRestauranteDto) {
    const pool = await this.pool.connect();
    const resultado = await pool.request()
      .input('nombre', sql.NVarChar(100), dto.nombre)
      .input('direccion', sql.NVarChar(200), dto.direccion)
      .input('telefono', sql.VarChar(20), dto.telefono)
      .input('aforo', sql.Int, dto.aforo_total)
      .query<Restaurante>(`
        INSERT dbo.RESTAURANTE (nombre, direccion, telefono, aforo_total)
        OUTPUT inserted.id_restaurante, inserted.nombre, inserted.direccion,
               inserted.telefono, inserted.aforo_total, inserted.activo
        VALUES (@nombre, @direccion, @telefono, @aforo);
      `);
    return resultado.recordset[0];
  }

  async actualizar(id: number, dto: ActualizarRestauranteDto): Promise<Restaurante | undefined> {
    const pool = await this.pool.connect();
    const resultado = await pool.request()
      .input('id', sql.Int, id)
      .input('nombre', sql.NVarChar(100), dto.nombre)
      .input('direccion', sql.NVarChar(200), dto.direccion)
      .input('telefono', sql.VarChar(20), dto.telefono)
      .input('aforo', sql.Int, dto.aforo_total)
      .input('activo', sql.Bit, dto.activo)
      .query<Restaurante>(`
        UPDATE dbo.RESTAURANTE
        SET nombre = COALESCE(@nombre, nombre), direccion = COALESCE(@direccion, direccion),
            telefono = COALESCE(@telefono, telefono), aforo_total = COALESCE(@aforo, aforo_total),
            activo = COALESCE(@activo, activo)
        OUTPUT inserted.id_restaurante, inserted.nombre, inserted.direccion,
               inserted.telefono, inserted.aforo_total, inserted.activo
        WHERE id_restaurante = @id;
      `);
    return resultado.recordset[0];
  }
}
