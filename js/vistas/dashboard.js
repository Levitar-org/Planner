import { html, pintar } from '../lib/html.js';
import { hoy, aFecha, diasEntre, sumarDias, fechaLarga, horario, mesCorto } from '../lib/fechas.js';
import { eventosReales, enFecha, cliente } from '../datos/store.js';
import { filaEvento, vacio, chip } from '../ui/piezas.js';
import { icono } from '../ui/iconos.js';

export function dashboard(cont) {
  const dia = hoy();
  const anio = dia.slice(0, 4);
  const reales = eventosReales();
  const futuros = reales.filter((e) => e.fecha >= dia && ['pendiente', 'confirmado'].includes(e.estado))
    .sort((a, b) => (a.fecha + (a.hora_inicio ?? '')).localeCompare(b.fecha + (b.hora_inicio ?? '')));
  const proximo = futuros[0];
  const contar = (estado) => futuros.filter((e) => e.estado === estado).length;

  let libres = 0;
  for (let f = dia; f.slice(0, 4) === anio; f = sumarDias(f, 1)) if (!enFecha(f).length) libres++;
  const sabados = [];
  for (let f = sumarDias(dia, (6 - aFecha(dia).getDay() + 7) % 7), i = 0; sabados.length < 6 && i < 104; f = sumarDias(f, 7), i++) if (!enFecha(f).length) sabados.push(f);

  const nuevo = html`<a class="boton principal" href="#/eventos/nuevo">${icono('mas', 18)}Nuevo evento</a>`;
  pintar(cont, html`
    <header class="encabezado"><div><h1>Tu agenda</h1><p>Hoy es ${fechaLarga(dia)}</p></div>${nuevo}</header>
    ${proximo ? tarjetaProximo(proximo, dia) : html`<section class="panel" style="margin-bottom:2.5rem">${vacio('Todavía no hay celebraciones por venir. Cuando registres un evento, vas a ver acá cuánto falta.', nuevo)}</section>`}
    <section class="cifras" aria-label="Resumen">
      ${cifra(reales.filter((e) => e.fecha.startsWith(anio) && e.estado !== 'cancelado').length, `Eventos en ${anio}`, `#/eventos?periodo=${anio}`)}
      ${cifra(contar('confirmado'), 'Confirmados por venir', '#/eventos?estado=confirmado')}
      ${cifra(contar('pendiente'), 'Consultas pendientes', '#/eventos?estado=pendiente')}
      ${cifra(libres, `Fechas disponibles en ${anio}`, '#/calendario?vista=anual')}
    </section>
    <div class="dos">
      <section class="panel"><h2>Próximos eventos</h2>
        ${futuros.length ? html`<ul class="filas">${futuros.slice(0, 6).map(filaEvento)}</ul>
          ${futuros.length > 6 ? html`<a class="boton texto" href="#/eventos">Ver los ${futuros.length} eventos</a>` : ''}` : vacio('No hay eventos próximos.')}
      </section>
      <section class="panel"><h2>Próximos sábados disponibles</h2>
        <p class="suave chico">Elegí uno para registrar un evento.</p>
        <div class="sabados">${sabados.map((f) => html`<a href="#/eventos/nuevo?fecha=${f}" aria-label="Crear evento el ${fechaLarga(f)}"><b>${aFecha(f).getDate()}</b><span>${mesCorto(f)}</span></a>`)}</div>
      </section>
    </div>`);
}

const cifra = (n, texto, href) => html`<a href="${href}"><b>${n}</b><span>${texto}</span></a>`;

function tarjetaProximo(e, dia) {
  const faltan = diasEntre(dia, e.fecha);
  const cuenta = faltan === 0 ? html`<b class="palabra">Es hoy</b>` : faltan === 1 ? html`<b class="palabra">Mañana</b>` : html`<b>${faltan}</b><span>días</span>`;
  return html`<a class="proximo" href="#/eventos/${e.id}">
    <div class="cuenta">${cuenta}</div>
    <div><p class="suave">Próximo evento</p><h2>${e.nombre}</h2>
      <p>${fechaLarga(e.fecha)}${e.hora_inicio ? `, ${horario(e)}` : ''}</p>
      <p class="suave">${[cliente(e.cliente_id)?.nombre, e.salon].filter(Boolean).join(' · ')}</p>
      <p style="margin-top:.6rem">${chip(e.estado)}</p></div></a>`;
}
