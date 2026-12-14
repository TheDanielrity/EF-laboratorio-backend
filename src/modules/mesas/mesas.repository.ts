import { Inject, Injectable } from '@nestjs/common';
import sql from 'mssql';
import { MSSQL_CONNECTION } from '../../database/database.tokens';
import type { ActualizarMesaDto } from './dto/actualizar-mesa.dto';
import type { CrearMesaDto } from './dto/crear-mesa.dto';

export interface Mesa {
  id_mesa: number;
  id_restaurante: number;
  numero_mesa: number;
  capacidad: number;
  ubicacion: string;
  activo: boolean;
}

@Injectable()
export class MesasRepository {
  constructor(@Inject(MSSQL_CONNECTION) private readonly pool: sql.ConnectionPool) {}

  async listar(id: number) {
    const pool = await this.pool.connect();
    const resultado = await pool.request().input('id', sql.Int, id).query<{ existe: number } | Mesa>(`
      SELECT 1 AS existe FROM dbo.RESTAURANTE WHERE id_restaurante = @id AND activo = 1;
      SELECT id_mesa, id_restaurante, numero_mesa, capacidad, ubicacion, activo
      FROM dbo.MESA WHERE id_restaurante = @id AND activo = 1 ORDER BY numero_mesa;
    `);
    return resultado.recordsets[0].length ? resultado.recordsets[1] as Mesa[] : null;
  }

  async crear(id: number, dto: CrearMesaDto): Promise<Mesa | undefined> {
    const pool = await this.pool.connect();
    const resultado = await pool.request()
      .input('id', sql.Int, id)
      .input('numero', sql.Int, dto.numero_mesa)
      .input('capacidad', sql.Int, dto.capacidad)
      .input('ubicacion', sql.NVarChar(60), dto.ubicacion)
      .query<Mesa>(`
        INSERT dbo.MESA (id_restaurante, numero_mesa, capacidad, ubicacion)
        OUTPUT inserted.id_mesa, inserted.id_restaurante, inserted.numero_mesa,
               inserted.capacidad, inserted.ubicacion, inserted.activo
        SELECT id_restaurante, @numero, @capacidad, @ubicacion
        FROM dbo.RESTAURANTE WHERE id_restaurante = @id AND activo = 1;
      `);
    return resultado.recordset[0];
  }

  async actualizar(id: number, idMesa: number, dto: ActualizarMesaDto): Promise<Mesa | undefined> {
    const pool = await this.pool.connect();
    const resultado = await pool.request()
      .input('id', sql.Int, id)
      .input('mesa', sql.Int, idMesa)
      .input('numero', sql.Int, dto.numero_mesa)
      .input('capacidad', sql.Int, dto.capacidad)
      .input('ubicacion', sql.NVarChar(60), dto.ubicacion)
      .input('activo', sql.Bit, dto.activo)
      .query<Mesa>(`
        UPDATE dbo.MESA
        SET numero_mesa = COALESCE(@numero, numero_mesa), capacidad = COALESCE(@capacidad, capacidad),
            ubicacion = COALESCE(@ubicacion, ubicacion), activo = COALESCE(@activo, activo)
        OUTPUT inserted.id_mesa, inserted.id_restaurante, inserted.numero_mesa,
               inserted.capacidad, inserted.ubicacion, inserted.activo
        WHERE id_restaurante = @id AND id_mesa = @mesa;
      `);
    return resultado.recordset[0];
  }
}
