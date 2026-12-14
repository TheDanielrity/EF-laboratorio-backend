import { Inject, Injectable } from '@nestjs/common';
import sql from 'mssql';
import { MSSQL_CONNECTION } from '../../database/database.tokens';

export interface ReservaFila {
  id_reserva: number;
  id_cliente: number;
  id_mesa: number;
  id_restaurante: number;
  fecha_hora_inicio: Date;
  fecha_hora_fin: Date;
  cantidad_personas: number;
  estado: 'CONFIRMADA' | 'CANCELADA';
  fecha_creacion: Date;
}

type RegistrarReserva = Pick<ReservaFila, 'id_cliente' | 'id_mesa' | 'cantidad_personas'>;

@Injectable()
export class ReservasRepository {
  constructor(@Inject(MSSQL_CONNECTION) private readonly pool: sql.ConnectionPool) {}

  async listar() {
    const pool = await this.pool.connect();
    const resultado = await pool.request().query<ReservaFila & { numero_mesa: number }>(`
      SELECT r.id_reserva, c.id_cliente, m.id_mesa, m.id_restaurante, m.numero_mesa,
             r.fecha_hora_inicio, r.fecha_hora_fin, r.cantidad_personas, r.estado, r.fecha_creacion
      FROM dbo.RESERVA AS r
      INNER JOIN dbo.CLIENTE AS c ON c.id_cliente = r.id_cliente
      INNER JOIN dbo.MESA AS m ON m.id_mesa = r.id_mesa
      ORDER BY r.fecha_hora_inicio DESC, r.id_reserva DESC;
    `);
    return resultado.recordset;
  }

  async registrar(datos: RegistrarReserva, inicio: Date, fin: Date) {
    const pool = await this.pool.connect();
    const resultado = await pool.request()
      .input('id_cliente', sql.Int, datos.id_cliente)
      .input('id_mesa', sql.Int, datos.id_mesa)
      .input('inicio', sql.DateTime2(3), inicio)
      .input('fin', sql.DateTime2(3), fin)
      .input('cantidad', sql.Int, datos.cantidad_personas)
      .query<ReservaFila>(`
        EXEC dbo.sp_RegistrarReserva
          @id_cliente = @id_cliente, @id_mesa = @id_mesa,
          @fecha_hora_inicio = @inicio, @fecha_hora_fin = @fin, @cantidad_personas = @cantidad;
      `);
    return resultado.recordset[0];
  }

  async actualizar(id: number, cambios: {
    inicio?: Date;
    fin?: Date;
    personas?: number;
    cancelar: boolean;
  }) {
    const pool = await this.pool.connect();
    const resultado = await pool.request()
      .input('reserva', sql.Int, id)
      .input('inicio', sql.DateTime2(3), cambios.inicio)
      .input('fin', sql.DateTime2(3), cambios.fin)
      .input('cantidad', sql.Int, cambios.personas)
      .input('cancelar', sql.Bit, cambios.cancelar)
      .query<ReservaFila>(`
        EXEC dbo.sp_ActualizarReserva
          @id_reserva = @reserva, @fecha_hora_inicio = @inicio,
          @fecha_hora_fin = @fin, @cantidad_personas = @cantidad, @cancelar = @cancelar;
      `);
    return resultado.recordset[0];
  }
}
