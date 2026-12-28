import { html, pintar } from '../lib/html.js';
import { fechaLarga, horario, momento, hora } from '../lib/fechas.js';
import { dinero } from '../lib/formato.js';
import { evento, cliente, fuente, guardarEvento, eliminarEvento } from '../datos/store.js';
import { traducir } from '../datos/errores.js';
import { CAMPOS, ESTADOS, ESTADOS_PRESUPUESTO, ESPACIOS, saldo } from '../dominio.js';
import { chip, vacio } from '../ui/piezas.js';
import { preguntar, avisar, conEspera } from '../ui/avisos.js';
import { icono } from '../ui/iconos.js';
import { claveBorrador, quitarBorrador } from '../lib/borradores.js';

const dato = (et, v, clase = '') => (v ? html`<div class="${clase}"><dt>${et}</dt><dd>${v}</dd></div>` : '');
const seccion = (titulo, datos, falta) => {
  const hay = datos.some((d) => d !== '');
  return html`<section class="panel"><h2>${titulo}</h2>${hay ? html`<dl class="datos">${datos}</dl>` : html`<p class="suave">${falta}</p>`}</section>`;
};

export function fichaEvento(cont, { id }) {
  const e = evento(id);
  if (!e || e.estado === 'bloqueado') {
    pintar(cont, vacio('Este evento no existe o fue eliminado.', html`<a class="boton" href="#/eventos">Ver eventos</a>`));
    return;
  }
  const c = cliente(e.cliente_id);
  pintar(cont, html`
    <a class="volver" href="#/eventos">${icono('izquierda', 18)}Eventos</a>
    <header class="encabezado"><div><h1>${e.nombre}</h1><p>${fechaLarga(e.fecha)}${e.hora_inicio ? `, ${horario(e)}` : ''}</p><p>${chip(e.estado)}</p></div>
      <div class="acciones">
        ${e.estado === 'pendiente' ? html`<button class="boton principal" type="button" id="confirmar">Confirmar evento</button>` : ''}
        <a class="boton" href="#/eventos/${id}/editar">Editar</a>
        <button class="boton peligro" type="button" id="eliminar">Eliminar</button></div></header>
    <div class="ficha"><div class="pila">
      ${seccion('Celebración y lugar', [dato('Tipo de celebración', e.tipo), dato('Horario', horario(e)), dato('Salón', e.salon), dato('Espacio', ESPACIOS[e.espacio]), dato('Dirección', e.direccion, 'ancho')])}
      ${seccion('Decoración', [dato('Temática', e.tematica), dato('Estilo', e.estilo), dato('Colores', e.colores, 'ancho'), ...['flores', 'iluminacion', 'elementos', 'observaciones'].map((k) => dato(CAMPOS[k], e[k], 'ancho'))], 'Todavía no hay detalles de decoración.')}
      <section class="panel"><h2>Historial</h2>
        <form class="nota-form" novalidate><label for="nota">Registrar una actualización</label>
          <textarea class="control" id="nota" maxlength="5000" placeholder="Por ejemplo, la clienta eligió las flores"></textarea>
          <button class="boton">Agregar al historial</button></form>
        <div id="historial"><p class="suave" style="margin-top:1.2rem">Cargando historial…</p></div></section>
    </div><div class="pila">
      <section class="panel"><h2>Cliente</h2>${c ? html`<p><a href="#/clientes/${c.id}">${c.nombre}</a></p>
        ${c.telefono ? html`<p><a href="tel:${c.telefono.replace(/[^\d+]/g, '')}">${c.telefono}</a></p>` : ''}
        ${c.email ? html`<p style="overflow-wrap:anywhere"><a href="mailto:${c.email}">${c.email}</a></p>` : ''}` : html`<p class="suave">Sin cliente asociado.</p>`}</section>
      ${seccion('Presupuesto', [dato('Saldo pendiente', dinero(saldo(e)), 'ancho saldo'), dato('Total', dinero(e.presupuesto_total)), dato('Seña', dinero(e.sena)), dato('Estado', ESTADOS_PRESUPUESTO[e.estado_presupuesto], 'ancho')])}
      ${seccion('Seguimiento', [dato('Próxima reunión', e.proxima_reunion && `${momento(e.proxima_reunion)} h`, 'ancho'), dato('Notas', e.notas, 'ancho')], 'No hay reuniones ni notas cargadas.')}
    </div></div>`);

  cont.querySelector('#confirmar')?.addEventListener('click', (ev) => conEspera(ev.currentTarget, async () => {
    await guardarEvento({ ...e, estado: 'confirmado' });
    avisar('Evento confirmado.');
  }));
  cont.querySelector('#eliminar').addEventListener('click', async (ev) => {
    const boton = ev.currentTarget;
    if (!await preguntar('¿Eliminar este evento?', `Se va a eliminar «${e.nombre}» junto con todo su historial. Esta acción no se puede deshacer.`, [{ valor: 'si', texto: 'Eliminar evento', clase: 'peligro' }])) return;
    conEspera(boton, async () => {
      await eliminarEvento(id);
      quitarBorrador(claveBorrador(id));
      avisar('Evento eliminado.');
      location.hash = '#/eventos';
    }, 'Eliminando…');
  });
  const form = cont.querySelector('.nota-form');
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const area = form.querySelector('textarea');
    const texto = area.value.trim();
    if (!texto) { area.focus(); return; }
    conEspera(form.querySelector('button'), async () => {
      try { await fuente.agregarNota(id, texto); } catch (err) { throw traducir(err); }
      area.value = '';
      avisar('Actualización registrada.');
      pintarHistorial(cont, id);
    });
  });
  pintarHistorial(cont, id);
}


const MOSTRAR = {
  fecha: fechaLarga, hora_inicio: hora, hora_fin: hora, presupuesto_total: dinero, sena: dinero,
  estado: (v) => ESTADOS[v], estado_presupuesto: (v) => ESTADOS_PRESUPUESTO[v], espacio: (v) => ESPACIOS[v],
  proxima_reunion: (v) => momento(v),
};
const legible = (campo, v) => (v === null || v === undefined || v === '' ? 'sin dato' : MOSTRAR[campo]?.(v) ?? v);

async function pintarHistorial(cont, id) {
  const caja = cont.querySelector('#historial');
  let lista;
  try { lista = await fuente.historial(id); } catch (e) {
    pintar(caja, html`<p class="fallo" role="alert" style="margin:1.2rem 0 .8rem">${traducir(e).message}</p><button class="boton" type="button">Volver a cargar</button>`);
    caja.querySelector('button').onclick = () => pintarHistorial(cont, id);
    return;
  }
  pintar(caja, html`<ol class="linea-tiempo">${lista.map((h) => html`<li><time datetime="${h.fecha}">${momento(h.fecha)} h</time>
    <strong>${h.descripcion}</strong>
    ${h.contenido?.texto ? html`<p>${h.contenido.texto}</p>` : ''}
    ${h.tipo === 'cambio' ? html`<ul class="cambios">${Object.entries(h.contenido).map(([k, v]) => html`<li><span class="suave">${CAMPOS[k] ?? k}:</span> ${legible(k, v.antes)} → ${legible(k, v.despues)}</li>`)}</ul>` : ''}</li>`)}</ol>`);
}
