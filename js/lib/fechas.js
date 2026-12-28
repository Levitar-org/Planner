// Las fechas se manejan como texto 'AAAA-MM-DD' para evitar corrimientos por zona horaria.
import { CONFIG } from '../config.js';

const dos = (n) => String(n).padStart(2, '0');
const fmt = (opciones) => new Intl.DateTimeFormat(CONFIG.IDIOMA, opciones);
const LARGO = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const MES = fmt({ month: 'long' });
const MES_CORTO = fmt({ month: 'short' });
const MOMENTO = fmt({ day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });

export const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
export const iso = (a, m, d) => `${String(a).padStart(4, '0')}-${dos(m)}-${dos(d)}`;
export const aFecha = (s) => { const [a, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(a, m - 1, d); };
export const deFecha = (f) => iso(f.getFullYear(), f.getMonth() + 1, f.getDate());
export const hoy = () => deFecha(new Date());
export const sumarDias = (s, n) => { const f = aFecha(s); f.setDate(f.getDate() + n); return deFecha(f); };
export const diasEntre = (a, b) => Math.round((aFecha(b) - aFecha(a)) / 864e5);
export const diasDelMes = (a, m) => new Date(a, m, 0).getDate();
/** Casilleros vacíos antes del día 1, con la semana empezando en lunes. */
export const huecosDelMes = (a, m) => (new Date(a, m - 1, 1).getDay() + 6) % 7;

export const fechaLarga = (s) => LARGO.format(aFecha(s));
export const nombreMes = (m) => MES.format(new Date(2024, m - 1, 1));
export const mesCorto = (s) => MES_CORTO.format(aFecha(s)).replace('.', '');
export const momento = (s) => MOMENTO.format(new Date(s));
export const hora = (s) => (s ? s.slice(0, 5) : '');
export const horario = (e) =>
  e.hora_inicio ? `${hora(e.hora_inicio)}${e.hora_fin ? ` a ${hora(e.hora_fin)}` : ''} h` : '';
