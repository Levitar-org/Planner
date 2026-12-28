export class ErrorDatos extends Error {
  constructor(codigo, mensaje) { super(mensaje); this.codigo = codigo; }
}
const DUPLICADOS = {
  eventos_sin_duplicados: 'Ya existe un evento con ese nombre en la misma fecha.',
  eventos_un_bloqueo_por_dia: 'Esa fecha ya está bloqueada.',
  clientes_email_unico: 'Ya hay un cliente registrado con ese email.',
  clientes_telefono_unico: 'Ya hay un cliente registrado con ese teléfono.',
};
export const duplicado = (indice) => new ErrorDatos('DUPLICADO', DUPLICADOS[indice] ?? 'Ese registro ya existe.');
export const conflicto = () => new ErrorDatos('CONFLICTO', 'El evento se modificó desde otro dispositivo.');
export const noEncontrado = () => new ErrorDatos('NO_ENCONTRADO', 'Ese registro ya no existe. Puede haberse eliminado desde otro dispositivo.');
export const conEventos = () => new ErrorDatos('CON_EVENTOS', 'Este cliente tiene eventos asociados. Primero eliminá o reasigná esos eventos.');

/** Traduce un error técnico de Supabase a un mensaje claro. */
export function traducir(e) {
  if (e instanceof ErrorDatos) return e;
  const m = e?.message ?? '';
  if (e?.code === '23505') return duplicado(Object.keys(DUPLICADOS).find((k) => m.includes(k)));
  if (e?.code === '23503') return m.includes('eventos_cliente_fk') && m.includes('delete') ? conEventos() : noEncontrado();
  if (m.includes('CONFLICTO')) return conflicto();
  if (m.includes('NO_ENCONTRADO') || e?.code === 'PGRST116') return noEncontrado();
  if (/fetch|network|load failed/i.test(m)) return new ErrorDatos('CONEXION', 'No pudimos conectarnos. Revisá tu conexión a internet y volvé a intentar.');
  if (/invalid login/i.test(m)) return new ErrorDatos('ACCESO', 'El email o la contraseña no son correctos.');
  if (/email not confirmed/i.test(m)) return new ErrorDatos('ACCESO', 'Falta confirmar el email de esta cuenta.');
  if (/rate limit|security purposes/i.test(m)) return new ErrorDatos('ACCESO', 'Hubo demasiados intentos. Esperá unos minutos y volvé a probar.');
  if (/should be different/i.test(m)) return new ErrorDatos('ACCESO', 'La contraseña nueva debe ser distinta de la anterior.');
  if (/password/i.test(m)) return new ErrorDatos('ACCESO', 'La contraseña no cumple los requisitos de seguridad. Probá con una más larga, con letras y números.');
  if (/jwt|refresh token|session/i.test(m)) return new ErrorDatos('SESION', 'Tu sesión venció. Volvé a ingresar para continuar.');
  if (e?.code === 'PGRST205' || e?.code === 'PGRST202' || e?.code === '42P01') return new ErrorDatos('ESQUEMA', 'Falta crear las tablas en Supabase. Ejecutá supabase/schema.sql.');
  console.error(e);
  return new ErrorDatos('OTRO', 'Algo no salió como esperábamos. Volvé a intentar en unos minutos.');
}
