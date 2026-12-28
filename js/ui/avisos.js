import { html, pintar } from '../lib/html.js';
import { icono } from './iconos.js';

/** Mensaje breve al pie. Usa popover para verse también por encima de las ventanas. */
export function avisar(texto, tipo = 'ok') {
  const caja = document.getElementById('avisos');
  const nodo = document.createElement('p');
  nodo.className = `aviso ${tipo}`;
  nodo.textContent = texto;
  caja.replaceChildren(nodo);
  if (caja.showPopover) {
    caja.popover = 'manual';
    if (caja.matches(':popover-open')) caja.hidePopover();
    caja.showPopover();
  }
  setTimeout(() => { nodo.remove(); if (!caja.children.length && caja.matches(':popover-open')) caja.hidePopover(); }, tipo === 'error' ? 8000 : 4000);
}
export const avisarError = (e) => avisar(e.message, 'error');

/**
 * Abre una ventana. Los botones con data-valor la cierran devolviendo ese valor.
 * alAbrir(dialogo, cerrar) permite enganchar formularios. Escape o la cruz devuelven null.
 */
export function ventana({ titulo, contenido, alAbrir }) {
  return new Promise((resolver) => {
    const d = document.createElement('dialog');
    d.className = 'ventana';
    d.setAttribute('aria-labelledby', 'ventana-titulo');
    pintar(d, html`<button type="button" class="boton icono cerrar" data-valor="" aria-label="Cerrar">${icono('cerrar')}</button><h2 id="ventana-titulo">${titulo}</h2>${contenido}`);
    let resultado = null;
    const cerrar = (v) => { resultado = v || null; d.close(); };
    const alNavegar = () => d.close();
    d.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-valor]');
      if (b) cerrar(b.dataset.valor);
    });
    d.addEventListener('close', () => { window.removeEventListener('hashchange', alNavegar); d.remove(); resolver(resultado); });
    window.addEventListener('hashchange', alNavegar);
    document.body.append(d);
    d.showModal();
    alAbrir?.(d, cerrar);
  });
}

/** Pregunta con opciones [{ valor, texto, clase }]. Devuelve el valor elegido o null. */
export const preguntar = (titulo, texto, opciones) => ventana({
  titulo,
  contenido: html`<p>${texto}</p><div class="acciones"><button type="button" class="boton texto" data-valor="">Cancelar</button>
    ${opciones.map((o) => html`<button type="button" class="boton ${o.clase ?? 'principal'}" data-valor="${o.valor}">${o.texto}</button>`)}</div>`,
});

/** Evita el doble envío: deshabilita el botón mientras dura la tarea y muestra el error si falla. */
export async function conEspera(boton, tarea, texto = 'Guardando…') {
  if (boton.disabled) return;
  const previo = boton.innerHTML;
  boton.disabled = true;
  boton.textContent = texto;
  try { return await tarea(); } catch (e) { avisarError(e); } finally { boton.disabled = false; boton.innerHTML = previo; }
}
