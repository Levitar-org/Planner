// Fuente de datos real: Supabase (base de datos + autenticación).
import { CONFIG } from '../config.js';
import { traducir, noEncontrado, ErrorDatos } from './errores.js';

// Librería oficial incluida en el proyecto para no depender de un CDN.
const LIBRERIA = 'vendor/supabase-2.121.0.js';
const PAGINA = 1000; // Supabase devuelve hasta 1000 filas por consulta.
let sb;

function esClaveSecreta(clave) {
  if (clave.startsWith('sb_secret_')) return true;
  try { return JSON.parse(atob(clave.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role'; } catch { return false; }
}
/** La librería es un script clásico que define window.supabase. */
const cargarLibreria = () => new Promise((listo, falla) => {
  const s = document.createElement('script');
  s.src = LIBRERIA;
  s.onload = listo;
  s.onerror = () => falla(new ErrorDatos('CONEXION', 'No pudimos conectarnos. Revisá tu conexión a internet y volvé a intentar.'));
  document.head.append(s);
});
async function pedir(consulta) {
  let r;
  try { r = await consulta; } catch (e) { throw traducir(e); }
  if (r.error) throw traducir(r.error);
  return r.data;
}
async function todo(tabla, orden) {
  const filas = [];
  for (let desde = 0; ; desde += PAGINA) {
    const parte = await pedir(sb.from(tabla).select('*').order(orden).order('id').range(desde, desde + PAGINA - 1));
    filas.push(...parte);
    if (parte.length < PAGINA) return filas;
  }
}
async function borrar(tabla, id) {
  const filas = await pedir(sb.from(tabla).delete().eq('id', id).select('id'));
  if (!filas.length) throw noEncontrado();
}
const urlApp = () => location.origin + location.pathname;

export const fuente = {
  demo: false,

  /** Inicia el cliente y avisa cada cambio de sesión con (usuario, evento). Devuelve el usuario actual. */
  async iniciar(alCambiar) {
    if (esClaveSecreta(CONFIG.SUPABASE_KEY)) {
      throw new ErrorDatos('CLAVE', 'La clave de js/config.js es administrativa y no debe usarse en el navegador. Reemplazala por la clave pública y anulá la anterior en Supabase.');
    }
    await cargarLibreria();
    sb = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_KEY, { auth: { flowType: 'pkce' } });
    // Dentro de este aviso no se puede llamar a Supabase; por eso se difiere.
    sb.auth.onAuthStateChange((evento, sesion) => setTimeout(() => alCambiar(sesion?.user ?? null, evento)));
    const { session } = await pedir(sb.auth.getSession());
    return session?.user ?? null;
  },
  ingresar: (email, password) => pedir(sb.auth.signInWithPassword({ email, password })),
  salir: () => pedir(sb.auth.signOut({ scope: 'local' })),
  recuperar: (email) => pedir(sb.auth.resetPasswordForEmail(email, { redirectTo: urlApp() })),
  cambiarClave: (password) => pedir(sb.auth.updateUser({ password })),

  clientes: () => todo('clientes', 'nombre'),
  eventos: () => todo('eventos', 'fecha'),
  historial: (eventoId) => pedir(sb.from('historial_eventos').select('*').eq('evento_id', eventoId).order('fecha', { ascending: false }).limit(500)),

  guardarCliente({ id, nombre, telefono, email }) {
    const fila = { nombre, telefono, email };
    const t = sb.from('clientes');
    return pedir((id ? t.update(fila).eq('id', id) : t.insert(fila)).select().single()).then((c) => c.id);
  },
  /** Guarda evento y cliente en una sola transacción. Con cliente = null conserva evento.cliente_id. */
  guardarEvento: (evento, cliente) => pedir(sb.rpc('guardar_evento', { p_evento: evento, p_cliente: cliente })),
  eliminarCliente: (id) => borrar('clientes', id),
  eliminarEvento: (id) => borrar('eventos', id),
  agregarNota: (eventoId, texto) => pedir(sb.from('historial_eventos').insert({ evento_id: eventoId, tipo: 'nota', descripcion: 'Actualización', contenido: { texto } })),
};
