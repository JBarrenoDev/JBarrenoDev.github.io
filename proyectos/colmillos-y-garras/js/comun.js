import { CONFIG } from './config.js';

/** Carpeta raíz de la web (funciona igual en la raíz del dominio o en una subcarpeta). */
const RAIZ = new URL('../', import.meta.url);

/** Escapa texto para meterlo en HTML sin riesgo de XSS. */
export function esc(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/** Ruta de una foto: las de img/ son relativas a la raíz; las subidas ya son URL completas. */
export function urlImagen(ruta) {
  if (!ruta) return '';
  if (/^(https?:|data:|blob:)/.test(ruta)) return ruta;
  return new URL(ruta, RAIZ).href;
}

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio',
  'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

/** "2026-10-20" → "Octubre 2026" */
export function mesAnio(fecha) {
  const [a, m] = String(fecha).split('-');
  return `${MESES[Number(m) - 1] ?? ''} ${a}`;
}

/** "2026-10-20" → "20/10/2026" */
export function fechaCorta(fecha) {
  const [a, m, d] = String(fecha).split('-');
  return `${d}/${m}/${a}`;
}

/** Enlace de WhatsApp con un mensaje ya escrito. */
export function enlaceWhatsapp(mensaje, telefono = CONFIG.telefonoWhatsapp) {
  return `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje ?? '')}`;
}

/** Ordena como el blog: lo más reciente primero. */
export function ordenar(entradas) {
  return [...entradas].sort((a, b) => (b.fecha.localeCompare(a.fecha)) || (b.id > a.id ? 1 : -1));
}

/** HTML de una entrada del blog, igual que lo pintaba la vista PHP. */
export function htmlEntrada(entrada, esPrimera) {
  const fotos = [['imagen', 'imagen_alt'], ['imagen2', 'imagen2_alt']].filter(([c]) => entrada[c]);
  const etiquetas = String(entrada.etiquetas ?? '').split(',').map((t) => t.trim()).filter(Boolean);
  const parrafos = String(entrada.texto).split(/\n\s*\n/).map((p) => esc(p.trim()).replace(/\n/g, '<br>'));
  const wa = urlImagen('img/whatsapp.png');

  return `
    <article class="post${fotos.length ? '' : ' sin-foto'}">
      ${fotos.length ? `<div class="media">${fotos.map(([c, alt]) => `
        <button type="button" data-zoom="${esc(urlImagen(entrada[c]))}"><img src="${esc(urlImagen(entrada[c]))}" alt="${esc(entrada[alt])}" loading="lazy"></button>`).join('')}
      </div>` : ''}
      <div class="post-body">
        <div class="post-tags">
          ${esPrimera ? '<span class="nuevo">Nuevo</span>' : ''}
          <time datetime="${esc(String(entrada.fecha).slice(0, 7))}">${esc(mesAnio(entrada.fecha))}</time>
        </div>
        <h3>${esc(entrada.titulo)}</h3>
        ${parrafos.map((p) => `<p>${p}</p>`).join('')}
        ${etiquetas.length ? `<ul>${etiquetas.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
        ${entrada.boton_texto ? `
        <div class="acciones">
          <a class="btn btn-wa" href="${esc(enlaceWhatsapp(entrada.boton_mensaje))}" target="_blank" rel="noopener"><img class="rs" src="${wa}" alt="">${esc(entrada.boton_texto)}</a>
        </div>` : ''}
        ${entrada.imagen && entrada.imagen2 ? '<p class="zoom-hint">Toca las fotos para verlas en grande.</p>' : ''}
      </div>
    </article>`;
}

/**
 * Reduce una foto antes de subirla (las del móvil pesan mucho).
 * Devuelve un Blob JPEG o WEBP como mucho de `lado` píxeles en el lado largo.
 */
export async function reducirFoto(fichero, lado = 1600, calidad = 0.85) {
  const bitmap = await createImageBitmap(fichero);
  const escala = Math.min(1, lado / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * escala);
  canvas.height = Math.round(bitmap.height * escala);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const tipo = fichero.type === 'image/png' ? 'image/webp' : 'image/jpeg';
  return new Promise((ok, mal) => canvas.toBlob((b) => (b ? ok(b) : mal(new Error('No se pudo procesar la foto.'))), tipo, calidad));
}
