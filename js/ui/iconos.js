import { html } from '../lib/html.js';

const TRAZOS = {
  inicio: 'M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z',
  calendario: 'M4 6.5h16V20H4zM4 10.5h16M8 4v4M16 4v4',
  eventos: 'M9 7h11M9 12h11M9 17h11M4.500 7h.01M4.500 12h.01M4.500 17h.01',
  clientes: 'M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20c0-3.500 2.500-5.500 6-5.500s6 2 6 5.500M16 5a3.300 3.300 0 0 1 0 6.200M17.500 14.800c2.200.6 3.500 2.400 3.500 5.200',
  configuracion: 'M4 7.500h9M17 7.500h3M4 16.500h3M11 16.500h9M15 9.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9 18.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  izquierda: 'm14.500 6-6 6 6 6',
  derecha: 'm9.500 6 6 6-6 6',
  cerrar: 'm6 6 12 12M18 6 6 18',
  mas: 'M12 5v14M5 12h14',
};
export const icono = (nombre, t = 22) => html`<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${TRAZOS[nombre]}"/></svg>`;
