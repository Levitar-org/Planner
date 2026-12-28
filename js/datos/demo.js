// Modo demostración: mismas operaciones que supabase.js, con datos de ejemplo que
// viven solo en esta pestaña (sessionStorage) y desaparecen al cerrarla.
import { hoy, sumarDias, aFecha } from '../lib/fechas.js';
import { normalizar, soloDigitos } from '../lib/formato.js';
import { COLUMNAS } from '../dominio.js';
import { duplicado, conflicto, noEncontrado, conEventos } from './errores.js';

const CLAVE = 'planner-demo';
const id = () => crypto.randomUUID();
const espera = () => new Promise((r) => setTimeout(r, 120));
let db;

function semilla() {
  const proximoSabado = (semanas) => sumarDias(hoy(), ((6 - aFecha(hoy()).getDay() + 7) % 7) + semanas * 7);
  const c = [
    { nombre: 'Lucía Ferreyra', telefono: '11 5555 0101', email: 'lucia@ejemplo.com' },
    { nombre: 'Martín Sosa', telefono: '11 5555 0102', email: 'martin@ejemplo.com' },
    { nombre: 'Carla Benítez', telefono: '11 5555 0103', email: null },
  ].map((x) => ({ id: id(), ...x }));
  const base = { version: 1, ...Object.fromEntries(COLUMNAS.map((k) => [k, null])), presupuesto_total: 0, sena: 0, estado_presupuesto: 'sin_enviar' };
  const e = [
    { nombre: 'Boda de Lucía y Tomás', fecha: proximoSabado(2), hora_inicio: '19:00', hora_fin: '03:00', tipo: 'Boda', cliente_id: c[0].id, estado: 'confirmado', salon: 'Quinta Los Robles', direccion: 'Camino Real 1200', espacio: 'mixto', tematica: 'Jardín al atardecer', colores: 'Crema, rosa viejo y verde oliva', estilo: 'Romántico', flores: 'Rosas de jardín, eucalipto y gypsophila', iluminacion: 'Guirnaldas cálidas y velas', elementos: '12 centros de mesa, arco floral, caminos de lino', presupuesto_total: 850000, sena: 300000, estado_presupuesto: 'senado' },
    { nombre: 'Cumpleaños de Emma', fecha: proximoSabado(4), hora_inicio: '16:00', tipo: 'Cumpleaños', cliente_id: c[1].id, estado: 'pendiente', salon: 'Casa familiar', espacio: 'exterior', tematica: 'Picnic de primavera', presupuesto_total: 240000, estado_presupuesto: 'enviado' },
    { nombre: 'Aniversario de la empresa', fecha: sumarDias(proximoSabado(7), -2), hora_inicio: '20:00', tipo: 'Evento corporativo', cliente_id: c[2].id, estado: 'confirmado', salon: 'Salón Central', espacio: 'interior', presupuesto_total: 620000, sena: 200000, estado_presupuesto: 'senado' },
    { nombre: 'Bautismo de Olivia', fecha: proximoSabado(9), tipo: 'Bautismo', cliente_id: c[0].id, estado: 'pendiente' },
    { nombre: 'Vacaciones', fecha: sumarDias(proximoSabado(5), 1), estado: 'bloqueado' },
  ].map((x) => ({ ...base, id: id(), ...x }));
  const h = e.filter((x) => x.estado !== 'bloqueado').map((x) => ({ id: id(), evento_id: x.id, fecha: new Date().toISOString(), tipo: 'creacion', descripcion: 'Evento creado', contenido: {} }));
  return { clientes: c, eventos: e, historial: h };
}
const persistir = () => sessionStorage.setItem(CLAVE, JSON.stringify(db));
const buscar = (tabla, k) => db[tabla].find((x) => x.id === k);
function anotar(evento_id, tipo, descripcion, contenido) {
  db.historial.unshift({ id: id(), evento_id, fecha: new Date().toISOString(), tipo, descripcion, contenido });
}
function ponerCliente({ id: k, nombre, telefono, email }) {
  const otros = db.clientes.filter((c) => c.id !== k);
  if (email && otros.some((c) => normalizar(c.email) === normalizar(email))) throw duplicado('clientes_email_unico');
  if (telefono && otros.some((c) => c.telefono && soloDigitos(c.telefono) === soloDigitos(telefono))) throw duplicado('clientes_telefono_unico');
  if (k && !buscar('clientes', k)) throw noEncontrado();
  const fila = { id: k ?? id(), nombre, telefono, email };
  db.clientes = [...otros, fila];
  return fila.id;
}
/** Ejecuta un cambio completo o ninguno, como una transacción. */
async function cambio(fn) {
  await espera();
  const copia = structuredClone(db);
  try { const r = fn(); persistir(); return r; } catch (e) { db = copia; throw e; }
}
const leer = async (fn) => { await espera(); return structuredClone(fn()); };

export const fuente = {
  demo: true,
  async iniciar() {
    try { db = JSON.parse(sessionStorage.getItem(CLAVE)); } catch { db = null; }
    if (!db) { db = semilla(); persistir(); }
    return { id: 'demo', email: null };
  },
  async reiniciar() { db = semilla(); persistir(); },

  clientes: () => leer(() => db.clientes.toSorted((a, b) => a.nombre.localeCompare(b.nombre))),
  eventos: () => leer(() => db.eventos.toSorted((a, b) => a.fecha.localeCompare(b.fecha))),
  historial: (k) => leer(() => db.historial.filter((h) => h.evento_id === k)),

  guardarCliente: (c) => cambio(() => ponerCliente(c)),
  guardarEvento: (evento, cliente) => cambio(() => {
    const e = { ...evento };
    if (cliente) e.cliente_id = ponerCliente(cliente);
    const activos = db.eventos.filter((x) => x.id !== e.id && x.fecha === e.fecha && x.estado !== 'cancelado');
    if (e.estado === 'bloqueado' && activos.some((x) => x.estado === 'bloqueado')) throw duplicado('eventos_un_bloqueo_por_dia');
    if (e.estado !== 'cancelado' && activos.some((x) => normalizar(x.nombre) === normalizar(e.nombre))) throw duplicado('eventos_sin_duplicados');
    if (!e.id) {
      const nuevo = { ...e, id: id(), version: 1 };
      db.eventos.push(nuevo);
      if (e.estado !== 'bloqueado') anotar(nuevo.id, 'creacion', 'Evento creado', {});
      return nuevo.id;
    }
    const previo = buscar('eventos', e.id);
    if (!previo) throw noEncontrado();
    if (previo.version !== e.version) throw conflicto();
    const cambios = {};
    for (const k of COLUMNAS) {
      if ((previo[k] ?? null) === (e[k] ?? null)) continue;
      if (k === 'cliente_id') cambios.cliente = { antes: buscar('clientes', previo[k])?.nombre, despues: buscar('clientes', e[k])?.nombre };
      else cambios[k] = { antes: previo[k], despues: e[k] };
    }
    if (Object.keys(cambios).length) anotar(e.id, 'cambio', cambios.estado ? 'Cambio de estado' : cambios.fecha ? 'Cambio de fecha' : 'Datos actualizados', cambios);
    Object.assign(previo, e, { version: previo.version + 1 });
    return e.id;
  }),
  eliminarCliente: (k) => cambio(() => {
    if (db.eventos.some((e) => e.cliente_id === k)) throw conEventos();
    if (!buscar('clientes', k)) throw noEncontrado();
    db.clientes = db.clientes.filter((c) => c.id !== k);
  }),
  eliminarEvento: (k) => cambio(() => {
    if (!buscar('eventos', k)) throw noEncontrado();
    db.eventos = db.eventos.filter((e) => e.id !== k);
    db.historial = db.historial.filter((h) => h.evento_id !== k);
  }),
  agregarNota: (k, texto) => cambio(() => {
    if (!buscar('eventos', k)) throw noEncontrado();
    anotar(k, 'nota', 'Actualización', { texto });
  }),
};
