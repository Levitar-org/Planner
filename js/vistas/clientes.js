import { html, pintar } from '../lib/html.js';
import { normalizar, cuantos } from '../lib/formato.js';
import { estado, cliente, eventosDe, clienteParecido, guardarCliente, eliminarCliente, recargar } from '../datos/store.js';
import { campo, valores, vacio, filaEvento } from '../ui/piezas.js';
import { validarCliente, mostrarErrores } from '../lib/validacion.js';
import { ventana, preguntar, avisar, conEspera } from '../ui/avisos.js';
import { icono } from '../ui/iconos.js';

export function listaClientes(cont, { consulta }) {
  let q = consulta.get('q') ?? '';
  pintar(cont, html`
    <header class="encabezado"><h1>Clientes</h1><button class="boton principal" type="button" id="nuevo">${icono('mas', 18)}Nuevo cliente</button></header>
    <div class="filtros uno"><input class="control" type="search" value="${q}" placeholder="Buscar por nombre" aria-label="Buscar clientes por nombre"></div>
    <section class="panel" id="resultados" aria-live="polite"></section>`);
  const filtrar = () => {
    const lista = estado.clientes.filter((c) => normalizar(c.nombre).includes(normalizar(q)));
    pintar(cont.querySelector('#resultados'), lista.length
      ? html`<p class="suave chico">${cuantos(lista.length, 'cliente', 'clientes')}</p><ul class="filas">${lista.map((c) => html`<li><a class="fila cliente" href="#/clientes/${c.id}">
          <div><strong>${c.nombre}</strong><p>${[c.telefono, c.email].filter(Boolean).join(' · ') || 'Sin datos de contacto'}</p></div>
          <span class="suave">${cuantos(eventosDe(c.id).length, 'evento', 'eventos')}</span></a></li>`)}</ul>`
      : vacio(q ? 'No encontramos clientes con ese nombre.' : 'Todavía no hay clientes. Podés registrarlos acá o al crear un evento.'));
  };
  cont.querySelector('input').addEventListener('input', (ev) => {
    q = ev.target.value;
    history.replaceState(null, '', `#/clientes?${new URLSearchParams({ q })}`);
    filtrar();
  });
  cont.querySelector('#nuevo').addEventListener('click', () => editar());
  filtrar();
}

export function fichaCliente(cont, { id }) {
  const c = cliente(id);
  if (!c) { pintar(cont, vacio('Este cliente no existe o fue eliminado.', html`<a class="boton" href="#/clientes">Ver clientes</a>`)); return; }
  const eventos = eventosDe(id);
  pintar(cont, html`
    <a class="volver" href="#/clientes">${icono('izquierda', 18)}Clientes</a>
    <header class="encabezado"><div><h1>${c.nombre}</h1>
      ${c.telefono ? html`<p><a href="tel:${c.telefono.replace(/[^\d+]/g, '')}">${c.telefono}</a></p>` : ''}
      ${c.email ? html`<p><a href="mailto:${c.email}">${c.email}</a></p>` : ''}</div>
      <div class="acciones"><a class="boton principal" href="#/eventos/nuevo?cliente=${id}">${icono('mas', 18)}Nuevo evento</a>
        <button class="boton" type="button" id="editar">Editar</button><button class="boton peligro" type="button" id="eliminar">Eliminar</button></div></header>
    <section class="panel"><h2>Eventos</h2>${eventos.length ? html`<ul class="filas">${eventos.map(filaEvento)}</ul>` : html`<p class="suave">Este cliente todavía no tiene eventos.</p>`}</section>`);
  cont.querySelector('#editar').addEventListener('click', () => editar(c));
  cont.querySelector('#eliminar').addEventListener('click', async (ev) => {
    const boton = ev.currentTarget;
    if (eventos.length) { avisar('Este cliente tiene eventos asociados. Primero eliminá o reasigná esos eventos.', 'error'); return; }
    if (!await preguntar('¿Eliminar este cliente?', `Se va a eliminar la ficha de ${c.nombre}. Esta acción no se puede deshacer.`, [{ valor: 'si', texto: 'Eliminar cliente', clase: 'peligro' }])) return;
    conEspera(boton, async () => { await eliminarCliente(id); avisar('Cliente eliminado.'); location.hash = '#/clientes'; }, 'Eliminando…');
  });
}

function editar(c = {}) {
  ventana({
    titulo: c.id ? 'Editar cliente' : 'Nuevo cliente',
    contenido: html`<form class="pila" novalidate style="margin-top:1.2rem">
      ${campo({ n: 'nombre', et: 'Nombre completo', req: true, valor: c.nombre, extra: html`autocomplete="off"` })}
      ${campo({ n: 'telefono', et: 'Teléfono', tipo: 'tel', valor: c.telefono, extra: html`autocomplete="off"` })}
      ${campo({ n: 'email', et: 'Email', tipo: 'email', valor: c.email, extra: html`autocomplete="off"` })}
      <div class="acciones" style="margin:0"><button class="boton texto" type="button" data-valor="">Cancelar</button><button class="boton principal">Guardar cliente</button></div></form>`,
    alAbrir(d, cerrar) {
      const form = d.querySelector('form');
      form.elements.nombre.focus();
      form.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const v = valores(form);
        const datos = { id: c.id ?? null, nombre: v.nombre, telefono: v.telefono || null, email: v.email || null };
        if (!mostrarErrores(form, validarCliente(datos))) return;
        conEspera(form.querySelector('.principal'), async () => {
          await recargar().catch(() => {});
          const p = clienteParecido(datos);
          if (p && (p.seguro || normalizar(c.nombre) !== normalizar(datos.nombre))) {
            if (p.seguro) { avisar(`${p.cliente.nombre} ya está registrado con ese teléfono o email.`, 'error'); return; }
            if (!await preguntar('Ya hay un cliente con ese nombre', `¿Es otra persona llamada ${p.cliente.nombre}?`, [{ valor: 'si', texto: 'Sí, guardar' }])) return;
          }
          const id = await guardarCliente(datos);
          cerrar();
          avisar('Cliente guardado.');
          location.hash = `#/clientes/${id}`;
        });
      });
    },
  });
}
