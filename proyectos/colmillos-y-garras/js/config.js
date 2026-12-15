/**
 * Configuración de la web.
 *
 * modo:
 *   'supabase' → web real: el blog se lee de Supabase y el panel pide usuario y contraseña.
 *   'demo'     → versión portfolio: cualquiera puede entrar al panel y editar. Los cambios
 *                se guardan solo en su navegador (localStorage), así nadie rompe nada.
 *
 * La "anon key" de Supabase es pública a propósito: lo que protege los datos son las
 * políticas RLS de supabase/schema.sql, no esconder la clave.
 */
export const CONFIG = {
  modo: 'demo',
  supabaseUrl: '',
  supabaseAnonKey: '',  // clave pública: "Publishable key" (sb_publishable_...) o la antigua "anon". NUNCA la secret/service_role
  bucket: 'blog',       // bucket de Storage para las fotos del blog
  telefonoWhatsapp: '34616891329',
  minutosInactividad: 30,
};
