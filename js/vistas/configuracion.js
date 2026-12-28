import { html, pintar } from '../lib/html.js';
import { hoy } from '../lib/fechas.js';
import { estado, fuente, recargar } from '../datos/store.js';
import { traducir } from '../datos/errores.js';
import { borrarBorradores } from '../lib/borradores.js';
import { camposClave, engancharClave } from './acceso.js';
import { avisar, conEspera, preguntar } from '../ui/avisos.js';

export function configuracion(cont) {
  pintar(cont, html`<header class="encabezado"><h1>Configuración</h1></header><div class="pila" style="max-width:720px">
    ${fuente.demo ? html`<section class="panel"><h2>Modo demostración</h2>
        <p>La aplicación todavía no está conectada a una base de datos. Lo que cargues ahora se borra al cerrar esta pestaña.</p>
        <p class="suave" style="margin-top:.6rem">Para conectarla, seguí la guía docs/SUPABASE.md y completá js/config.js.</p>
        <button class="boton" type="button" id="reiniciar" style="margin-top:1.2rem">Restablecer los datos de ejemplo</button></section>`
    : html`<section class="panel"><h2>Tu cuenta</h2><p style="overflow-wrap:anywhere">${estado.usuario.email}</p>
        <button class="boton" type="button" id="salir" style="margin-top:1.2rem">Cerrar sesión</button></section>
      <section class="panel"><h2>Cambiar contraseña</h2><form class="pila" novalidate>${camposClave()}<div><button class="boton principal">Guardar contraseña</button></div></form></section>`}
    <section class="panel"><h2>Copia de tus datos</h2>
      <p>Descargá un archivo con todos tus clientes y eventos para conservarlo como respaldo.</p>
      <button class="boton" type="button" id="copia" style="margin-top:1.2rem">Descargar copia</button></section></div>`);

  cont.querySelector('#copia').addEventListener('click', (ev) => conEspera(ev.currentTarget, async () => {
    await recargar();
    const url = URL.createObjectURL(new Blob([JSON.stringify({ generado: new Date().toISOString(), clientes: estado.clientes, eventos: estado.eventos }, null, 2)], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `event-planner-${hoy()}.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }, 'Preparando…'));
  cont.querySelector('#reiniciar')?.addEventListener('click', (ev) => conEspera(ev.currentTarget, async () => {
    await fuente.reiniciar();
    borrarBorradores();
    await recargar();
    avisar('Datos de ejemplo restablecidos.');
  }));
  const form = cont.querySelector('form');
  if (form) engancharClave(form, fuente);
  cont.querySelector('#salir')?.addEventListener('click', async (ev) => {
    const boton = ev.currentTarget;
    if (!await preguntar('¿Cerrar sesión?', 'Si tenés un evento a medio cargar, sus cambios sin guardar se van a descartar en este dispositivo.', [{ valor: 'si', texto: 'Cerrar sesión' }])) return;
    conEspera(boton, async () => {
      try { await fuente.salir(); } catch (e) { throw traducir(e); }
      borrarBorradores();
      history.replaceState(null, '', '#/');
    }, 'Cerrando…');
  });
}
