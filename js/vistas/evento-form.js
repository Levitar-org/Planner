import { html, pintar } from '../lib/html.js';
import { hora, fechaLarga } from '../lib/fechas.js';
import { leerImporte, numero, dinero } from '../lib/formato.js';
import { validarEvento, validarCliente, mostrarErrores } from '../lib/validacion.js';
import { claveBorrador, leerBorrador, guardarBorrador, quitarBorrador } from '../lib/borradores.js';
import { estado, evento, cliente, enFecha, clienteParecido, guardarEvento, recargar } from '../datos/store.js';
import { CAMPOS, ESTADOS, ESTADOS_PRESUPUESTO, ESPACIOS, TIPOS, saldo } from '../dominio.js';
import { campo, valores, vacio } from '../ui/piezas.js';
import { preguntar, avisar, conEspera } from '../ui/avisos.js';
import { icono } from '../ui/iconos.js';

const lista = (obj) => Object.entries(obj);
const c = (n, mas) => ({ n, et: CAMPOS[n], ...mas });
const DINERO = { extra: html`inputmode="decimal" autocomplete="off"`, ph: '0' };
const SECCIONES = [
  ['Información general', [c('nombre', { req: true, ancho: true, ph: 'Por ejemplo, Boda de Ana y Luis' }), c('fecha', { req: true, tipo: 'date' }),
    c('tipo', { req: true, opciones: [['', 'Elegir…'], ...TIPOS.map((t) => [t, t])] }), c('hora_inicio', { tipo: 'time' }), c('hora_fin', { tipo: 'time' })]],
  ['Cliente', 'cliente'],
  ['Ubicación', [c('salon'), c('espacio', { opciones: [['', 'Sin definir'], ...lista(ESPACIOS)] }), c('direccion', { ancho: true })]],
  ['Decoración', [c('tematica'), c('estilo'), c('colores', { ancho: true }), ...['flores', 'iluminacion', 'elementos', 'observaciones'].map((n) => c(n, { tipo: 'area', ancho: true }))]],
  ['Presupuesto', [c('presupuesto_total', DINERO), c('sena', DINERO), c('estado_presupuesto', { req: true, opciones: lista(ESTADOS_PRESUPUESTO) })]],
  ['Seguimiento', [c('estado', { req: true, opciones: lista(ESTADOS) }), c('proxima_reunion', { tipo: 'datetime-local' }), c('notas', { tipo: 'area', ancho: true })]],
];

function iniciales(e, consulta) {
  const cli = cliente(e?.cliente_id ?? consulta.get('cliente'));
  const v = { estado: 'pendiente', estado_presupuesto: 'sin_enviar', ...e };
  if (!e && /^\d{4}-\d{2}-\d{2}$/.test(consulta.get('fecha') ?? '')) v.fecha = consulta.get('fecha');
  return {
    ...v,
    hora_inicio: hora(v.hora_inicio), hora_fin: hora(v.hora_fin), proxima_reunion: v.proxima_reunion?.slice(0, 16),
    presupuesto_total: e ? numero(e.presupuesto_total) : '', sena: e ? numero(e.sena) : '',
    cliente_id: cli?.id ?? '', cliente_nombre: cli?.nombre, cliente_telefono: cli?.telefono, cliente_email: cli?.email,
  };
}

export function formEvento(cont, { id, consulta }) {
  const previo = id && evento(id);
  if (id && (!previo || previo.estado === 'bloqueado')) {
    pintar(cont, vacio('Este evento no existe o fue eliminado.', html`<a class="boton" href="#/eventos">Ver eventos</a>`));
    return;
  }
  const clave = claveBorrador(id);
  const volver = id ? `#/eventos/${id}` : '#/eventos';
  let v = iniciales(previo, consulta);
  let version = previo?.version;
  const borrador = leerBorrador(clave);
  if (borrador) {
    const pedidos = v;
    v = { ...v, ...borrador.valores };
    version = borrador.version;
    // Si se llegó desde otra fecha u otro cliente, manda lo que se acaba de elegir.
    if (!id && borrador.origen !== location.hash) {
      if (consulta.get('fecha')) v.fecha = pedidos.fecha;
      if (consulta.get('cliente')) for (const k of Object.keys(pedidos)) if (k.startsWith('cliente_')) v[k] = pedidos[k];
    }
    if (v.cliente_id && !cliente(v.cliente_id)) v.cliente_id = '';
  }

  const seccionCliente = () => html`<div class="rejilla">
    ${campo({ n: 'cliente_id', et: 'Ficha del cliente', req: true, ancho: true, valor: v.cliente_id, opciones: [['', 'Cliente nuevo'], ...estado.clientes.map((x) => [x.id, x.nombre])], ayuda: 'Elegí a alguien ya registrado o completá los datos para crear su ficha.' })}
    ${campo({ n: 'cliente_nombre', et: 'Nombre completo', req: true, ancho: true, valor: v.cliente_nombre, extra: html`autocomplete="off"` })}
    ${campo({ n: 'cliente_telefono', et: 'Teléfono', tipo: 'tel', valor: v.cliente_telefono, extra: html`autocomplete="off"` })}
    ${campo({ n: 'cliente_email', et: 'Email', tipo: 'email', valor: v.cliente_email, extra: html`autocomplete="off"` })}</div>`;

  pintar(cont, html`
    <a class="volver" href="${volver}">${icono('izquierda', 18)}${id ? 'Volver al evento' : 'Eventos'}</a>
    <header class="encabezado"><div><h1>${id ? 'Editar evento' : 'Nuevo evento'}</h1><p>${id ? previo.nombre : 'Con el nombre, la fecha, el tipo y el cliente ya podés guardarlo. El resto se completa después.'}</p></div></header>
    <form class="form-evento" novalidate>
      ${borrador ? html`<div class="nota-aviso"><span>Recuperamos los cambios que no habías guardado.</span><button class="boton texto" type="button" id="descartar">Descartarlos</button></div>` : ''}
      ${SECCIONES.map(([titulo, campos]) => html`<fieldset class="panel"><legend>${titulo}</legend>
        ${campos === 'cliente' ? seccionCliente() : html`<div class="rejilla">${campos.map((x) => campo({ ...x, valor: v[x.n] ?? '' }))}
          ${titulo === 'Presupuesto' ? html`<div class="campo"><span>Saldo pendiente</span><output id="saldo" style="font-size:1.6rem"></output></div>` : ''}</div>`}
        ${titulo === 'Información general' ? html`<p class="nota-aviso" id="ocupada" role="status" style="margin-top:1.25rem" hidden></p>` : ''}</fieldset>`)}
      <div class="guardar"><a class="boton" href="${volver}" id="cancelar">Cancelar</a><button class="boton principal">Guardar evento</button></div>
    </form>`);

  const form = cont.querySelector('form');
  const otrosEnFecha = () => (form.estado.value === 'cancelado' ? [] : enFecha(form.fecha.value).filter((e) => e.id !== id));
  const refrescarAyudas = () => {
    const total = leerImporte(form.presupuesto_total.value);
    const sena = leerImporte(form.sena.value);
    form.querySelector('#saldo').textContent = Number.isNaN(total - sena) || sena > total ? '—' : dinero(saldo({ presupuesto_total: total, sena, estado_presupuesto: form.estado_presupuesto.value }));
    const otros = otrosEnFecha();
    const aviso = form.querySelector('#ocupada');
    aviso.hidden = !otros.length;
    aviso.textContent = otros.length ? describirOcupacion(otros) : '';
  };
  let demora;
  let terminado = false;
  const guardarAhora = () => { clearTimeout(demora); demora = null; if (!terminado) guardarBorrador(clave, { valores: valores(form), version, origen: location.hash }); };
  const alEscribir = () => { refrescarAyudas(); clearTimeout(demora); demora = setTimeout(guardarAhora, 250); };
  const olvidar = () => { terminado = true; clearTimeout(demora); quitarBorrador(clave); };

  form.addEventListener('input', alEscribir);
  form.cliente_id.addEventListener('change', () => {
    const x = cliente(form.cliente_id.value);
    form.cliente_nombre.value = x?.nombre ?? '';
    form.cliente_telefono.value = x?.telefono ?? '';
    form.cliente_email.value = x?.email ?? '';
  });
  form.querySelector('#descartar')?.addEventListener('click', () => { olvidar(); formEvento(renovar(cont), { id, consulta }); });
  form.querySelector('#cancelar').addEventListener('click', olvidar);
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    conEspera(form.querySelector('.guardar .principal'), enviar);
  });
  refrescarAyudas();

  async function enviar() {
    const d = valores(form);
    const datosCliente = { id: d.cliente_id || null, nombre: d.cliente_nombre, telefono: d.cliente_telefono || null, email: d.cliente_email || null };
    const errCliente = Object.fromEntries(lista(validarCliente(datosCliente)).map(([k, t]) => [`cliente_${k}`, t]));
    if (!mostrarErrores(form, { ...validarEvento(d), ...errCliente })) { avisar('Revisá los campos marcados para poder guardar.', 'error'); return; }

    // Trae lo último para detectar fechas ocupadas o clientes cargados desde otro dispositivo.
    await recargar().catch(() => {});
    const otros = otrosEnFecha();
    const cambioFecha = !previo || previo.fecha !== d.fecha || previo.estado === 'cancelado';
    if (otros.length && cambioFecha && !await preguntar('Esa fecha ya está ocupada', `${describirOcupacion(otros)} ¿Querés guardar este evento igual?`, [{ valor: 'si', texto: 'Guardar igual' }])) { form.fecha.focus(); return; }

    let clienteAGuardar = datosCliente;
    let clienteId = datosCliente.id;
    const original = cliente(clienteId);
    const parecido = clienteParecido(datosCliente);
    if (original && ['nombre', 'telefono', 'email'].every((k) => (original[k] ?? null) === datosCliente[k])) clienteAGuardar = null;
    else if (parecido && (parecido.seguro || !clienteId)) {
      const r = await preguntar('Este cliente ya tiene una ficha', `${parecido.cliente.nombre} ya está en tu lista${parecido.seguro ? ' con el mismo teléfono o email' : ''}. ¿Asociamos el evento a esa ficha?`,
        [...(parecido.seguro ? [] : [{ valor: 'nuevo', texto: 'Es otra persona', clase: '' }]), { valor: 'usar', texto: 'Usar esa ficha' }]);
      if (!r) return;
      if (r === 'usar') { clienteAGuardar = null; clienteId = parecido.cliente.id; }
    }

    const fila = { id: id ?? null, version, cliente_id: clienteId };
    for (const [, campos] of SECCIONES) if (campos !== 'cliente') for (const { n } of campos) fila[n] = d[n] || null;
    fila.presupuesto_total = leerImporte(d.presupuesto_total);
    fila.sena = leerImporte(d.sena);
    await intentar(fila, clienteAGuardar);
  }

  async function intentar(fila, clienteAGuardar) {
    try {
      const guardado = await guardarEvento(fila, clienteAGuardar);
      olvidar();
      avisar(id ? 'Cambios guardados.' : 'Evento registrado.');
      if (form.isConnected) location.hash = `#/eventos/${guardado}`;
    } catch (e) {
      if (e.codigo !== 'CONFLICTO') throw e;
      await recargar();
      const actual = evento(id);
      const r = await preguntar('El evento cambió en otro dispositivo', 'Alguien guardó cambios en este evento mientras lo editabas. Podés reemplazarlos con los tuyos o ver la versión actual.',
        [{ valor: 'ver', texto: 'Descartar los míos y ver la actual', clase: '' }, { valor: 'pisar', texto: 'Reemplazar con los míos' }]);
      if (r === 'ver') { olvidar(); location.hash = volver; }
      if (r === 'pisar' && actual) { version = actual.version; await intentar({ ...fila, version }, clienteAGuardar); }
    }
  }
}

const describirOcupacion = (otros) => {
  const bloqueo = otros.find((e) => e.estado === 'bloqueado');
  const eventos = otros.filter((e) => e.estado !== 'bloqueado').map((e) => `«${e.nombre}» (${ESTADOS[e.estado].toLowerCase()})`);
  return [`El ${fechaLarga(otros[0].fecha)}`, eventos.length ? `ya tenés ${eventos.join(' y ')}` : '', bloqueo ? `${eventos.length ? 'y además ' : ''}está bloqueado: ${bloqueo.nombre}` : ''].filter(Boolean).join(' ') + '.';
};
function renovar(cont) { const n = cont.cloneNode(false); cont.replaceWith(n); return n; }
