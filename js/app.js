// Arranque, navegación y sesión.
import { html, pintar } from './lib/html.js';
import { icono } from './ui/iconos.js';
import { marca } from './ui/piezas.js';
import { avisarError } from './ui/avisos.js';
import { estado, elegirFuente, recargar, suscribir, vaciar, refrescarSiHaceFalta } from './datos/store.js';
import { traducir } from './datos/errores.js';
import { vistaAcceso, vistaClaveNueva } from './vistas/acceso.js';
import { dashboard } from './vistas/dashboard.js';
import { calendario } from './vistas/calendario.js';
import { listaEventos } from './vistas/eventos.js';
import { fichaEvento } from './vistas/evento-ficha.js';
import { formEvento } from './vistas/evento-form.js';
import { listaClientes, fichaCliente } from './vistas/clientes.js';
import { configuracion } from './vistas/configuracion.js';

const app = document.getElementById('app');
const MENU = [
  ['', 'Dashboard', 'inicio'], ['calendario', 'Calendario', 'calendario'], ['eventos', 'Eventos', 'eventos'],
  ['clientes', 'Clientes', 'clientes'], ['configuracion', 'Configuración', 'configuracion'],
];
// fija: no se vuelve a dibujar cuando llegan datos nuevos (para no pisar lo que se está escribiendo).
const RUTAS = [
  [/^$/, dashboard, 'Dashboard'],
  [/^calendario$/, calendario, 'Calendario'],
  [/^eventos$/, listaEventos, 'Eventos'],
  [/^eventos\/nuevo$/, formEvento, 'Nuevo evento', { fija: true }],
  [/^eventos\/([\w-]+)\/editar$/, formEvento, 'Editar evento', { fija: true }],
  [/^eventos\/([\w-]+)$/, fichaEvento, 'Evento'],
  [/^clientes$/, listaClientes, 'Clientes'],
  [/^clientes\/([\w-]+)$/, fichaCliente, 'Cliente'],
  [/^configuracion$/, configuracion, 'Configuración', { fija: true }],
];
let fuente;
let recuperando = false;
let rutaActual = null;

function dibujarMarco() {
  pintar(app, html`<div class="marco">
    <aside class="lateral">${marca()}
      <nav class="menu" aria-label="Principal">${MENU.map(([r, t, i]) => html`<a href="#/${r}" data-ruta="${r}">${icono(i)}<span>${t}</span></a>`)}</nav>
      <p class="firma">Cada detalle cuenta</p>
    </aside>
    <div class="contenido">
      ${fuente.demo ? html`<p class="demo">Modo demostración: los datos son de ejemplo y se borran al cerrar esta pestaña.</p>` : ''}
      <main class="vista" id="vista" tabindex="-1"></main>
    </div></div>`);
}

function navegar({ porDatos = false } = {}) {
  if (!estado.usuario || !estado.cargado || recuperando) return;
  if (!document.getElementById('vista')) dibujarMarco();
  const [ruta, consulta = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const hallada = RUTAS.find(([patron]) => patron.test(ruta));
  if (!hallada) { location.replace('#/'); return; }
  const [patron, vista, titulo, opciones = {}] = hallada;
  if (porDatos && opciones.fija && document.getElementById('vista').hasChildNodes()) return;
  // Contenedor nuevo en cada dibujo: así no quedan eventos de la vista anterior.
  const previa = document.getElementById('vista');
  const cont = previa.cloneNode(false);
  previa.replaceWith(cont);
  document.title = `${titulo} · Rosana Eventos`;
  const seccion = ruta.split('/')[0];
  for (const a of document.querySelectorAll('.menu a')) {
    if (a.dataset.ruta === seccion) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  vista(cont, { id: ruta.match(patron)[1], consulta: new URLSearchParams(consulta) });
  if (!porDatos && rutaActual !== null && rutaActual !== ruta) { window.scrollTo(0, 0); cont.focus({ preventScroll: true }); }
  rutaActual = ruta;
}

function mostrarFalla(e, reintentar) {
  pintar(app, html`<div class="acceso"><div class="panel vacio">${marca()}<p role="alert">${e.message}</p>
    <button class="boton principal" type="button">Volver a intentar</button></div></div>`);
  app.querySelector('button').onclick = reintentar;
}
const mostrarCarga = () => pintar(app, html`<p class="cargando" role="status">Preparando tu agenda…</p>`);

async function entrar(usuario) {
  estado.usuario = usuario;
  mostrarCarga();
  try { await recargar(); } catch (e) {
    if (estado.usuario !== usuario) return;
    if (e.codigo === 'SESION') { vaciar(); vistaAcceso(app, fuente); avisarError(e); } else mostrarFalla(e, () => entrar(usuario));
  }
}

function alCambiarSesion(usuario, evento) {
  if (evento === 'PASSWORD_RECOVERY') {
    recuperando = true;
    vistaClaveNueva(app, fuente, () => { recuperando = false; entrar(usuario); });
    return;
  }
  if (recuperando) return;
  if (!usuario) {
    if (estado.usuario || evento === 'SIGNED_OUT') { vaciar(); vistaAcceso(app, fuente); }
    return;
  }
  if (estado.usuario?.id !== usuario.id) { vaciar(); entrar(usuario); }
}

async function iniciar() {
  mostrarCarga();
  try {
    fuente ??= await elegirFuente();
    const usuario = await fuente.iniciar(alCambiarSesion);
    if (recuperando) return;
    if (!usuario) vistaAcceso(app, fuente);
    else if (!estado.usuario) await entrar(usuario);
  } catch (e) { mostrarFalla(traducir(e), () => location.reload()); }
}

suscribir(() => navegar({ porDatos: true }));
window.addEventListener('hashchange', () => navegar());
window.addEventListener('focus', refrescarSiHaceFalta);
window.addEventListener('online', refrescarSiHaceFalta);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refrescarSiHaceFalta(); });
iniciar();
