// Borradores de formularios: lo escrito sobrevive a recargar la página o cerrar el navegador.
import { estado } from '../datos/store.js';

const PREFIJO = 'planner-borrador:';
/** Cada cuenta tiene sus propios borradores, aunque compartan dispositivo. */
export const claveBorrador = (eventoId) => `${estado.usuario.id}:${eventoId ?? 'nuevo'}`;
export const leerBorrador = (clave) => { try { return JSON.parse(localStorage.getItem(PREFIJO + clave)); } catch { return null; } };
export const guardarBorrador = (clave, datos) => { try { localStorage.setItem(PREFIJO + clave, JSON.stringify(datos)); } catch { /* almacenamiento lleno o bloqueado */ } };
export const quitarBorrador = (clave) => localStorage.removeItem(PREFIJO + clave);
export const borrarBorradores = () => Object.keys(localStorage).filter((k) => k.startsWith(PREFIJO)).forEach((k) => localStorage.removeItem(k));
