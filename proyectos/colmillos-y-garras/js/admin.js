/**
 * Panel privado del blog: login + CRUD de entradas, en una sola página.
 * Rutas con # para que funcione en GitHub Pages sin servidor:
 *   #/            listado
 *   #/nueva       crear
 *   #/editar/ID   editar
 */
import { CONFIG } from './config.js';
import { datos, esDemo, configurado } from './datos.js';
import { esc, urlImagen, fechaCorta } from './comun.js';

const vista = document.getElementById('vista');
const pieSesion = document.getElementById('pie-sesion');
const MAX_BYTES = 15 * 1024 * 1024; // antes de reducirla; la que se sube pesa mucho menos
const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];
const CLAVE_ACTIVIDAD = 'cyg-ultima-actividad';

let usuario = null;
let aviso = null; // mensaje para la siguiente pantalla: { tipo, texto }

// ---------------------------------------------------------------------------
// Arranque y navegación
// ---------------------------------------------------------------------------
document.getElementById('salir').addEventListener('click', async () => {
  await datos.salir();
  usuario = null;
  aviso = { tipo: 'ok', texto: 'Has cerrado la sesión.' };
  irA('#/');
});
document.getElementById('restablecer').addEventListener('click', () => {
  if (!confirm('¿Volver a dejar el blog de la demo como estaba al principio?')) return;
  datos.restablecer();
  aviso = { tipo: 'ok', texto: 'Demo restablecida: el blog vuelve a tener las entradas de partida.' };
  irA('#/');
});
window.addEventListener('hashchange', mostrar);

/** Cambia de pantalla; si ya estamos en esa ruta, la vuelve a pintar. */
function irA(ruta) {
  if (location.hash === ruta || (ruta === '#/' && !location.hash)) mostrar();
  else location.hash = ruta;
}

if (!configurado) {
  vista.innerHTML = `<section class="tarjeta login"><p class="eyebrow">Falta un paso</p><h1>Panel sin conectar</h1>
    <p class="ayuda">Todavía no se ha conectado la base de datos. Rellena <code>supabaseUrl</code> y <code>supabaseAnonKey</code> en <code>js/config.js</code> siguiendo el README.</p></section>`;
} else {
  try { usuario = await datos.sesion(); } catch (e) { console.error(e); }
  vigilarInactividad();
  mostrar();
}

async function mostrar() {
  pintarCabecera();
  if (!usuario) return pantallaLogin();
  if (usuario.esAdmin === false) return pantallaSinPermiso();
  const ruta = location.hash.replace(/^#\/?/, '');
  try {
    if (ruta === 'nueva') return pantallaFormulario(null);
    const editar = ruta.match(/^editar\/(\d+)$/);
    if (editar) {
      const entrada = await datos.buscar(editar[1]);
      if (!entrada) { aviso = { tipo: 'error', texto: 'Esa entrada no existe.' }; return irA('#/'); }
      return pantallaFormulario(entrada);
    }
    return pantallaLista();
  } catch (e) {
    vista.innerHTML = `${htmlAviso({ tipo: 'error', texto: e.message })}<p><a class="btn btn-line" href="#/">Volver</a></p>`;
  }
}

function pintarCabecera() {
  document.querySelectorAll('[data-solo-sesion]').forEach((el) => { el.hidden = !usuario; });
  document.querySelectorAll('[data-solo-demo]').forEach((el) => { el.hidden = !esDemo; });
  pieSesion.hidden = !usuario;
  if (usuario) {
    pieSesion.innerHTML = esDemo
      ? 'Modo demo · los cambios se guardan solo en este navegador'
      : `Sesión iniciada como <b>${esc(usuario.nombre)}</b> · se cierra sola tras ${CONFIG.minutosInactividad} min sin actividad`;
  }
}

function htmlAviso(a) {
  return a ? `<p class="flash flash-${esc(a.tipo)}" role="${a.tipo === 'error' ? 'alert' : 'status'}">${esc(a.texto)}</p>` : '';
}
function tomarAviso() { const a = aviso; aviso = null; return htmlAviso(a); }

// ---------------------------------------------------------------------------
// Login
// ---------------------------------------------------------------------------
function pantallaLogin(error = '') {
  vista.innerHTML = `
    ${tomarAviso()}
    <section class="tarjeta login">
      <p class="eyebrow">${esDemo ? 'Demo de portfolio' : 'Área privada'}</p>
      <h1>Entrar al panel</h1>
      <p class="ayuda">${esDemo
        ? 'Esta es la demo del panel que usa la peluquería para publicar en su blog. Entra sin contraseña y prueba a crear, editar o borrar entradas: los cambios solo se guardan en tu navegador.'
        : 'Desde aquí se publican y se editan las entradas del blog de la web.'}</p>
      ${error ? htmlAviso({ tipo: 'error', texto: error }) : ''}
      <form class="formulario" id="form-login">
        ${esDemo ? '' : `
        <label>Correo
          <input type="text" name="email" inputmode="email" required autofocus autocomplete="username">
        </label>
        <label>Contraseña
          <input type="password" name="password" required autocomplete="current-password">
        </label>`}
        <button class="btn btn-wa" type="submit">${esDemo ? 'Entrar a la demo' : 'Entrar'}</button>
      </form>
    </section>`;
  const form = document.getElementById('form-login');
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const boton = form.querySelector('button');
    boton.disabled = true; boton.textContent = 'Entrando…';
    try {
      usuario = await datos.entrar(form.email?.value.trim(), form.password?.value);
      marcarActividad();
      mostrar();
    } catch (e) {
      pantallaLogin(e.message);
    }
  });
}

function pantallaSinPermiso() {
  vista.innerHTML = `<section class="tarjeta login"><p class="eyebrow">Sin permiso</p><h1>Este usuario no puede editar</h1>
    <p class="ayuda">Has entrado como ${esc(usuario.email)}, pero no está dado de alta como administrador del blog.</p></section>`;
}

// ---------------------------------------------------------------------------
// Listado (READ) y borrado (DELETE)
// ---------------------------------------------------------------------------
async function pantallaLista() {
  const entradas = await datos.entradasTodas();
  vista.innerHTML = `
    ${tomarAviso()}
    <div class="sec-head">
      <div>
        <p class="eyebrow">Hola, ${esc(usuario.nombre)}</p>
        <h1>Entradas del blog</h1>
      </div>
      <a class="btn btn-wa" href="#/nueva">+ Nueva entrada</a>
    </div>
    ${!entradas.length ? '<p class="tarjeta">Todavía no hay entradas. ¡Crea la primera!</p>' : `
    <div class="tabla-caja">
      <table class="tabla">
        <thead><tr><th>Foto</th><th>Título</th><th>Fecha</th><th>Estado</th><th>Autor</th><th><span class="sr">Acciones</span></th></tr></thead>
        <tbody>
        ${entradas.map((e) => `
          <tr>
            <td>${e.imagen ? `<img class="miniatura" src="${esc(urlImagen(e.imagen))}" alt="">` : ''}</td>
            <td><b>${esc(e.titulo)}</b></td>
            <td>${esc(fechaCorta(e.fecha))}</td>
            <td>${e.publicada ? '<span class="estado si">Publicada</span>' : '<span class="estado no">Borrador</span>'}</td>
            <td>${esc(e.autor ?? '—')}</td>
            <td><div class="acciones-fila">
              <a class="mini" href="#/editar/${Number(e.id)}">Editar</a>
              <button class="mini borrar" type="button" data-borrar="${Number(e.id)}">Borrar</button>
            </div></td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>`}`;

  vista.querySelectorAll('[data-borrar]').forEach((b) => b.addEventListener('click', async () => {
    const entrada = entradas.find((e) => e.id === Number(b.dataset.borrar));
    if (!confirm(`¿Seguro que quieres borrar «${entrada.titulo}»?`)) return;
    b.disabled = true;
    try {
      await datos.borrar(entrada.id);
      await Promise.all([datos.borrarFoto(entrada.imagen), datos.borrarFoto(entrada.imagen2)]);
      aviso = { tipo: 'ok', texto: `Entrada «${entrada.titulo}» borrada.` };
    } catch (e) {
      aviso = { tipo: 'error', texto: e.message };
    }
    mostrar();
  }));
}

// ---------------------------------------------------------------------------
// Formulario (CREATE / UPDATE)
// ---------------------------------------------------------------------------
function pantallaFormulario(entrada, errores = {}) {
  const editando = Boolean(entrada?.id);
  const e = entrada ?? {
    fecha: new Date().toLocaleDateString('sv-SE'), publicada: true,
    boton_texto: 'Pide cita', boton_mensaje: 'Hola, quiero pedir cita en Colmillos y Garras',
  };
  const v = (c) => esc(e[c] ?? '');
  const err = (c) => (errores[c] ? `<span class="error">${esc(errores[c])}</span>` : '');

  vista.innerHTML = `
    <div class="sec-head"><div>
      <p class="eyebrow"><a href="#/">← Entradas</a></p>
      <h1>${editando ? 'Editar entrada' : 'Nueva entrada'}</h1>
    </div></div>
    ${Object.keys(errores).length ? htmlAviso({ tipo: 'error', texto: errores._general ?? 'Revisa los campos marcados.' }) : ''}
    <form class="formulario tarjeta" id="form-entrada" novalidate>
      <label>Título *
        <input type="text" name="titulo" maxlength="150" required value="${v('titulo')}">${err('titulo')}
      </label>
      <div class="dos">
        <label>Fecha *
          <input type="date" name="fecha" required value="${v('fecha')}">${err('fecha')}
        </label>
        <label class="check">
          <input type="checkbox" name="publicada" ${e.publicada ? 'checked' : ''}>
          Publicada (si no, se queda como borrador y no sale en la web)
        </label>
      </div>
      <label>Texto *
        <textarea name="texto" rows="6" required>${v('texto')}</textarea>
        <small>Deja una línea en blanco para empezar otro párrafo.</small>${err('texto')}
      </label>
      <label>Etiquetas
        <input type="text" name="etiquetas" maxlength="255" value="${v('etiquetas')}" placeholder="Hecho a mano, Bajo pedido">
        <small>Separadas por comas. Salen como pastillas debajo del texto.</small>
      </label>
      <fieldset>
        <legend>Fotos (JPG, PNG o WEBP)</legend>
        ${[['imagen', 'Foto principal'], ['imagen2', 'Segunda foto (opcional)']].map(([c, nombre]) => `
        <div class="foto">
          ${e[c] ? `<img class="miniatura grande" src="${esc(urlImagen(e[c]))}" alt="">` : ''}
          <div>
            <label>${nombre}
              <input type="file" name="${c}" accept="image/jpeg,image/png,image/webp">${err(c)}
            </label>
            <label>Descripción de la foto (para personas con ceguera)
              <input type="text" name="${c}_alt" maxlength="255" value="${v(`${c}_alt`)}">
            </label>
            ${e[c] ? `<label class="check"><input type="checkbox" name="quitar_${c}"> Quitar esta foto</label>` : ''}
          </div>
        </div>`).join('')}
      </fieldset>
      <fieldset>
        <legend>Botón de WhatsApp (opcional)</legend>
        <div class="dos">
          <label>Texto del botón
            <input type="text" name="boton_texto" maxlength="60" value="${v('boton_texto')}" placeholder="Pide cita">
          </label>
          <label>Mensaje que se escribe solo en WhatsApp
            <input type="text" name="boton_mensaje" maxlength="255" value="${v('boton_mensaje')}">${err('boton_mensaje')}
          </label>
        </div>
      </fieldset>
      <div class="row">
        <button class="btn btn-wa" type="submit">${editando ? 'Guardar cambios' : 'Crear entrada'}</button>
        <a class="btn btn-line" href="#/">Cancelar</a>
      </div>
    </form>`;

  const form = document.getElementById('form-entrada');
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const boton = form.querySelector('button[type=submit]');
    const [nuevos, fallos] = leerFormulario(form, e);
    if (Object.keys(fallos).length) return pantallaFormulario({ ...e, ...nuevos }, fallos);

    boton.disabled = true; boton.textContent = 'Guardando…';
    const subidas = [];
    try {
      for (const c of ['imagen', 'imagen2']) {
        const fichero = form[c].files[0];
        if (fichero) { nuevos[c] = await datos.subirFoto(fichero); subidas.push(nuevos[c]); }
      }
      if (editando) await datos.actualizar(e.id, nuevos); else await datos.crear(nuevos);
      // Fotos que se han cambiado o quitado: fuera del almacenamiento.
      if (editando) await Promise.all(['imagen', 'imagen2'].filter((c) => e[c] !== nuevos[c]).map((c) => datos.borrarFoto(e[c])));
      aviso = { tipo: 'ok', texto: `Entrada «${nuevos.titulo}» ${editando ? 'actualizada' : 'creada'}.` };
      irA('#/');
    } catch (fallo) {
      await Promise.all(subidas.map((u) => datos.borrarFoto(u)));
      pantallaFormulario({ ...e, ...nuevos, imagen: e.imagen, imagen2: e.imagen2 }, { _general: fallo.message });
    }
  });
}

/** Lee y valida el formulario. Devuelve [datos, errores]. */
function leerFormulario(form, actual) {
  const t = (c) => form[c].value.trim();
  const nulo = (s) => (s === '' ? null : s);
  const d = {
    titulo: t('titulo'),
    fecha: t('fecha'),
    texto: form.texto.value.replace(/\r\n/g, '\n').trim(),
    etiquetas: nulo(t('etiquetas')),
    imagen_alt: nulo(t('imagen_alt')),
    imagen2_alt: nulo(t('imagen2_alt')),
    boton_texto: nulo(t('boton_texto')),
    boton_mensaje: nulo(t('boton_mensaje')),
    publicada: form.publicada.checked,
    imagen: actual.imagen ?? null,
    imagen2: actual.imagen2 ?? null,
  };
  const errores = {};
  if (!d.titulo) errores.titulo = 'Pon un título.';
  else if (d.titulo.length > 150) errores.titulo = 'Máximo 150 caracteres.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.fecha) || Number.isNaN(Date.parse(d.fecha))) errores.fecha = 'Fecha no válida.';
  if (!d.texto) errores.texto = 'Escribe el texto de la entrada.';
  if (d.boton_texto && !d.boton_mensaje) errores.boton_mensaje = 'Escribe el mensaje que se abrirá en WhatsApp.';
  for (const c of ['imagen', 'imagen2']) {
    if (form[`quitar_${c}`]?.checked) d[c] = null;
    const f = form[c].files[0];
    if (f && !TIPOS.includes(f.type)) errores[c] = 'Solo fotos JPG, PNG o WEBP.';
    else if (f && f.size > MAX_BYTES) errores[c] = 'La foto es demasiado grande (más de 15 MB).';
  }
  return [d, errores];
}

// ---------------------------------------------------------------------------
// Cierre de sesión automático tras X minutos sin actividad (como en la versión PHP)
// ---------------------------------------------------------------------------
function marcarActividad() { localStorage.setItem(CLAVE_ACTIVIDAD, String(Date.now())); }
function vigilarInactividad() {
  const limite = CONFIG.minutosInactividad * 60 * 1000;
  const ultima = Number(localStorage.getItem(CLAVE_ACTIVIDAD) || 0);
  if (usuario && !esDemo && ultima && Date.now() - ultima > limite) caducar();
  ['click', 'keydown', 'input'].forEach((ev) => document.addEventListener(ev, marcarActividad, { passive: true }));
  setInterval(() => {
    if (usuario && !esDemo && Date.now() - Number(localStorage.getItem(CLAVE_ACTIVIDAD) || 0) > limite) caducar();
  }, 60 * 1000);
}
async function caducar() {
  await datos.salir();
  usuario = null;
  aviso = { tipo: 'aviso', texto: 'Tu sesión ha caducado por inactividad. Vuelve a entrar.' };
  mostrar();
}
