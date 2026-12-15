/**
 * Capa de datos del blog. La web y el panel solo hablan con este módulo,
 * así da igual si detrás está Supabase (web real) o el navegador (modo demo).
 *
 *   entradasPublicadas()  entradasTodas()  buscar(id)
 *   crear(datos)  actualizar(id, datos)  borrar(id)
 *   subirFoto(fichero) → url        borrarFoto(url)
 *   sesion()  entrar(email, pass)  salir()
 */
import { CONFIG } from './config.js';
import { SEMILLA } from './semilla.js';
import { ordenar, reducirFoto } from './comun.js';

const CAMPOS = ['titulo', 'fecha', 'texto', 'etiquetas', 'imagen', 'imagen_alt', 'imagen2', 'imagen2_alt',
  'boton_texto', 'boton_mensaje', 'publicada'];
const soloCampos = (d) => Object.fromEntries(CAMPOS.map((c) => [c, d[c] ?? null]));

export const esDemo = CONFIG.modo === 'demo';
export const configurado = esDemo || Boolean(CONFIG.supabaseUrl && CONFIG.supabaseAnonKey);

// ---------------------------------------------------------------------------
// Modo demo: todo vive en localStorage del visitante.
// ---------------------------------------------------------------------------
const CLAVE = 'cyg-demo-v1';
const CLAVE_SESION = 'cyg-demo-sesion';

function leerDemo() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE));
    if (Array.isArray(guardado)) return guardado;
  } catch { /* datos corruptos: se vuelve a la semilla */ }
  return structuredClone(SEMILLA);
}
function guardarDemo(lista) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(lista));
  } catch {
    throw new Error('El navegador no tiene sitio para guardar más fotos en la demo. Pulsa «Restablecer demo».');
  }
}

const demo = {
  async entradasPublicadas() { return ordenar(leerDemo().filter((e) => e.publicada)); },
  async entradasTodas() { return ordenar(leerDemo()); },
  async buscar(id) { return leerDemo().find((e) => e.id === Number(id)) ?? null; },
  async crear(datos) {
    const lista = leerDemo();
    const id = Math.max(0, ...lista.map((e) => e.id)) + 1;
    const nueva = { id, ...soloCampos(datos), autor: 'Visitante (demo)' };
    lista.push(nueva); guardarDemo(lista);
    return nueva;
  },
  async actualizar(id, datos) {
    const lista = leerDemo();
    const i = lista.findIndex((e) => e.id === Number(id));
    if (i < 0) throw new Error('Esa entrada no existe.');
    lista[i] = { ...lista[i], ...soloCampos(datos) }; guardarDemo(lista);
    return lista[i];
  },
  async borrar(id) { guardarDemo(leerDemo().filter((e) => e.id !== Number(id))); },
  async subirFoto(fichero) {
    // En la demo la foto se guarda dentro del propio navegador, reducida para que quepa.
    const blob = await reducirFoto(fichero, 1000, 0.8);
    return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
  },
  async borrarFoto() {},
  async sesion() { return sessionStorage.getItem(CLAVE_SESION) ? { nombre: 'Visitante', email: 'demo' } : null; },
  async entrar() { sessionStorage.setItem(CLAVE_SESION, '1'); return { nombre: 'Visitante', email: 'demo' }; },
  async salir() { sessionStorage.removeItem(CLAVE_SESION); },
  restablecer() { localStorage.removeItem(CLAVE); },
};

// ---------------------------------------------------------------------------
// Modo real: Supabase (Postgres + Auth + Storage).
// ---------------------------------------------------------------------------
let clientePromesa;
function cliente() {
  clientePromesa ??= import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm')
    .then(({ createClient }) => createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey));
  return clientePromesa;
}
const SELECT = '*, autor:administradores(nombre)';
const plano = (e) => (e ? { ...e, autor: e.autor?.nombre ?? null } : e);
function comprobar({ data, error }) {
  if (error) throw new Error(traducirError(error));
  return data;
}
function traducirError(error) {
  const m = error.message ?? String(error);
  if (/Invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos.';
  if (/row-level security|permission denied/i.test(m)) return 'Tu usuario no tiene permiso para editar el blog.';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'No hay conexión con el servidor. Inténtalo en un momento.';
  return m;
}

const supabase = {
  async entradasPublicadas() {
    const sb = await cliente();
    return comprobar(await sb.from('entradas').select('*').eq('publicada', true)
      .order('fecha', { ascending: false }).order('id', { ascending: false }));
  },
  async entradasTodas() {
    const sb = await cliente();
    return comprobar(await sb.from('entradas').select(SELECT)
      .order('fecha', { ascending: false }).order('id', { ascending: false })).map(plano);
  },
  async buscar(id) {
    const sb = await cliente();
    return plano(comprobar(await sb.from('entradas').select(SELECT).eq('id', id).maybeSingle()));
  },
  async crear(datos) {
    const sb = await cliente();
    return comprobar(await sb.from('entradas').insert(soloCampos(datos)).select().single());
  },
  async actualizar(id, datos) {
    const sb = await cliente();
    return comprobar(await sb.from('entradas').update(soloCampos(datos)).eq('id', id).select().single());
  },
  async borrar(id) {
    const sb = await cliente();
    comprobar(await sb.from('entradas').delete().eq('id', id));
  },
  async subirFoto(fichero) {
    const sb = await cliente();
    const blob = await reducirFoto(fichero);
    const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
    const ruta = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`;
    comprobar(await sb.storage.from(CONFIG.bucket).upload(ruta, blob, { contentType: blob.type, cacheControl: '31536000' }));
    return sb.storage.from(CONFIG.bucket).getPublicUrl(ruta).data.publicUrl;
  },
  async borrarFoto(url) {
    // Solo se borran fotos subidas al bucket, nunca las de img/ de la web.
    const marca = `/storage/v1/object/public/${CONFIG.bucket}/`;
    if (!url || !url.includes(marca)) return;
    const sb = await cliente();
    await sb.storage.from(CONFIG.bucket).remove([decodeURIComponent(url.split(marca)[1])]);
  },
  async sesion() {
    const sb = await cliente();
    const { data } = await sb.auth.getSession();
    const usuario = data.session?.user;
    if (!usuario) return null;
    const { data: admin } = await sb.from('administradores').select('nombre').eq('user_id', usuario.id).maybeSingle();
    return { email: usuario.email, nombre: admin?.nombre ?? usuario.email, esAdmin: Boolean(admin) };
  },
  async entrar(email, password) {
    const sb = await cliente();
    comprobar(await sb.auth.signInWithPassword({ email, password }));
    return this.sesion();
  },
  async salir() {
    const sb = await cliente();
    await sb.auth.signOut();
  },
};

// Si Supabase aún no está configurado, la web pública enseña las entradas de partida.
const sinConfigurar = {
  async entradasPublicadas() { return ordenar(SEMILLA.filter((e) => e.publicada)); },
};

export const datos = esDemo ? demo : (configurado ? supabase : sinConfigurar);
