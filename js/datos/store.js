// Estado compartido por todas las vistas. Toda modificación pasa por acá.
import { CONFIG } from '../config.js';
import { traducir } from './errores.js';
import { normalizar, soloDigitos } from '../lib/formato.js';

export const estado = { usuario: null, clientes: [], eventos: [], cargado: false };
export let fuente;

let porFecha = new Map();
let ultimaCarga = 0;
let pedido = 0;
let alActualizar = () => {};
export const suscribir = (fn) => { alActualizar = fn; };

export async function elegirFuente() {
  const real = CONFIG.SUPABASE_URL && CONFIG.SUPABASE_KEY;
  ({ fuente } = await (real ? import('./supabase.js') : import('./demo.js')));
  return fuente;
}

/** Trae todo de nuevo y avisa a la vista solo si algo cambió. */
export async function recargar() {
  const turno = ++pedido;
  const usuario = estado.usuario?.id;
  let datos;
  try { datos = await Promise.all([fuente.clientes(), fuente.eventos()]); } catch (e) { throw traducir(e); }
  // Se descarta si hubo un pedido más nuevo o si cambió la sesión mientras tanto.
  if (turno !== pedido || usuario !== estado.usuario?.id) return;
  const [clientes, eventos] = datos;
  const igual = estado.cargado && JSON.stringify([estado.clientes, estado.eventos]) === JSON.stringify(datos);
  Object.assign(estado, { clientes, eventos, cargado: true });
  ultimaCarga = Date.now();
  porFecha = new Map();
  for (const e of eventos) {
    if (e.estado === 'cancelado') continue;
    if (!porFecha.has(e.fecha)) porFecha.set(e.fecha, []);
    porFecha.get(e.fecha).push(e);
  }
  if (!igual) alActualizar();
}
export const refrescarSiHaceFalta = () => (estado.cargado && Date.now() - ultimaCarga > 15000 ? recargar().catch(() => {}) : null);
export function vaciar() {
  pedido++;
  porFecha = new Map();
  Object.assign(estado, { usuario: null, clientes: [], eventos: [], cargado: false });
}

/** Aplica un cambio y actualiza el estado. Si el cambio se guardó pero la recarga falla, no se informa como error. */
async function mutar(promesa) {
  let r;
  try { r = await promesa; } catch (e) { throw traducir(e); }
  await recargar().catch(() => {});
  return r;
}
export const guardarEvento = (evento, cliente = null) => mutar(fuente.guardarEvento(evento, cliente));
export const eliminarEvento = (id) => mutar(fuente.eliminarEvento(id));
export const guardarCliente = (cliente) => mutar(fuente.guardarCliente(cliente));
export const eliminarCliente = (id) => mutar(fuente.eliminarCliente(id));

// Consultas
export const evento = (id) => estado.eventos.find((e) => e.id === id);
export const cliente = (id) => estado.clientes.find((c) => c.id === id);
export const eventosReales = () => estado.eventos.filter((e) => e.estado !== 'bloqueado');
export const eventosDe = (clienteId) => estado.eventos.filter((e) => e.cliente_id === clienteId);
export const enFecha = (fecha) => porFecha.get(fecha) ?? [];
export function estadoDia(fecha) {
  const estados = enFecha(fecha).map((e) => e.estado);
  if (estados.includes('confirmado') || estados.includes('realizado')) return 'confirmado';
  if (estados.includes('bloqueado')) return 'bloqueado';
  return estados.length ? 'pendiente' : 'disponible';
}
/** Busca otra ficha con el mismo email, teléfono o nombre. */
export function clienteParecido({ id, nombre, telefono, email }) {
  const otros = estado.clientes.filter((c) => c.id !== id);
  const mismoContacto = otros.find((c) =>
    (email && normalizar(c.email) === normalizar(email)) || (telefono && c.telefono && soloDigitos(c.telefono) === soloDigitos(telefono)));
  if (mismoContacto) return { cliente: mismoContacto, seguro: true };
  const mismoNombre = otros.find((c) => normalizar(c.nombre) === normalizar(nombre));
  return mismoNombre ? { cliente: mismoNombre, seguro: false } : null;
}
