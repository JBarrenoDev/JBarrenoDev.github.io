/**
 * Entradas iniciales del blog. Se usan:
 *  - como datos de partida del modo demo,
 *  - y en la web real mientras Supabase no está configurado, para que el blog no salga vacío.
 * Las mismas entradas están en supabase/schema.sql para cargarlas en la base de datos.
 */
export const SEMILLA = [
  {
    id: 1,
    titulo: 'La pelu ya está de Halloween',
    fecha: '2026-10-20',
    texto: 'Calabazas, fantasmas y telarañas por todo el escaparate. Pásate con tu peludo, haceos una foto delante y compartidla en redes etiquetándonos. ¡Todas las mascotas son bienvenidas!\n\nSi quieres que publiquemos vuestra foto, mándala por WhatsApp al 616 891 329.',
    etiquetas: null,
    imagen: 'img/blog-halloween-2026.jpg',
    imagen_alt: 'Fachada de la peluquería decorada para Halloween con calabazas, fantasmas y telarañas naranjas',
    imagen2: 'img/blog-halloween-cartel.jpg',
    imagen2_alt: 'Cartel de Halloween de la peluquería con cuatro perros disfrazados',
    boton_texto: 'Enviar mi foto',
    boton_mensaje: 'Hola, os mando nuestra foto de Halloween',
    publicada: true,
    autor: 'Gema',
  },
  {
    id: 2,
    titulo: 'Jerséis de crochet para tu peludo',
    fecha: '2026-10-28',
    texto: 'Prendas tejidas a mano en azul cielo, suaves y cómodas, para que vaya calentito y guapísimo este invierno. Se hacen bajo pedido y a su medida.',
    etiquetas: 'Suave y cómodo, Hecho a mano, Bajo pedido',
    imagen: 'img/blog-jersey-crochet.jpg',
    imagen_alt: 'Cartel del jersey de crochet azul cielo para perros, con un yorkshire que lo lleva puesto',
    imagen2: null,
    imagen2_alt: null,
    boton_texto: 'Haz tu pedido',
    boton_mensaje: 'Hola, quiero encargar un jersey de crochet para mi perro',
    publicada: true,
    autor: 'Gema',
  },
  {
    id: 3,
    titulo: 'Horario especial de Navidad',
    fecha: '2026-12-01',
    texto: 'En diciembre abrimos también algunos sábados por la mañana para que tu peludo llegue guapo a las fiestas. Escríbeme y te busco hueco.',
    etiquetas: 'Navidad, Sábados',
    imagen: 'img/escaparate.jpg',
    imagen_alt: 'Fachada azul de la peluquería con el toldo verde',
    imagen2: null,
    imagen2_alt: null,
    boton_texto: 'Pedir cita',
    boton_mensaje: 'Hola, quiero pedir cita para Navidad',
    publicada: false,
    autor: 'Gema',
  },
];
