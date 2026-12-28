// Fragmentos que se repiten en varias vistas.
import { html } from '../lib/html.js';
import { CONFIG } from '../config.js';
import { ESTADOS } from '../dominio.js';
import { aFecha, mesCorto, horario, hoy } from '../lib/fechas.js';
import { cliente } from '../datos/store.js';

export const marca = () => html`<a class="marca" href="#/">
  ${CONFIG.LOGO ? html`<img class="marca-logo" src="${CONFIG.LOGO}" alt="">` : html`<span class="marca-logo" aria-hidden="true">Logo</span>`}
  <span><strong>${CONFIG.MARCA}</strong><small>Event Planner</small></span></a>`;

export const chip = (estado) => html`<span class="estado"><i class="marca-estado e-${estado}"></i>${ESTADOS[estado]}</span>`;

export function filaEvento(e) {
  const detalle = [cliente(e.cliente_id)?.nombre, horario(e), e.salon].filter(Boolean).join(' · ');
  const anio = e.fecha.slice(0, 4);
  return html`<li><a class="fila" href="#/eventos/${e.id}">
    <time datetime="${e.fecha}"><b>${aFecha(e.fecha).getDate()}</b><span>${mesCorto(e.fecha)}${anio !== hoy().slice(0, 4) ? ` ${anio}` : ''}</span></time>
    <div><strong>${e.nombre}</strong><p>${detalle}</p></div>${chip(e.estado)}</a></li>`;
}

export const vacio = (texto, accion) => html`<div class="vacio"><p>${texto}</p>${accion}</div>`;

/** Campo de formulario con etiqueta, ayuda y lugar para el error. */
export function campo({ n, et, tipo = 'text', valor = '', opciones, req, ancho, ayuda, ph, extra }) {
  const id = `c-${n}`;
  const comunes = html`class="control" id="${id}" name="${n}" aria-describedby="${id}-error${ayuda ? ` ${id}-ayuda` : ''}" ${req ? html`aria-required="true"` : ''}`;
  let control;
  if (opciones) {
    const lista = [...opciones];
    // Conserva valores guardados que ya no estén en la lista.
    if (valor && !lista.some(([v]) => v === valor)) lista.push([valor, valor]);
    control = html`<select ${comunes}>${lista.map(([v, t]) => html`<option value="${v}" ${v === (valor ?? '') ? html`selected` : ''}>${t}</option>`)}</select>`;
  } else if (tipo === 'area') control = html`<textarea ${comunes} maxlength="5000" placeholder="${ph}">${valor}</textarea>`;
  else control = html`<input ${comunes} type="${tipo}" value="${valor}" maxlength="200" placeholder="${ph}" ${extra}>`;
  return html`<div class="campo ${ancho ? 'ancho' : ''}"><label for="${id}">${et}${req ? '' : html` <i>(opcional)</i>`}</label>${control}
    ${ayuda ? html`<p class="ayuda" id="${id}-ayuda">${ayuda}</p>` : ''}<p class="fallo" id="${id}-error"></p></div>`;
}

export const valores = (form) => Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
