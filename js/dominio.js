// Vocabulario del negocio: estados, tipos y nombres de los campos.
export const ESTADOS = {
  pendiente: 'Consulta pendiente',
  confirmado: 'Confirmado',
  realizado: 'Realizado',
  cancelado: 'Cancelado',
};
export const ESTADOS_DIA = {
  disponible: 'Disponible',
  pendiente: 'Consulta pendiente',
  confirmado: 'Evento confirmado',
  bloqueado: 'Fecha bloqueada',
};
export const ESTADOS_PRESUPUESTO = {
  sin_enviar: 'Sin enviar',
  enviado: 'Enviado',
  aprobado: 'Aprobado',
  senado: 'Señado',
  pagado: 'Pagado',
  rechazado: 'Rechazado',
};
export const ESPACIOS = { interior: 'Interior', exterior: 'Exterior', mixto: 'Interior y exterior' };
export const TIPOS = ['Boda', 'Cumpleaños', 'Cumpleaños de 15', 'Aniversario', 'Bautismo', 'Comunión', 'Baby shower', 'Evento social', 'Evento corporativo', 'Otro'];

export const CAMPOS = {
  nombre: 'Nombre del evento', fecha: 'Fecha', hora_inicio: 'Hora de inicio', hora_fin: 'Hora de fin',
  tipo: 'Tipo de celebración', cliente: 'Cliente', salon: 'Nombre del salón', direccion: 'Dirección',
  espacio: 'Interior o exterior', tematica: 'Temática', colores: 'Colores', estilo: 'Estilo',
  flores: 'Flores y arreglos', iluminacion: 'Iluminación', elementos: 'Elementos necesarios',
  observaciones: 'Observaciones', presupuesto_total: 'Presupuesto total', sena: 'Seña',
  estado_presupuesto: 'Estado del presupuesto', estado: 'Estado del evento',
  proxima_reunion: 'Próxima reunión', notas: 'Notas',
};
/** Columnas de "eventos" que edita el formulario. */
export const COLUMNAS = [...Object.keys(CAMPOS).filter((c) => c !== 'cliente'), 'cliente_id'];

export const saldo = (e) => (e.estado_presupuesto === 'pagado' ? 0 : (Number(e.presupuesto_total) || 0) - (Number(e.sena) || 0));
