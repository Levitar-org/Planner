import { html, pintar } from '../lib/html.js';
import { DIAS, iso, hoy, diasDelMes, huecosDelMes, nombreMes, fechaLarga, horario } from '../lib/fechas.js';
import { enFecha, estadoDia, estado, cliente, guardarEvento, eliminarEvento } from '../datos/store.js';
import { ESTADOS_DIA } from '../dominio.js';
import { cuantos } from '../lib/formato.js';
import { chip, filaEvento } from '../ui/piezas.js';
import { ventana, avisar, conEspera } from '../ui/avisos.js';
import { icono } from '../ui/iconos.js';

export function calendario(cont, { consulta }) {
  const [ah, mh] = hoy().split('-').map(Number);
  const acotar = (v, min, max, def) => { const n = parseInt(v, 10); return n >= min && n <= max ? n : def; };
  const anio = acotar(consulta.get('anio'), 2000, 2100, ah);
  const mes = acotar(consulta.get('mes'), 1, 12, anio === ah ? mh : 1);
  const vista = consulta.get('vista') ?? (matchMedia('(max-width: 700px)').matches ? 'mensual' : 'anual');
  const url = (v, a, m) => `#/calendario?vista=${v}&anio=${a}&mes=${m}`;
  const mensual = vista === 'mensual';
  const mover = (d) => {
    if (!mensual) return url('anual', anio + d, mes);
    const n = anio * 12 + mes - 1 + d;
    return url('mensual', Math.floor(n / 12), (n % 12) + 1);
  };
  const que = mensual ? 'Mes' : 'Año';

  pintar(cont, html`
    <header class="encabezado"><div><h1>Calendario</h1><p>Elegí una fecha para ver sus eventos o registrar uno nuevo.</p></div></header>
    <div class="barra-cal">
      <div class="navegar">
        <a class="boton icono" href="${mover(-1)}" aria-label="${que} anterior">${icono('izquierda')}</a>
        <h2 aria-live="polite">${mensual ? `${mayus(nombreMes(mes))} ${anio}` : anio}</h2>
        <a class="boton icono" href="${mover(1)}" aria-label="${que} siguiente">${icono('derecha')}</a>
        <a class="boton texto hoy-btn" href="${url(vista, ah, mh)}">Ir a hoy</a>
      </div>
      <nav class="vistas" aria-label="Tipo de vista">
        <a href="${url('anual', anio, mes)}" ${mensual ? '' : html`aria-current="true"`}>Año</a>
        <a href="${url('mensual', anio, mes)}" ${mensual ? html`aria-current="true"` : ''}>Mes</a>
      </nav>
    </div>
    <div class="leyenda">${Object.entries(ESTADOS_DIA).map(([k, t]) => html`<span class="estado"><i class="marca-estado e-${k}"></i>${t}</span>`)}</div>
    ${mensual ? vistaMes(anio, mes) : html`<div class="anual">${Array.from({ length: 12 }, (_, i) => mesChico(anio, i + 1, url('mensual', anio, i + 1)))}</div>`}`);

  cont.addEventListener('click', (ev) => {
    const b = ev.target.closest('button[data-fecha]');
    if (b) abrirDia(b.dataset.fecha);
  });
}

const mayus = (s) => s[0].toUpperCase() + s.slice(1);
const cabecera = () => DIAS.map((d) => html`<span aria-hidden="true">${d}</span>`);
const fechasDe = (a, m) => Array.from({ length: diasDelMes(a, m) }, (_, i) => iso(a, m, i + 1));
function atributos(f) {
  const tipo = estadoDia(f);
  const n = enFecha(f).filter((e) => e.estado !== 'bloqueado').length;
  const clases = [tipo !== 'disponible' && `d-${tipo}`, f === hoy() && 'hoy', f < hoy() && 'pasado', enFecha(f).length > 1 && 'varios'].filter(Boolean).join(' ');
  return { clases, texto: `${fechaLarga(f)}: ${ESTADOS_DIA[tipo]}${n > 1 ? `, ${n} eventos` : ''}` };
}

function mesChico(a, m, href) {
  return html`<section class="mes"><h3><a href="${href}">${nombreMes(m)}</a></h3><div class="dias">${cabecera()}
    ${Array.from({ length: huecosDelMes(a, m) }, () => html`<i></i>`)}
    ${fechasDe(a, m).map((f) => { const x = atributos(f); return html`<button type="button" data-fecha="${f}" class="${x.clases}" aria-label="${x.texto}">${Number(f.slice(8))}</button>`; })}
  </div></section>`;
}

function vistaMes(a, m) {
  const fechas = fechasDe(a, m);
  const delMes = estado.eventos.filter((e) => e.fecha.startsWith(iso(a, m, 1).slice(0, 7)) && e.estado !== 'bloqueado');
  return html`<div class="mensual"><div class="dias">${cabecera()}
    ${Array.from({ length: huecosDelMes(a, m) }, () => html`<i class="hueco"></i>`)}
    ${fechas.map((f) => {
      const x = atributos(f);
      const lista = enFecha(f);
      return html`<button type="button" data-fecha="${f}" class="${x.clases.replace('d-confirmado', '').replace('d-pendiente', '')}" aria-label="${x.texto}"><span class="num">${Number(f.slice(8))}</span>
        ${lista.slice(0, 2).map((e) => html`<span class="etiqueta d-${e.estado === 'realizado' ? 'confirmado' : e.estado}">${e.nombre}</span>`)}
        ${lista.length > 2 ? html`<span class="chico suave">+${lista.length - 2}</span>` : ''}</button>`;
    })}</div></div>
    ${delMes.length ? html`<section class="panel dia-lista"><h2>${cuantos(delMes.length, 'evento', 'eventos')} en ${nombreMes(m)}</h2><ul class="filas">${delMes.map(filaEvento)}</ul></section>` : ''}`;
}

/** Ventana de una fecha: muestra lo que hay y qué se puede hacer. */
function abrirDia(fecha) {
  const lista = enFecha(fecha);
  const bloqueo = lista.find((e) => e.estado === 'bloqueado');
  const eventos = lista.filter((e) => e.estado !== 'bloqueado');
  const crear = (texto, clase) => html`<a class="boton ${clase}" href="#/eventos/nuevo?fecha=${fecha}">${texto}</a>`;
  const contenido = html`
    ${!lista.length ? html`<p class="suave">Fecha disponible. Podés registrar un evento o reservarla para que no se ocupe.</p>` : ''}
    ${bloqueo ? html`<p class="nota-aviso"><span>Fecha bloqueada: ${bloqueo.nombre}</span></p>` : ''}
    ${eventos.length ? html`<ul class="filas">${eventos.map((e) => html`<li style="padding:1rem 0"><h3>${e.nombre}</h3>
      <p class="suave">${[e.tipo, horario(e)].filter(Boolean).join(' · ')}</p>
      <p>${[cliente(e.cliente_id)?.nombre, e.salon].filter(Boolean).join(' · ')}</p>
      <p style="margin:.4rem 0 .8rem">${chip(e.estado)}</p><a class="boton" href="#/eventos/${e.id}">Ver evento</a></li>`)}</ul>` : ''}
    ${lista.length ? '' : html`<form class="pila" novalidate hidden style="margin-top:1.2rem"><div class="campo"><label for="motivo">Motivo <i>(opcional)</i></label>
      <input class="control" id="motivo" maxlength="120" placeholder="Por ejemplo, vacaciones"></div><button class="boton principal">Bloquear fecha</button></form>`}
    <div class="acciones">
      ${lista.length ? '' : html`<button class="boton" type="button" id="bloquear">Bloquear fecha</button>`}
      ${bloqueo ? html`<button class="boton" type="button" id="liberar">Desbloquear fecha</button>` : ''}
      ${crear(eventos.length ? 'Agregar otro evento' : 'Crear evento', lista.length ? 'texto' : 'principal')}
    </div>`;
  ventana({
    titulo: mayus(fechaLarga(fecha)),
    contenido,
    alAbrir(d, cerrar) {
      const form = d.querySelector('form');
      d.querySelector('#bloquear')?.addEventListener('click', () => { form.hidden = false; d.querySelector('.acciones').hidden = true; form.querySelector('input').focus(); });
      form?.addEventListener('submit', (ev) => {
        ev.preventDefault();
        conEspera(form.querySelector('button'), async () => {
          await guardarEvento({ nombre: form.querySelector('input').value.trim() || 'No disponible', fecha, estado: 'bloqueado' });
          cerrar();
          avisar('Fecha bloqueada.');
        });
      });
      d.querySelector('#liberar')?.addEventListener('click', (ev) => conEspera(ev.currentTarget, async () => {
        await eliminarEvento(bloqueo.id);
        cerrar();
        avisar('La fecha vuelve a estar disponible.');
      }, 'Desbloqueando…'));
    },
  });
}
