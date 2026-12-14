import type { ReservaFila } from '../../modules/reservas/reservas.repository';

export class ReservaFactory {
  static crear(fila: ReservaFila) {
    const codigo_confirmacion = `RES-${String(fila.id_reserva).padStart(6, '0')}`;
    const estado = fila.estado.toLowerCase();
    const resumen = `Reserva ${estado} para ${fila.cantidad_personas} persona(s) en la mesa ${fila.id_mesa}.`;

    return {
      ...fila,
      codigo_confirmacion,
      estado,
      resumen,
      _links: {
        reservas: { href: '/api/reservas', method: 'GET' },
        ...(fila.estado === 'CONFIRMADA' && {
          gestionar: { href: `/api/reservas/${fila.id_reserva}`, method: 'PATCH', auth: true },
        }),
      },
    };
  }
}
