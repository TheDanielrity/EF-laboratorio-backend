import { Inject, Injectable } from '@nestjs/common';
import sql from 'mssql';
import { MSSQL_CONNECTION } from '../../database/database.tokens';
import type { ActualizarClienteDto } from './dto/actualizar-cliente.dto';
import type { CrearClienteDto } from './dto/crear-cliente.dto';

type Cliente = CrearClienteDto & { id_cliente: number };

@Injectable()
export class ClientesRepository {
  constructor(@Inject(MSSQL_CONNECTION) private readonly pool: sql.ConnectionPool) {}

  async crear(dto: CrearClienteDto) {
    const pool = await this.pool.connect();
    const resultado = await pool.request()
      .input('nombre', sql.NVarChar(100), dto.nombre)
      .input('correo', sql.NVarChar(150), dto.correo)
      .input('telefono', sql.VarChar(20), dto.telefono)
      .input('documento', sql.VarChar(20), dto.documento_identidad)
      .query<Cliente>(`
        INSERT dbo.CLIENTE (nombre, correo, telefono, documento_identidad)
        OUTPUT inserted.id_cliente, inserted.nombre, inserted.correo,
               inserted.telefono, inserted.documento_identidad
        VALUES (@nombre, @correo, @telefono, @documento);
      `);
    return resultado.recordset[0];
  }

  async actualizar(id: number, dto: ActualizarClienteDto): Promise<Cliente | undefined> {
    const pool = await this.pool.connect();
    const resultado = await pool.request()
      .input('id', sql.Int, id)
      .input('nombre', sql.NVarChar(100), dto.nombre)
      .input('correo', sql.NVarChar(150), dto.correo)
      .input('telefono', sql.VarChar(20), dto.telefono)
      .input('documento', sql.VarChar(20), dto.documento_identidad)
      .query<Cliente>(`
        UPDATE dbo.CLIENTE
        SET nombre = COALESCE(@nombre, nombre), correo = COALESCE(@correo, correo),
            telefono = COALESCE(@telefono, telefono),
            documento_identidad = COALESCE(@documento, documento_identidad)
        OUTPUT inserted.id_cliente, inserted.nombre, inserted.correo,
               inserted.telefono, inserted.documento_identidad
        WHERE id_cliente = @id;
      `);
    return resultado.recordset[0];
  }

  async eliminar(id: number) {
    const pool = await this.pool.connect();
    const resultado = await pool.request().input('id', sql.Int, id)
      .query('DELETE dbo.CLIENTE WHERE id_cliente = @id;');
    return resultado.rowsAffected[0] > 0;
  }
}
