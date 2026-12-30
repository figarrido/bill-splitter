/** Spanish (es-CL), as a friend would say it at the table. Decides which texts exist: `en.ts` must have the same. */
const es = {
  /** What `<html lang>` says; Turnstile knows "es", not "es-CL". */
  lang: 'es',
  /** For `Intl`. */
  locale: 'es-CL',
  language: 'Idioma',
  home: {
    yourBills: 'Tus cuentas',
    empty: 'Aquí van a quedar tus cuentas',
    emptyHint: 'Parte con la primera: ponle un nombre y divídela ítem por ítem.',
    loadFailed: 'No pudimos cargar tus cuentas. Recarga la página e inténtalo de nuevo.',
  },
  createBill: {
    name: 'Nombre de la cuenta',
    placeholder: 'Ej.: Cena en La Mar',
    // Not "Crear cuenta", which also means signing up
    submit: 'Dividir una cuenta',
    creating: 'Creando…',
    waiting: 'Completa la verificación de seguridad de aquí abajo para seguir.',
  },
  notFound: {
    bill: 'No encontramos esta cuenta',
    billHint: 'Puede que ya no exista o que el link esté incompleto.',
    page: 'No encontramos esta página',
    pageHint: 'Revisa que la dirección esté bien escrita.',
    home: 'Ir al inicio',
  },
  view: {
    home: 'Inicio',
    edit: 'Editar',
    tip: 'Propina',
    unassigned: {
      one: '{count} ítem sin asignar. Los totales están incompletos.',
      other: '{count} ítems sin asignar. Los totales están incompletos.',
    },
    noParticipants: 'Todavía no hay nadie en esta cuenta.',
    subtotal: 'Subtotal',
    tipShare: 'Propina',
    total: 'Total',
  },
  copyLink: {
    copy: 'Copiar link',
    copied: '¡Copiado!',
  },
  editor: {
    rename: 'Cambiar el nombre',
    home: 'Inicio',
    summary: 'Ver resumen',
    tip: 'Propina',
    unassigned: 'Hay ítems sin asignar',
    assignFirst: 'Hay ítems sin asignar. Asígnalos antes de compartir la cuenta.',
    options: 'Opciones de la cuenta',
    delete: 'Borrar esta cuenta',
    confirmDelete: '¿Borrar esta cuenta para siempre?',
    cancel: 'Cancelar',
    confirm: 'Borrar',
    deleting: 'Borrando…',
  },
  items: {
    loading: 'Cargando ítems…',
    item: 'Ítem',
    price: 'Precio',
    quantity: 'Cant.',
    decrease: 'Disminuir la cantidad',
    increase: 'Aumentar la cantidad',
    delete: 'Borrar ítem',
    unassigned: 'Sin asignar',
    subtotal: 'Subtotal',
    tip: 'Propina',
    total: 'Total',
  },
  participants: {
    title: 'Participantes',
    namePlaceholder: 'Nombre del participante',
    add: 'Agregar',
    adding: 'Agregando…',
    remove: 'Quitar a {name}',
  },
  /** What a server action's `error` says on the screen. */
  errors: {
    noSession: 'No pudimos empezar. Recarga la página e inténtalo de nuevo.',
    checkFailed: 'La verificación de seguridad no resultó. Inténtalo de nuevo.',
    checkNotLoaded:
      'No pudimos cargar la verificación de seguridad. Revisa tu conexión, pausa tu bloqueador de anuncios si usas uno e inténtalo de nuevo.',
    billNotFound: 'No encontramos esta cuenta.',
    emptyBillName: 'Ponle un nombre a la cuenta.',
    emptyItemName: 'Ponle un nombre al ítem.',
    emptyParticipantName: 'Escribe un nombre.',
    participantExists: 'Ya hay alguien con ese nombre en la cuenta.',
    invalidTip: 'La propina tiene que estar entre 0% y 100%.',
    invalidPrice: 'El precio tiene que ser un número entero, sin decimales.',
    invalidQuantity: 'La cantidad tiene que ser 1 o más.',
    unexpected: 'Algo falló. Recarga la página e inténtalo de nuevo.',
  },
};

export default es;
export type Dictionary = typeof es;
