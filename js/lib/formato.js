import { CONFIG } from '../config.js';

const DINERO = new Intl.NumberFormat(CONFIG.IDIOMA, { style: 'currency', currency: CONFIG.MONEDA, minimumFractionDigits: 0, maximumFractionDigits: 2 });
const NUMERO = new Intl.NumberFormat(CONFIG.IDIOMA, { maximumFractionDigits: 2 });
export const dinero = (n) => DINERO.format(Number(n) || 0);
export const numero = (n) => (n === null || n === '' ? '' : NUMERO.format(n));

/** Lee importes escritos a mano: "150.000", "150000", "1.500,50" o "1500.50". Devuelve NaN si no se entiende. */
export function leerImporte(texto) {
  const t = String(texto ?? '').replace(/[\s$]/g, '');
  if (!t) return 0;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(t)) return Number(t.replaceAll('.', '').replace(',', '.'));
  if (/^\d+([.,]\d{1,2})?$/.test(t)) return Number(t.replace(',', '.'));
  return NaN;
}

/** Minúsculas y sin acentos, para buscar y comparar. */
export const normalizar = (s) =>
  (s ?? '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ');
export const soloDigitos = (s) => (s ?? '').replace(/\D/g, '');
export const cuantos = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
