import { leerImporte, soloDigitos } from './formato.js';

export const emailValido = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);

export function validarCliente(c) {
  const e = {};
  if (!c.nombre) e.nombre = 'Escribí el nombre del cliente.';
  if (c.telefono && soloDigitos(c.telefono).length < 6) e.telefono = 'El teléfono parece incompleto.';
  if (c.email && !emailValido(c.email)) e.email = 'Revisá el email: debe ser como nombre@correo.com.';
  return e;
}

export function validarEvento(v) {
  const e = {};
  if (!v.nombre) e.nombre = 'Escribí un nombre para el evento.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v.fecha)) e.fecha = 'Elegí la fecha del evento.';
  else if (v.fecha < '2000-01-01' || v.fecha > '2100-12-31') e.fecha = 'Revisá el año de la fecha.';
  if (v.hora_fin && !v.hora_inicio) e.hora_inicio = 'Indicá también la hora de inicio.';
  if (!v.tipo) e.tipo = 'Elegí el tipo de celebración.';
  const total = leerImporte(v.presupuesto_total);
  const sena = leerImporte(v.sena);
  if (Number.isNaN(total) || total > 9999999999) e.presupuesto_total = 'Escribí un importe válido, por ejemplo 150.000.';
  if (Number.isNaN(sena) || sena > 9999999999) e.sena = 'Escribí un importe válido, por ejemplo 50.000.';
  else if (!e.presupuesto_total && sena > total) e.sena = 'La seña no puede superar el presupuesto total.';
  return e;
}

/** Muestra los errores junto a cada campo y lleva el foco al primero. Devuelve true si no hay errores. */
export function mostrarErrores(form, errores) {
  let primero = null;
  for (const control of form.querySelectorAll('.control[name]')) {
    const texto = errores[control.name] ?? '';
    const caja = form.querySelector(`#${control.id}-error`);
    if (caja) caja.textContent = texto;
    if (texto) { control.setAttribute('aria-invalid', 'true'); primero ??= control; } else control.removeAttribute('aria-invalid');
  }
  primero?.focus();
  return !primero;
}
