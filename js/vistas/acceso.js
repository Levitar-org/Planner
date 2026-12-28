import { html, pintar } from '../lib/html.js';
import { marca, campo, valores } from '../ui/piezas.js';
import { avisar, conEspera } from '../ui/avisos.js';
import { emailValido, mostrarErrores } from '../lib/validacion.js';

const pantalla = (app, titulo, cuerpo) => pintar(app, html`<main class="acceso"><div>${marca()}
  <div class="panel"><h2>${titulo}</h2>${cuerpo}</div><p class="firma">Cada detalle cuenta</p></div></main>`);

export function vistaAcceso(app, fuente) {
  pantalla(app, 'Ingresá a tu agenda', html`<form novalidate>
    ${campo({ n: 'email', et: 'Email', tipo: 'email', req: true, extra: html`autocomplete="username"` })}
    ${campo({ n: 'clave', et: 'Contraseña', tipo: 'password', req: true, extra: html`autocomplete="current-password"` })}
    <button class="boton principal">Ingresar</button>
    <button class="boton texto" type="button" id="olvido">Olvidé mi contraseña</button></form>`);
  const form = app.querySelector('form');
  const errorEmail = (v) => (emailValido(v.email) ? '' : 'Escribí tu email completo.');
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const v = valores(form);
    const clave = form.clave.value; // sin recortar espacios
    if (!mostrarErrores(form, { email: errorEmail(v), clave: clave ? '' : 'Escribí tu contraseña.' })) return;
    conEspera(form.querySelector('.principal'), () => fuente.ingresar(v.email, clave), 'Ingresando…');
  });
  form.querySelector('#olvido').addEventListener('click', (ev) => {
    const v = valores(form);
    if (!mostrarErrores(form, { email: errorEmail(v) })) return;
    conEspera(ev.currentTarget, async () => {
      await fuente.recuperar(v.email);
      avisar('Si el email está registrado, vas a recibir un enlace para elegir una contraseña nueva. Abrilo en este mismo navegador.');
    }, 'Enviando…');
  });
}

export const camposClave = () => html`
  ${campo({ n: 'nueva', et: 'Contraseña nueva', tipo: 'password', req: true, ayuda: 'Al menos 8 caracteres.', extra: html`autocomplete="new-password"` })}
  ${campo({ n: 'repetida', et: 'Repetir contraseña', tipo: 'password', req: true, extra: html`autocomplete="new-password"` })}`;

export function engancharClave(form, fuente, alListo) {
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const nueva = form.nueva.value;
    if (!mostrarErrores(form, {
      nueva: nueva.length < 8 ? 'Usá al menos 8 caracteres.' : '',
      repetida: nueva !== form.repetida.value ? 'Las contraseñas no coinciden.' : '',
    })) return;
    conEspera(form.querySelector('.principal'), async () => {
      await fuente.cambiarClave(nueva);
      form.reset();
      avisar('Contraseña actualizada.');
      alListo?.();
    });
  });
}

export function vistaClaveNueva(app, fuente, alListo) {
  pantalla(app, 'Elegí una contraseña nueva', html`<form novalidate>${camposClave()}<button class="boton principal">Guardar contraseña</button></form>`);
  engancharClave(app.querySelector('form'), fuente, alListo);
}
