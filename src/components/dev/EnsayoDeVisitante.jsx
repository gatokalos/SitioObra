import { useEffect, useState } from 'react';
import { CATALOG } from '@/lib/bitacoraShared';
import { LEVEL2_QUESTIONS } from '@/components/portal/ResonanceModal';
import { UMBRAL_CRUZADO_SESSION_KEY } from '@/lib/heroActivation';
import { BIENVENIDA_APP_TO_SHOWCASE } from '@/lib/bienvenidaBridge';
import { RECUERDO_DEL_PRIMER_ACTO_KEY } from '@/lib/recuerdoDelPrimerActo';

// Panel de ensayo, solo en Vite DEV (Carlos, 14 nov 2026). Con `?devAuth=1`
// se entra como cuenta y se ve todo abierto, pero lo nuevo del segundo acto es
// para el visitante que llega del primer acto con su pase y sin sesión: la
// tarjeta que gira, el tablero en la tarjeta, En el foco, la ficha que se
// revela y el libreto. Este panel pone al navegador en ese lugar y salta a
// cualquier paso del recorrido sin tener que vivir los anteriores.
// Los saltos no tocan nada fuera de este navegador: escriben en localStorage
// lo mismo que el recorrido real escribiría y recargan. El método queda en
// vista previa (isDevAuth), así que no manda respuestas. Lo que sí sale: el
// artefacto es el real (el Marcador registra lo que se haga dentro) y el
// sitio anota la entrada a la forma, como con cualquier visitante.
const DEV_AUTH_KEY = 'gatoencerrado:dev-auth';
const FORMA_KEY = 'gatoencerrado:dev-ensayo-forma';
// Marca de un salto recién hecho: al recargar, la página baja sola hasta la
// tarjeta recomendada, que es donde ocurre lo que se quiere ver.
const IR_A_LA_TARJETA_KEY = 'gatoencerrado:dev-ensayo-ir';
// En teléfono el recorrido en la tarjeta se puede apagar para comparar (Transmedia.jsx lo lee).
const DORSO_MOVIL_KEY = 'gatoencerrado:dev-dorso-movil';
// Las formas cuyo artefacto ya se abre en su propia ventana y vuelve a la
// tarjeta (ARTEFACTO_EN_VENTANA en Transmedia.jsx).
const RECORRIDO_EN_TARJETA = new Set(['miniversoNovela']);

// Respuestas de relleno para la primera intuición. En ensayo no hay servidor
// que ajuste el eco (el que cambia «de mí» por «de ti»): se ve el eco crudo,
// que pega la respuesta tal cual en la frase de cada forma. Por eso el relleno
// va sin primera persona, para que el eco se lea bien (Carlos, 14 nov 2026).
// Respuestas cortas que encajan crudas en la frase del eco de cada pregunta
// madre (las plantillas del 20 nov 2026, en lib/ecosDelRecorrido.js). Solo las
// ve el ensayo local.
const RESPUESTA_DE_ENSAYO = {
  obra: 'dejar de fingir',
  literatura: 'el peso de lo que pasó',
  artesanias: 'guarda una historia',
  grafico: 'una incomodidad difícil de nombrar',
  cine: 'la torpeza de siempre',
  sonoridades: 'una canción de la infancia',
  movimiento: 'cuándo algo no está bien',
  juegos: 'el miedo a equivocarse',
  oraculo: 'alguien cuenta algo parecido en voz alta',
};

const leer = (k) => { try { return window.localStorage.getItem(k); } catch { return null; } };
const poner = (k, v) => { try { window.localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };
const quitar = (k) => { try { window.localStorage.removeItem(k); } catch { /* sin almacenamiento */ } };

const recargar = (hash = '#transmedia') => {
  const url = new URL(window.location.href);
  url.searchParams.delete('devAuth');
  window.location.assign(`${url.origin}/${url.search}${hash}`);
  // Mismo documento y solo cambió el hash: hay que recargar a mano.
  window.setTimeout(() => window.location.reload(), 60);
};

const PASOS = [
  // El carril en dos tiempos (26 nov 2026): nada contestado en ninguna forma.
  { id: 'carril', titulo: 'El carril en dos tiempos', nota: 'Nada contestado: solo la recomendada a color; las otras ocho, en blanco y negro.' },
  { id: 'pregunta', titulo: 'La pregunta', nota: 'La tarjeta gira y pide la primera intuición.' },
  { id: 'preparacion', titulo: 'Preparación', nota: 'Ya contestó; elige qué busca.' },
  { id: 'habitar', titulo: 'Habitar la forma', nota: 'Ya eligió; falta entrar al artefacto.' },
  { id: 'sin-gesto', titulo: 'Salió sin gesto', nota: 'Entró y salió antes de terminar.' },
  { id: 'foco', titulo: 'El foco cambia', nota: 'Terminó la escena; el autor entra a cuadro.' },
  { id: 'bambalinas', titulo: 'Entre bambalinas', nota: 'Ya vio el video; las tres filas.' },
  { id: 'ficha', titulo: 'Ficha revelada', nota: 'Tocó «Mientras tanto»; la tarjeta abre la ficha y el método, el libreto.' },
  // El mazo (10 dic 2026): para ver en vivo cómo la tarjeta se vuelve cabina.
  { id: 'regreso-pronto', titulo: 'El regreso en 20 segundos', nota: 'Entre bambalinas; a los 20 s la tarjeta se vuelve cabina y entra al mazo.' },
  { id: 'regreso', titulo: 'El día del regreso', nota: 'La pregunta ya volvió.' },
  { id: 'memoria', titulo: 'La Memoria', nota: 'Ya contestó el regreso; falta contestarle a la obra.' },
  // El acto final después de la primera réplica (19 nov 2026).
  { id: 'replica', titulo: 'Después de la primera réplica', nota: 'Ya le contestó a la obra: el acto final cambia.' },
  { id: 'dos-replicas', titulo: 'Con dos réplicas', nota: 'Dos formas contestadas: «Tus réplicas» y, con cuenta, «Armar mi texto».' },
];

// Réplicas de ensayo para los dos últimos saltos: viven solo en este navegador.
const REPLICAS_DE_ENSAYO = [
  'Quizá lo que me provoca la desconexión es que escribo para que alguien me encuentre.',
  'Quizá lo que me provoca querer estar bien es guardar lo que se rompe en lugar de tirarlo.',
];
const CON_REPLICAS = new Set(['replica', 'dos-replicas']);

// enLaFicha (30 nov 2026, noche): la forma iba por la ficha como tablero
// (empezada desde el cuaderno, «Interpretar [forma]»); el salto la deja ahí,
// con la ficha revelada y sin el recorrido en la tarjeta, y la tarjeta abre la
// ficha en su paso. Si no, el recorrido en la tarjeta, como siempre.
const registroDelPaso = (paso, forma, enLaFicha = false) => {
  const r0 = registroDelPasoEnLaTarjeta(paso, forma);
  if (!r0 || !enLaFicha) return r0;
  const { recorrido_en_tarjeta: _t, ...r } = r0;
  return { ...r, metodo_en_la_ficha: true, ficha_revelada: true };
};
const registroDelPasoEnLaTarjeta = (paso, forma) => {
  const ahora = Date.now();
  const enTarjeta = RECORRIDO_EN_TARJETA.has(forma.showcase);
  const opcion = LEVEL2_QUESTIONS[forma.key]?.options?.[0] ?? null;
  const r = {};
  if (paso === 'pregunta' || paso === 'carril') return null;
  Object.assign(r, { l1: ahora, l1_answer: RESPUESTA_DE_ENSAYO[forma.key] ?? 'algo que estaba dormido' });
  if (paso === 'preparacion') return r;
  Object.assign(r, { l2_option: opcion, l2_ts: ahora });
  if (paso === 'habitar') return r;
  // Desde el 15 nov 2026 las nueve formas llevan el recorrido en la tarjeta.
  // Las que aún no tienen artefacto pasan la escena «sin gesto»: sin sello ni
  // conversación.
  Object.assign(r, { recorrido_en_tarjeta: true, dashboard_active_level: 2, ...(enTarjeta ? { l2_narrative_opened: true } : {}) });
  if (paso === 'sin-gesto') return r;
  Object.assign(r, {
    ...(enTarjeta
      ? { experience_ts: ahora, gesto_resultado: 'enunciado', gesto_ts: ahora, l2_conv_done: true }
      : { escena_sin_gesto: true }),
    l2_escena_terminada: true,
    dashboard_active_level: 3,
    l3_recommendation: {
      step1: 'Tu recorrido de prueba ya tiene suficiente información para continuar.',
      step2: 'La siguiente forma puede ayudarte a contrastar lo que apareció aquí.',
      // La frase oracular de ensayo es el ejemplo que la instrucción le da a
      // la servidora (routes/resonance.js), con su eslabón: así el recuadro y
      // el recuerdo se ensayan con algo parecido a lo que ve un visitante real
      // (17 nov 2026; antes decía «Vista previa completada…» y confundía).
      step3: 'Por si quieres seguir: Lo íntimo cambia de naturaleza después del tercer eco.',
      forma: 'otro miniverso',
      recommended_format_id: forma.key === 'obra' ? 'literatura' : 'obra',
    },
  });
  // Desde En el foco el servidor abre la ventana del regreso para todos (18 sep
  // 2026): el ensayo la trae a tres días, y así enseña el temporizador.
  Object.assign(r, { bitacora_available_at: new Date(ahora + 3 * 864e5).toISOString() });
  if (paso === 'foco') return r;
  Object.assign(r, { farewell_video_seen: true, farewell_video_seen_at: new Date(ahora).toISOString() });
  if (paso === 'bambalinas') return r;
  Object.assign(r, { ficha_revelada: true });
  if (paso === 'ficha') return { ...r, bitacora_available_at: new Date(ahora + 3 * 864e5).toISOString() };
  Object.assign(r, { bitacora_consented: true, bitacora_available_at: new Date(ahora - 36e5).toISOString() });
  if (paso === 'regreso') return r;
  if (paso === 'regreso-pronto') return { ...r, bitacora_available_at: new Date(ahora + 20e3).toISOString() };
  // La Memoria: el regreso ya contestado, con lo que el método guarda al cerrarlo.
  return {
    ...r,
    ...(CON_REPLICAS.has(paso) ? { ultima_pregunta_abierta: true } : {}),
    l1: ahora - 4 * 864e5,
    bitacora_completed: true,
    bitacora_completed_at: new Date(ahora).toISOString(),
    bitacora_p1_afirmativa: true,
    bitacora_p1_response: 'Sí, regresó algo',
    bitacora_p2_response: 'En el camión, de regreso del trabajo.',
    bitacora_p3_response: 'Que hay cosas que solo se entienden al contarlas.',
    // Desde el 27 nov 2026 el regreso termina con la palabra elegida con el
    // gato en su cabina; sin ella el salto dejaba una Memoria que el recorrido
    // real no deja (1 dic 2026). Es la primera de la propuesta de ensayo.
    palabra_elegida: 'la desconexión',
  };
};

const EnsayoDeVisitante = () => {
  const [abierto, setAbierto] = useState(false);
  const modo = leer(DEV_AUTH_KEY);
  const [showcase, setShowcase] = useState(() => leer(FORMA_KEY) || leer('gatoencerrado:oraculo-recommended-showcase') || 'miniversoNovela');
  const forma = CATALOG.find((f) => f.showcase === showcase) ?? CATALOG[1];

  useEffect(() => {
    let pendiente = false;
    try { pendiente = window.sessionStorage.getItem(IR_A_LA_TARJETA_KEY) === '1'; } catch { /* sin almacenamiento */ }
    if (!pendiente) return undefined;
    let intentos = 0;
    const vigia = window.setInterval(() => {
      intentos += 1;
      const forma = leer(FORMA_KEY);
      const visible = (el) => el.getBoundingClientRect().height > 0;
      const tarjeta = [...document.querySelectorAll(`[data-tarjeta-forma="${forma}"]`)].find(visible)
        ?? [...document.querySelectorAll('[data-tarjeta-recomendada]')].find(visible);
      if (tarjeta || intentos > 60) {
        window.clearInterval(vigia);
        try { window.sessionStorage.removeItem(IR_A_LA_TARJETA_KEY); } catch { /* sin almacenamiento */ }
        tarjeta?.scrollIntoView({ block: 'center' });
      }
    }, 300);
    return () => window.clearInterval(vigia);
  }, []);

  const entrarComo = (nuevo) => {
    if (nuevo) poner(DEV_AUTH_KEY, nuevo); else quitar(DEV_AUTH_KEY);
    recargar(window.location.hash || '');
  };

  // puerta (27 nov 2026): por dónde se llega al paso. Sin puerta, a la
  // tarjeta, como siempre; 'cinta', por la portada; 'enlace', por el enlace
  // del aviso (sin `via`, para que no anote la llegada en el servidor).
  const saltar = (paso, puerta = null) => {
    // El salto conserva la identidad elegida: cuenta de prueba o visitante con
    // pase (la de siempre si no hay ninguna). Con cuenta, las nueve tarjetas
    // giran; sin cuenta, solo la recomendada.
    poner(DEV_AUTH_KEY, modo === '1' ? '1' : 'pase');
    poner(FORMA_KEY, forma.showcase);
    // Lo que deja el primer acto: el pase, la galería abierta y la forma
    // recomendada. La recomendada solo se fija si no hay ninguna (30 nov 2026,
    // noche): los saltos actúan sobre la forma elegida arriba sin volverla la
    // recomendada, para poder avanzar una segunda forma —la que se empezó desde
    // el cuaderno— sin mover la primera. Para cambiarla: «Borrar el progreso
    // local».
    poner('gatoencerrado:bienvenida-completed', '1');
    poner('gatoencerrado:transmedia-unlocked:v1', '1');
    if (!leer('gatoencerrado:oraculo-recommended-showcase')) poner('gatoencerrado:oraculo-recommended-showcase', forma.showcase);
    const conReplicas = CON_REPLICAS.has(paso);
    try {
      window.sessionStorage.removeItem('gatoencerrado:dorso-cerrado-session');
      // Al volver del cuaderno solo queda su tarjeta; cada salto la devuelve a todas.
      window.sessionStorage.removeItem('gatoencerrado:solo-su-tarjeta');
      // El salto aterriza directo en su paso, como siempre: la cinta del
      // umbral se ve con «Volver a entrar por la portada».
      window.sessionStorage.setItem(UMBRAL_CRUZADO_SESSION_KEY, '1');
      if (conReplicas) window.sessionStorage.removeItem(IR_A_LA_TARJETA_KEY);
      else window.sessionStorage.setItem(IR_A_LA_TARJETA_KEY, '1');
    } catch { /* sin almacenamiento */ }
    // Cada salto vuelve al tiempo 1 del carril; el del carril, además, borra
    // lo contestado en las nueve formas.
    quitar('gatoencerrado:curiosidad-gano');
    if (paso === 'carril') CATALOG.forEach((f) => quitar(`gatoencerrado:resonance:${f.key}`));
    const clave = `gatoencerrado:resonance:${forma.key}`;
    let previo = {};
    try { previo = JSON.parse(leer(clave) ?? '{}') || {}; } catch { previo = {}; }
    const registro = registroDelPaso(paso, forma, Boolean(previo.metodo_en_la_ficha));
    // Lo que no es del paso se conserva: las vecinas abiertas con «Ver las
    // otras formas» siguen abiertas.
    if (registro && previo.vecinas_abiertas) registro.vecinas_abiertas = true;
    if (registro) poner(clave, JSON.stringify(registro)); else quitar(clave);
    // El acto final: cada salto empieza sin borradores ni texto armado; los
    // dos últimos dejan una o dos réplicas en «Tus réplicas».
    quitar('gatoencerrado:provoca-draft');
    quitar('gatoencerrado:recordatorio-impreso');
    quitar('gatoencerrado:provoca-drafts');
    quitar('gatoencerrado:tu-texto');
    if (conReplicas) {
      const otra = forma.key === 'artesanias' ? 'literatura' : 'artesanias';
      const ayer = new Date(Date.now() - 864e5).toISOString();
      const lista = [{ id: 'ensayo-1', portal: forma.key, texto: REPLICAS_DE_ENSAYO[0], termino: 'la desconexión', fecha: ayer, perspectiveId: null, nombre: null }];
      if (paso === 'dos-replicas') lista.push({ id: 'ensayo-2', portal: otra, texto: REPLICAS_DE_ENSAYO[1], termino: 'querer estar bien', fecha: new Date().toISOString(), perspectiveId: null, nombre: null });
      poner('gatoencerrado:mis-replicas', JSON.stringify(lista));
    } else {
      quitar('gatoencerrado:mis-replicas');
    }
    if (puerta === 'cinta') {
      try {
        window.sessionStorage.removeItem(UMBRAL_CRUZADO_SESSION_KEY);
        window.sessionStorage.removeItem(IR_A_LA_TARJETA_KEY);
      } catch { /* sin almacenamiento */ }
      window.scrollTo(0, 0);
      recargar('');
      return;
    }
    if (puerta === 'enlace') {
      try { window.sessionStorage.removeItem(IR_A_LA_TARJETA_KEY); } catch { /* sin almacenamiento */ }
      const anon = leer('gx_anon_id');
      if (anon) {
        window.location.assign(`${window.location.origin}/bitacora?t=${encodeURIComponent(anon)}&m=${forma.key}`);
        return;
      }
    }
    recargar(conReplicas ? '#provoca' : '#transmedia');
  };

  // Las tres puertas del día del regreso (Carlos, 27 nov 2026): las tres
  // llevan a las estrellas y al gato en la cabina.
  const PUERTAS_DEL_REGRESO = [
    { id: 'cinta', titulo: 'Por la portada', nota: '«Si algo volvió a ti, pulsa el gato.» Pulsa el [#].' },
    { id: 'acto', titulo: 'Por el Segundo acto', nota: 'Baja al Segundo acto y toca «Termina la escena».' },
    { id: 'enlace', titulo: 'Por el enlace del correo', nota: 'Como quien abre el aviso de los tres días.' },
  ];

  // La tarjeta del recuerdo (Carlos, 12 dic 2026: «en local me gustaría tener
  // una versión… para mi cuenta necesito ver algo»). Su cuenta hizo el Primer
  // acto antes de que el recuerdo viajara con el mensaje, así que su tarjeta
  // solo dice la línea de la forma. Esto escribe un recuerdo de ensayo en este
  // navegador, con la forma de arriba, y baja a la Tercera llamada; no borra
  // nada más. Los mensajes son de ensayo: el real lo escribe el servidor.
  const RECUERDOS_DE_ENSAYO = [
    { id: 'explora', titulo: 'Pasillo de exploración', nota: 'Con el mensaje que el Gato teje con las cinco respuestas (de ensayo).', recuerdo: { camino: 'explora', mensaje: 'Buscas lo que se esconde detrás de una imagen, y aun así te dejas llevar por lo que sientes. Esa mezcla te sostiene. Quédate con la pregunta un rato más.' } },
    { id: 'umbral', titulo: 'Pasillo del umbral', nota: 'Con su animal y el mensaje del souvenir (de ensayo).', recuerdo: { camino: 'umbral', animal: 'Una libélula de fuego', mensaje: 'Te detienes en lo que otros dejan pasar, y lo guardas sin prisa por nombrarlo. Algo de eso ya está cambiando de forma.' } },
    { id: 'obra', titulo: 'Camino de una obra', nota: 'Con la frase del Gato hecha con sus respuestas (de ensayo).', recuerdo: { camino: 'obra', gato: 'Le conté a Carlos, quien me creó, que viste Es un gato encerrado en el Teatro Camafeo. Le dio gusto que la compartieras con alguien cercano.' } },
  ];
  const verLaTarjeta = (recuerdo) => {
    const appId = Object.entries(BIENVENIDA_APP_TO_SHOWCASE)
      .find(([app, vitrina]) => vitrina === forma.showcase && app.startsWith('miniverso-'))?.[0] ?? forma.showcase;
    poner(RECUERDO_DEL_PRIMER_ACTO_KEY, JSON.stringify({ appId, fecha: new Date().toISOString(), ...recuerdo }));
    poner('gatoencerrado:bienvenida-completed', '1');
    recargar('#bienvenida-creador');
  };

  // El umbral del regreso (21 nov 2026): como quien vuelve otro día. Si hay
  // algo pendiente, la cinta de la portada dice su momento y el gato lo lleva.
  const volverAEntrar = () => {
    try {
      window.sessionStorage.removeItem(UMBRAL_CRUZADO_SESSION_KEY);
      window.sessionStorage.removeItem(IR_A_LA_TARJETA_KEY);
    } catch { /* sin almacenamiento */ }
    window.scrollTo(0, 0);
    recargar('');
  };

  // Atajos (Carlos, 30 nov 2026: «Ponme un botón para resetear el progreso
  // local y otro bypass para que se detecte que ya completé la forma. No puedo
  // trabajar si no puedo simular yo mismo a un usuario sin cuenta en local»).
  // Borrar deja el navegador como el de un visitante que acaba de salir del
  // Primer acto: todo lo guardado por el sitio se va, menos «Entrar como» y el
  // ajuste del teléfono, y queda el pase con la forma recomendada del
  // selector (Carlos, 30 nov 2026: «necesito que por lo menos haya una forma
  // recomendada»).
  const borrarElProgresoLocal = () => {
    const conservar = new Set([DEV_AUTH_KEY, DORSO_MOVIL_KEY]);
    try {
      Object.keys(window.localStorage)
        .filter((k) => (k.startsWith('gatoencerrado:') || k.startsWith('gx_')) && !conservar.has(k))
        .forEach(quitar);
      window.sessionStorage.clear();
    } catch { /* sin almacenamiento */ }
    poner(DEV_AUTH_KEY, modo === '1' ? '1' : 'pase');
    poner(FORMA_KEY, forma.showcase);
    poner('gatoencerrado:bienvenida-completed', '1');
    poner('gatoencerrado:transmedia-unlocked:v1', '1');
    poner('gatoencerrado:oraculo-recommended-showcase', forma.showcase);
    window.scrollTo(0, 0);
    recargar('');
  };

  // Las tres esferas (Carlos, 3 dic 2026): como quien acaba de tocar «Pasar
  // al segundo acto» en el boleto de Exploración. Borra el progreso local como
  // el atajo de arriba (también la marca de que ya jugó), deja el aviso que el
  // Primer acto manda con su boleto (`conBoleto`) y baja a Las nueve formas.
  // El juego sale donde hoy está la esfera: en el teléfono, siempre; en
  // escritorio, solo si la pantalla es baja.
  const llegarConBoleto = () => {
    const conservar = new Set([DEV_AUTH_KEY, DORSO_MOVIL_KEY]);
    try {
      Object.keys(window.localStorage)
        .filter((k) => (k.startsWith('gatoencerrado:') || k.startsWith('gx_')) && !conservar.has(k))
        .forEach(quitar);
      window.sessionStorage.clear();
      window.sessionStorage.setItem(UMBRAL_CRUZADO_SESSION_KEY, '1');
    } catch { /* sin almacenamiento */ }
    poner(DEV_AUTH_KEY, modo === '1' ? '1' : 'pase');
    poner(FORMA_KEY, forma.showcase);
    poner('gatoencerrado:bienvenida-completed', '1');
    poner('gatoencerrado:transmedia-unlocked:v1', '1');
    poner('gatoencerrado:oraculo-recommended-showcase', forma.showcase);
    const appId = Object.entries(BIENVENIDA_APP_TO_SHOWCASE)
      .find(([app, vitrina]) => vitrina === forma.showcase && app.startsWith('miniverso-'))?.[0] ?? forma.showcase;
    poner('bienvenida:transmedia-intent', JSON.stringify({ appId, conBoleto: true }));
    recargar('#transmedia');
  };

  const etiqueta = modo === 'pase' ? 'visitante con pase' : modo === '1' ? 'cuenta de prueba' : 'sin ensayo';
  const chip = 'rounded-full border px-3 py-1 text-[0.68rem] transition';

  return (
    <div data-ensayo className="fixed bottom-4 left-4 z-[450] max-w-[19rem] text-left font-sans max-lg:bottom-12 max-lg:left-2 max-lg:max-w-[15.5rem]">
      {abierto ? (
        <div className="mb-2 max-h-[78vh] space-y-3 overflow-y-auto rounded-2xl border border-amber-300/30 bg-[#0d0a14]/95 p-4 text-slate-200 shadow-[0_20px_60px_rgba(0,0,0,0.6)] backdrop-blur">
          <div className="space-y-1.5">
            <p className="text-[0.6rem] uppercase tracking-[0.3em] text-amber-200/80">Entrar como</p>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => entrarComo('pase')} className={`${chip} ${modo === 'pase' ? 'border-amber-300/70 bg-amber-400/15 text-amber-100' : 'border-white/15 text-slate-300 hover:border-white/35'}`}>Visitante con pase</button>
              <button type="button" onClick={() => entrarComo('1')} className={`${chip} ${modo === '1' ? 'border-amber-300/70 bg-amber-400/15 text-amber-100' : 'border-white/15 text-slate-300 hover:border-white/35'}`}>Cuenta de prueba</button>
              <button type="button" onClick={() => entrarComo(null)} className={`${chip} ${!modo ? 'border-amber-300/70 bg-amber-400/15 text-amber-100' : 'border-white/15 text-slate-300 hover:border-white/35'}`}>Nada</button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="ensayo-forma" className="block text-[0.6rem] uppercase tracking-[0.3em] text-amber-200/80">Forma</label>
            <select
              id="ensayo-forma"
              value={forma.showcase}
              onChange={(e) => setShowcase(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-black/50 px-2 py-1.5 text-sm text-slate-100"
            >
              {CATALOG.map((f) => (
                <option key={f.showcase} value={f.showcase}>{f.form}</option>
              ))}
            </select>
            <p className="text-[0.66rem] leading-snug text-slate-400">
              Los saltos actúan sobre esta forma sin volverla la recomendada. La recomendada solo cambia con «Borrar el progreso local».
            </p>
            {!RECORRIDO_EN_TARJETA.has(forma.showcase) ? (
              <p className="text-[0.66rem] leading-snug text-slate-400">
                Esta forma todavía no tiene artefacto: hace el mismo recorrido en la tarjeta y pasa la escena «sin gesto».
              </p>
            ) : null}
          </div>

          <label className="flex items-start gap-2 text-[0.7rem] leading-snug text-slate-300">
            <input
              type="checkbox"
              data-ensayo-telefono
              checked={leer(DORSO_MOVIL_KEY) !== '0'}
              onChange={(e) => {
                if (e.target.checked) quitar(DORSO_MOVIL_KEY); else poner(DORSO_MOVIL_KEY, '0');
                recargar(window.location.hash || '');
              }}
              className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-amber-400"
            />
            <span>En teléfono, el recorrido en la tarjeta (apagado, el teléfono abre el portal como antes).</span>
          </label>

          <div className="space-y-1.5">
            <p className="text-[0.6rem] uppercase tracking-[0.3em] text-amber-200/80">Atajos</p>
            <div className="flex flex-col gap-1">
              <button
                type="button"
                data-ensayo-borrar
                onClick={borrarElProgresoLocal}
                className="flex flex-col rounded-lg border border-rose-300/30 bg-rose-500/[0.06] px-2.5 py-1.5 text-left text-sm text-slate-100 transition hover:border-rose-300/60 hover:bg-rose-500/15"
              >
                <span className="leading-tight">Borrar el progreso local</span>
                <span className="text-[0.64rem] leading-snug text-slate-400">Como quien acaba de salir del Primer acto, sin cuenta: se borra todo lo que el sitio guardó en este navegador, queda el pase con la forma recomendada de arriba, y recarga.</span>
              </button>
              <button
                type="button"
                data-ensayo-completada
                /* «Forma completada» es el gesto hecho en el artefacto, no la
                   forma entera (Carlos, 30 nov 2026: «me refería solamente al
                   gesto, al artefacto transmedial»): el paso «El foco cambia». */
                onClick={() => saltar('foco')}
                className="flex flex-col rounded-lg border border-emerald-300/30 bg-emerald-500/[0.06] px-2.5 py-1.5 text-left text-sm text-slate-100 transition hover:border-emerald-300/60 hover:bg-emerald-500/15"
              >
                <span className="leading-tight">Gesto hecho en el artefacto</span>
                <span className="text-[0.64rem] leading-snug text-slate-400">La forma elegida arriba queda con la escena terminada y el gesto hecho, como si hubieras salido del artefacto; sin espera ni regreso todavía. Si iba por la ficha (desde el cuaderno), sigue en la ficha. Baja a Las nueve formas.</span>
              </button>
              <button
                type="button"
                data-ensayo-boleto
                onClick={llegarConBoleto}
                className="flex flex-col rounded-lg border border-sky-300/30 bg-sky-500/[0.06] px-2.5 py-1.5 text-left text-sm text-slate-100 transition hover:border-sky-300/60 hover:bg-sky-500/15"
              >
                <span className="leading-tight">Llegar del Primer acto con boleto</span>
                <span className="text-[0.64rem] leading-snug text-slate-400">Las tres esferas: como quien acaba de tocar «Pasar al segundo acto» con el boleto de la forma de arriba. Borra el progreso local (también la marca de que ya jugó) y baja a Las nueve formas.</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-[0.6rem] uppercase tracking-[0.3em] text-amber-200/80">Saltar a</p>
            <div className="flex flex-col gap-1">
              {PASOS.map((paso, i) => (
                <button
                  key={paso.id}
                  type="button"
                  data-ensayo-paso={paso.id}
                  onClick={() => saltar(paso.id)}
                  title={paso.nota}
                  className="flex items-baseline gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-left text-sm text-slate-100 transition hover:border-amber-300/50 hover:bg-amber-400/10"
                >
                  <span className="w-3 shrink-0 text-[0.62rem] text-slate-500">{i + 1}</span>
                  <span className="min-w-0">
                    <span className="block leading-tight">{paso.titulo}</span>
                    <span className="block text-[0.64rem] leading-snug text-slate-400">{paso.nota}</span>
                  </span>
                </button>
              ))}
            </div>
            <p className="text-[0.64rem] leading-snug text-slate-500">
              Cada salto reescribe el recorrido de esta forma en este navegador y recarga. El método no envía respuestas; el artefacto sí es el real y registra lo que hagas dentro.
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-[0.6rem] uppercase tracking-[0.3em] text-amber-200/80">El día del regreso, por sus tres puertas</p>
            <div className="flex flex-col gap-1">
              {PUERTAS_DEL_REGRESO.map((puerta) => (
                <button
                  key={puerta.id}
                  type="button"
                  data-ensayo-puerta={puerta.id}
                  onClick={() => saltar('regreso', puerta.id === 'acto' ? null : puerta.id)}
                  className="flex flex-col rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-left text-sm text-slate-100 transition hover:border-amber-300/50 hover:bg-amber-400/10"
                >
                  <span className="leading-tight">{puerta.titulo}</span>
                  <span className="text-[0.64rem] leading-snug text-slate-400">{puerta.nota}</span>
                </button>
              ))}
            </div>
            <p className="text-[0.64rem] leading-snug text-slate-500">
              Cada una deja la pregunta recién vuelta, así que se puede repetir cuantas veces quieras.
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-[0.6rem] uppercase tracking-[0.3em] text-amber-200/80">La tarjeta del recuerdo</p>
            <div className="flex flex-col gap-1">
              {RECUERDOS_DE_ENSAYO.map((opcion) => (
                <button
                  key={opcion.id}
                  type="button"
                  data-ensayo-recuerdo={opcion.id}
                  onClick={() => verLaTarjeta(opcion.recuerdo)}
                  className="flex flex-col rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-left text-sm text-slate-100 transition hover:border-amber-300/50 hover:bg-amber-400/10"
                >
                  <span className="leading-tight">{opcion.titulo}</span>
                  <span className="text-[0.64rem] leading-snug text-slate-400">{opcion.nota}</span>
                </button>
              ))}
            </div>
            <p className="text-[0.64rem] leading-snug text-slate-500">
              Con la forma de arriba. Solo cambia el recuerdo guardado en este navegador; tu progreso se queda.
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-[0.6rem] uppercase tracking-[0.3em] text-amber-200/80">Volver otro día</p>
            <button
              type="button"
              data-ensayo-volver-a-entrar
              onClick={volverAEntrar}
              className="flex w-full flex-col rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-left text-sm text-slate-100 transition hover:border-amber-300/50 hover:bg-amber-400/10"
            >
              <span className="leading-tight">Volver a entrar por la portada</span>
              <span className="text-[0.64rem] leading-snug text-slate-400">Si hay algo pendiente, la cinta dice su momento y el gato lo lleva ahí. Después de «El día del regreso», «La Memoria» o los tres primeros pasos.</span>
            </button>
          </div>
        </div>
      ) : null}
      <button
        type="button"
        data-ensayo-abrir
        onClick={() => setAbierto((v) => !v)}
        className="rounded-full border border-amber-300/40 bg-[#0d0a14]/90 px-3 py-1 text-xs uppercase tracking-[0.3em] text-amber-200 shadow-[0_10px_25px_rgba(0,0,0,0.35)] hover:bg-amber-500/20 max-lg:px-2 max-lg:text-[0.55rem] max-lg:tracking-[0.18em] max-lg:opacity-70"
      >
        Ensayo · {etiqueta}
      </button>
    </div>
  );
};

export default EnsayoDeVisitante;
