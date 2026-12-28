import { html, pintar } from '../lib/html.js';
import { hoy } from '../lib/fechas.js';
import { normalizar, cuantos } from '../lib/formato.js';
import { eventosReales, cliente } from '../datos/store.js';
import { ESTADOS } from '../dominio.js';
import { filaEvento, vacio } from '../ui/piezas.js';
import { icono } from '../ui/iconos.js';

// Los filtros quedan en la dirección para conservarlos al volver o recargar.
export function listaEventos(cont, { consulta }) {
  const f = { q: consulta.get('q') ?? '', estado: consulta.get('estado') ?? '', periodo: consulta.get('periodo') ?? 'proximos' };
  const todos = eventosReales();
  const anios = [...new Set([...todos.map((e) => e.fecha.slice(0, 4)), hoy().slice(0, 4)])].sort();
  if (/^\d{4}$/.test(f.periodo) && !anios.includes(f.periodo)) anios.push(f.periodo);
  const periodos = [['proximos', 'Próximos'], ['pasados', 'Pasados'], ['todos', 'Todas las fechas'], ...anios.map((a) => [a, `Año ${a}`])];
  const opcion = (sel) => ([v, t]) => html`<option value="${v}" ${v === sel ? html`selected` : ''}>${t}</option>`;

  pintar(cont, html`
    <header class="encabezado"><h1>Eventos</h1><a class="boton principal" href="#/eventos/nuevo">${icono('mas', 18)}Nuevo evento</a></header>
    <form class="filtros" role="search">
      <input class="control" type="search" name="q" value="${f.q}" placeholder="Buscar por evento, cliente o salón" aria-label="Buscar eventos">
      <select class="control" name="periodo" aria-label="Período">${periodos.map(opcion(f.periodo))}</select>
      <select class="control" name="estado" aria-label="Estado">${[['', 'Todos los estados'], ...Object.entries(ESTADOS)].map(opcion(f.estado))}</select>
    </form>
    <section class="panel" id="resultados" aria-live="polite"></section>`);

  const form = cont.querySelector('form');
  const filtrar = () => {
    const dia = hoy();
    const q = normalizar(f.q);
    const lista = todos.filter((e) =>
      (!f.estado || e.estado === f.estado)
      && (f.periodo === 'todos' || (f.periodo === 'proximos' ? e.fecha >= dia : f.periodo === 'pasados' ? e.fecha < dia : e.fecha.startsWith(f.periodo)))
      && (!q || normalizar([e.nombre, cliente(e.cliente_id)?.nombre, e.salon, e.tipo].join(' ')).includes(q)));
    if (f.periodo === 'pasados') lista.reverse();
    pintar(cont.querySelector('#resultados'), lista.length
      ? html`<p class="suave chico">${cuantos(lista.length, 'evento', 'eventos')}</p><ul class="filas">${lista.map(filaEvento)}</ul>`
      : todos.length ? vacio('No encontramos eventos con esos filtros. Probá con otro período o estado.')
        : vacio('Acá vas a encontrar cada celebración que prepares. Registrá la primera para empezar.', html`<a class="boton principal" href="#/eventos/nuevo">Nuevo evento</a>`));
  };
  form.addEventListener('input', () => {
    Object.assign(f, Object.fromEntries(new FormData(form)));
    history.replaceState(null, '', `#/eventos?${new URLSearchParams(f)}`);
    filtrar();
  });
  form.addEventListener('submit', (ev) => ev.preventDefault());
  filtrar();
}
