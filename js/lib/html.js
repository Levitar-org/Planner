// Plantillas HTML seguras: todo valor interpolado se escapa, salvo que venga de otro html``.
class Seguro {
  constructor(texto) { this.texto = texto; }
  toString() { return this.texto; }
}
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const valor = (v) => {
  if (v === null || v === undefined || v === false || v === true) return '';
  if (v instanceof Seguro) return v.texto;
  if (Array.isArray(v)) return v.map(valor).join('');
  return String(v).replace(/[&<>"']/g, (c) => ESCAPES[c]);
};
export const html = (partes, ...valores) =>
  new Seguro(partes.reduce((acc, p, i) => acc + valor(valores[i - 1]) + p));
export const pintar = (nodo, contenido) => { nodo.innerHTML = valor(contenido); };
