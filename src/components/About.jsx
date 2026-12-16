import React, { useState, useCallback, useEffect, useLayoutEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Users, Headphones, Quote, Send, HeartHandshake, RefreshCw, Heart, Play, Camera, Drama, Info, X, ArrowUpRight, LogIn, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { safeGetItem, safeRemoveItem, safeSetItem } from '@/lib/safeStorage';
import { ensureAnonId } from '@/lib/identity';
import {
  fetchApprovedAudiencePerspectives,
  fetchMyPendingPerspectives,
  submitAudiencePerspective,
  recordAudiencePerspectiveLike,
  getAudiencePerspectiveLikeCounts,
} from '@/services/audiencePerspectiveService';
import {
  getTrailerPublicUrl,
  TRAILER_FALLBACK_URL,
  TRAILER_FALLBACK_URL_MOBILE,
  TRAILER_FALLBACK_URL_SQUARE,
} from '@/services/trailerService';
import { useSilvestreVoice } from '@/hooks/useSilvestreVoice';
import { FUERA_DE_LA_LISTA, PREGUNTA_FUERA_DE_LA_LISTA, palabraEnPrimeraPersona } from '@/lib/provocaDraft';
import { CATALOG, fechaDeLaVentana, momentoDeLaForma, readResonanceProgress } from '@/lib/bitacoraShared';
import CuentaDelRegreso from '@/components/portal/CuentaDelRegreso';
import { registrarReplicaVista } from '@/lib/registroSitio';
import LoginOverlay from '@/components/ContributionModal/LoginOverlay';
import { setBienvenidaReturnPath } from '@/lib/bienvenida';
import { TU_TEXTO_TRAS_ENTRAR_KEY } from '@/lib/llegadaALaReplica';
import {
  useMisReplicas,
  anotarMiReplica,
  leerMisReplicas,
  siguienteBorradorPendiente,
  leerBorradoresPorForma,
  leerFormasDeOrigen,
  olvidarFormasDeOrigen,
  formasDe,
} from '@/lib/misReplicas';
import TuTexto, { claveDe } from '@/components/acto-final/TuTexto';
import { PORTAL_EMBLEM_URL } from '@/lib/resonanceDramaturgy';
import EscenasCumplidas, { hayEscenasCumplidas, leerEscenasCumplidas } from '@/components/acto-final/EscenasCumplidas';
import CabeceraDeLaReplica from '@/components/acto-final/CabeceraDeLaReplica';

// Mientras el telón del pozo pasa a La Réplica, el sitio se queda en la
// entrada (las escenas y «Pasar al acto final») aunque llegue el borrador: el
// telón avisa cuándo transformar el contenedor en el bloque (1 dic 2026).
const TELON_HACIA_LA_REPLICA_KEY = 'gatoencerrado:telon-hacia-la-replica';
const telonEnCurso = () => {
  try { return window.sessionStorage.getItem(TELON_HACIA_LA_REPLICA_KEY) === '1'; } catch { return false; }
};

const FEATURED_WORK_MEDIUM = { Icon: Drama, label: 'Teatro' };

const aboutParagraphs = [
  {
    key: 'sinopsis-obra',
    text: (
      <>
        Esta obra explora la soledad, la rabia reprimida y la búsqueda de sentido frente a un mundo cada vez más desconectado.
        <br />
        <br />
        Su protagonista, el Chivis, atraviesa sus conflictos internos acompañado por figuras simbólicas como La Doctora y el Payasito Tiste, personajes que habitan el límite entre la imaginación, la memoria y la realidad.
      </>
    ),
    className:
      'text-lg leading-relaxed font-light whitespace-pre-line bg-gradient-to-b from-slate-300/75 via-slate-200/80 to-slate-100/100 text-transparent bg-clip-text',
  },
];

const fallbackTestimonials = [
  {
    id: 'fallback-1',
    sourceId: 'fallback-1',
    quote:
      '“Salí de la función y fue como si despertara con nuevos recuerdos. Es un gato encerrado me obligó a conversar con mis propios vacíos.”',
    author: 'Maru Navarro',
    role: 'Espectadora / Tijuana',
  },
  {
    id: 'fallback-2',
    sourceId: 'fallback-2',
    quote:
      '“Es un Gato Encerrado nos recuerda que el teatro puede ser también archivo emocional y dispositivo de memoria.”',
    author: 'Dr. Luis Miguel Sánchez',
    role: 'Crítico invitado',
  },
];

const PROVOCA_DRAFT_KEY = 'gatoencerrado:provoca-draft';
const OBRA_API_URL = (import.meta.env.VITE_OBRA_API_URL ?? 'https://api.gatoencerrado.ai').replace(/\/+$/, '');
const PROVOCA_SILVESTRE_MODE_ID = 'confusion-lucida'; // fallback para otros contextos

const PROVOCA_TERM_TO_MODE = {
  'el drama':                            'drama',
  'la soledad':                          'soledad',
  'la ira reprimida':                    'ira-reprimida',
  'la desconexión':                      'desconexion',
  'la búsqueda de sentido':              'busqueda-sentido',
  'una emoción que no entiendes del todo': 'emocion-sin-nombre',
  'querer estar bien':                   'querer-estar-bien',
};
// Fallback: solo se usa si el navegador no reporta la duración del audio.
const PROVOCA_RESPONSE_ESTIMATE_SECONDS = 35;
const PROVOCA_SUBMIT_COOLDOWN_MS = 45 * 1000;
const PROVOCA_SUBMIT_COOLDOWN_PREFIX = 'gatoencerrado:provoca-submit-cooldown:v1';
const PROVOCA_LISTEN_COOLDOWN_MS = 25 * 1000;
const PROVOCA_LISTEN_COOLDOWN_PREFIX = 'gatoencerrado:provoca-listen-cooldown:v1';
// Tope por persona (no por IP: el rate limit del servidor es por IP y castigaría
// a quien comparte wifi en un foro). Corta la generación antes de que salga, así
// que también contiene el gasto real de OpenAI.
const PROVOCA_LISTEN_MAX_PER_WINDOW = 5;
const PROVOCA_LISTEN_COUNT_WINDOW_MS = 24 * 60 * 60 * 1000;
const PROVOCA_LISTEN_COUNT_PREFIX = 'gatoencerrado:provoca-listen-count:v1';
// Bypass de desarrollo. Deliberadamente NO es un parámetro de URL: eso sería una
// puerta pública y descubrible. Quien puede ponerlo ya está en la consola, donde
// de todos modos podría borrar el contador — así que no abre superficie nueva.
// No exime del rate limit por IP del servidor, que es la protección real del gasto.
const PROVOCA_DEV_BYPASS_KEY = 'gatoencerrado:provoca-dev';
const PROVOCA_APUNTADOR_QUESTION = '¿Qué hace la obra con lo que la gente le cuenta?';
const PROVOCA_QUOTE_MAX_CHARS = 700;
const PROVOCA_NAME_MAX_CHARS = 60;
const PROVOCA_ROLE_MAX_CHARS = 80;
const PROVOCA_APPROVED_FETCH_LIMIT = 20;
const PROVOCA_VISIBLE_VOICE_CARDS = 1;
const PROVOCA_LARGE_VOICE_MIN_CHARS = 210;
const PROVOCA_LIKED_VOICES_STORAGE_PREFIX = 'gatoencerrado:provoca-liked-voices:v1';
const PROVOCA_TITLE_ROTATION_MS = 3800;
const PROVOCA_TITLE_TERMS = [
  'el drama',
  'la soledad',
  'la ira reprimida',
  'la desconexión',
  'la búsqueda de sentido',
  'una emoción que no entiendes del todo',
  'querer estar bien',
];
const PROVOCA_INFO_BACKDROP_VARIANTS = { hidden: { opacity: 0 }, visible: { opacity: 1 } };
const PROVOCA_INFO_PANEL_VARIANTS = {
  hidden: { opacity: 0, y: 32, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] },
  },
  exit: { opacity: 0, y: 16, scale: 0.97, transition: { duration: 0.22, ease: 'easeIn' } },
};
const LESS_ALONE_GLYPHS = ['x', 'a', 'o', '#'];
const LESS_ALONE_ROTATION_MS = 3200;
const isProvocaDesktopViewport = () =>
  typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches;

const getProvocaSubmitCooldownKey = (userId) => {
  if (userId) return `${PROVOCA_SUBMIT_COOLDOWN_PREFIX}:user:${userId}`;
  const anonId = ensureAnonId();
  return `${PROVOCA_SUBMIT_COOLDOWN_PREFIX}:anon:${anonId || 'guest'}`;
};

const getProvocaListenCooldownKey = (userId) => {
  if (userId) return `${PROVOCA_LISTEN_COOLDOWN_PREFIX}:user:${userId}`;
  const anonId = ensureAnonId();
  return `${PROVOCA_LISTEN_COOLDOWN_PREFIX}:anon:${anonId || 'guest'}`;
};

const hasProvocaDevBypass = () => {
  try {
    return safeGetItem(PROVOCA_DEV_BYPASS_KEY) === 'true';
  } catch {
    return false;
  }
};

const getProvocaListenCountKey = (userId) => {
  if (userId) return `${PROVOCA_LISTEN_COUNT_PREFIX}:user:${userId}`;
  const anonId = ensureAnonId();
  return `${PROVOCA_LISTEN_COUNT_PREFIX}:anon:${anonId || 'guest'}`;
};

// La ventana se ancla a la primera escucha, no a medianoche: quien empieza a las
// 23:50 no debería recuperar sus cinco diez minutos después.
const readProvocaListenCount = (key) => {
  const empty = { count: 0, windowStart: 0 };
  if (!key) return empty;
  try {
    const raw = safeGetItem(key);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    const windowStart = Number(parsed?.windowStart) || 0;
    if (!windowStart || Date.now() - windowStart >= PROVOCA_LISTEN_COUNT_WINDOW_MS) {
      return empty;
    }
    return { count: Number(parsed?.count) || 0, windowStart };
  } catch {
    return empty;
  }
};

const getProvocaLikedVoicesKey = (userId) => {
  if (!userId) return null;
  return `${PROVOCA_LIKED_VOICES_STORAGE_PREFIX}:user:${userId}`;
};

const getProvocaSubmitErrorMessage = (error) => {
  const code = String(error?.code || '').toLowerCase();
  const message = String(error?.message || '').toLowerCase();

  if (code === '23505' || message.includes('duplicate perspective')) {
    return 'Ya recibimos una perspectiva muy similar recientemente. Intenta reformularla.';
  }

  if (code === '42901' || message.includes('rate limit') || message.includes('please wait')) {
    return 'Estamos recibiendo muchos envíos. Espera unos segundos e intenta de nuevo.';
  }

  if (message.includes('links are not allowed')) {
    return 'Para cuidar este espacio, evita incluir enlaces en tu perspectiva.';
  }

  return 'No pudimos guardar tu perspectiva. Intenta de nuevo.';
};

const getNormalizedVoiceLength = (quote) =>
  String(quote || '')
    .replace(/[“”"]/g, '')
    .trim().length;

const isLargeVoiceCard = (item) => getNormalizedVoiceLength(item?.quote) >= PROVOCA_LARGE_VOICE_MIN_CHARS;

export const ProvocaSection = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const [isObraInfoOpen, setIsObraInfoOpen] = useState(false);
  // En escritorio nace abierto, salvo con escenas cumplidas: entonces primero
  // se ven ellas y «Pasar al acto final» (Carlos, 30 nov 2026, noche).
  // En escritorio la ficha ya no empieza abierta: primero se ve el botón «Puedes
  // empezar por el final», como en teléfono (Carlos, 1 dic 2026, noche). Solo
  // quien ya dejó una réplica la encuentra abierta, con su devolución.
  // Desde el 8 dic 2026 la ficha se ve de entrada, en escritorio y en teléfono,
  // y el botón «Puedes empezar por el final» se va (Carlos: «Ya no tiene caso.
  // Vamos a mostrar de primera instancia la tarjeta»). Con escenas cumplidas
  // sigue primero «Pasar al acto final».
  // Desde el 10 dic 2026 la tarjeta se ve siempre, también con escenas
  // cumplidas: se quitó el mini-componente de entrada (las esferas con «Escena
  // cumplida» y «Pasar al acto final») (Carlos: «Ahora queremos que siempre se
  // vea la tarjeta de la réplica»).
  const [isVoiceInputOpen, setIsVoiceInputOpen] = useState(true);
  // La transformación del contenedor de las escenas en el bloque de la
  // réplica (Carlos, 1 dic 2026: «se desvanecen las escenas, y el bloque
  // pareciera que se transforma en este otro bloque. Y se revelan los
  // elementos»): primero se va el contenido del contenedor; luego una caja
  // con su piel viaja del contenedor al bloque, y el bloque aparece.
  const escenarioRef = useRef(null);
  const contenedorDeEscenasRef = useRef(null);
  const [escenasSeVan, setEscenasSeVan] = useState(false);
  const [fantasma, setFantasma] = useState(null);
  const abriendoConTransformacionRef = useRef(false);
  const [voiceName, setVoiceName] = useState('');
  const [voiceRole, setVoiceRole] = useState('');
  const [voiceDraft, setVoiceDraft] = useState('');
  // Si el borrador vino de la Memoria, aquí queda de dónde salió: con eso, lo
  // que se edita aquí corrige la huella guardada y no sólo lo que se publica.
  // La promesa de la Memoria —"puedes corregirlo o retirarlo"— se cumple aquí
  // (D-38, 19 sep 2026).
  const [huellaDeOrigen, setHuellaDeOrigen] = useState(null);
  const voiceTextareaRef = useRef(null);
  const replicaCardRef = useRef(null);
  const obraInfoRef = useRef(null);
  const obraInfoTriggerRef = useRef(null);
  const obraInfoScrollRef = useRef(null);
  const [voiceTrap, setVoiceTrap] = useState('');
  const [isSubmittingVoice, setIsSubmittingVoice] = useState(false);
  const [approvedTestimonials, setApprovedTestimonials] = useState([]);
  // Perspectivas propias en revisión: solo las ve su autor.
  const [pendingTestimonials, setPendingTestimonials] = useState([]);
  const [visibleVoiceCursor, setVisibleVoiceCursor] = useState(0);
  const [responseCountdownSeconds, setResponseCountdownSeconds] = useState(
    PROVOCA_RESPONSE_ESTIMATE_SECONDS
  );
  const [submitCooldownKey, setSubmitCooldownKey] = useState(null);
  const [listenCooldownKey, setListenCooldownKey] = useState(null);
  const [listenCountKey, setListenCountKey] = useState(null);
  const [isListenLimitOpen, setIsListenLimitOpen] = useState(false);
  // Espeja silvestreAudioDuration para que el efecto del contador pueda leerla
  // sin tenerla como dependencia (ver comentario en ese efecto).
  const audioDurationRef = useRef(null);
  const [voiceLikeCountsById, setVoiceLikeCountsById] = useState({});
  const [voiceLikeStatusById, setVoiceLikeStatusById] = useState({});
  const [likedVoiceIds, setLikedVoiceIds] = useState([]);
  const [likedVoicesStorageKey, setLikedVoicesStorageKey] = useState(null);
  const [pulseDeltaById, setPulseDeltaById] = useState({});
  const [provocaTitleTermIndex, setProvocaTitleTermIndex] = useState(0);
  // La palabra de la obra que la persona eligió con el gato (D-45, 22 oct
  // 2026): la pregunta deja de rotar y se detiene en ella.
  const [terminoFijado, setTerminoFijado] = useState(null);
  // El borrador que el gato propuso (replica_borradores): al publicar se guarda
  // lo publicado junto a lo propuesto (D-45: dos versiones).
  const [borradorId, setBorradorId] = useState(null);
  // De qué forma salió el borrador que está en la caja (19 nov 2026): con eso
  // la réplica queda anotada con su forma en «Tus réplicas».
  const [borradorPortal, setBorradorPortal] = useState(null);
  // Con varias formas en un mismo regreso, las del grupo, de la más antigua a la
  // más reciente (D-45, nota del 14 dic 2026): una sola réplica las lleva todas.
  const [borradorFormas, setBorradorFormas] = useState(null);
  // El acto final después de la primera réplica (Carlos, 19 nov 2026, maqueta
  // aprobada): el formulario se apaga hasta que llegue el borrador de otra
  // forma, la columna izquierda enseña «Tus réplicas», el recuadro de la
  // derecha escucha la que se toque, y la ficha entera puede darse vuelta para
  // armar «Tu texto». Propuesta en docs/propuesta-juntar-en-el-acto-final-18nov2026.md.
  const misReplicas = useMisReplicas(user?.id ?? null);
  const actoFinalTransformado = misReplicas.length > 0;
  const ultimaReplica = misReplicas[misReplicas.length - 1] ?? null;
  const [replicaEnElRecuadro, setReplicaEnElRecuadro] = useState(null);
  // Llegó del pozo con su borrador (Carlos, 30 nov 2026, noche: «cuando se
  // hace el salto del segundo acto al tercer acto, vamos a cambiar cómo se
  // presenta la réplica […] para que esté más el foco»). Dura la visita.
  const [llegoDelPozo, setLlegoDelPozo] = useState(false);
  // Al volver al acto final, el recuadro empieza con su última réplica; «Leer
  // otra» pasa a las voces de los demás.
  const [miraOtrasVoces, setMiraOtrasVoces] = useState(false);
  const [ladoDelTexto, setLadoDelTexto] = useState(false);
  const [fichaVuelve, setFichaVuelve] = useState(false);
  const [altoDeLaFicha, setAltoDeLaFicha] = useState(null);
  const fichaRef = useRef(null);
  const responseCountdownRef = useRef(null);
  const pulseDeltaTimeoutsRef = useRef({});
  const {
    micError,
    isSilvestreResponding,
    isSilvestreFetching,
    isSilvestrePlaying,
    silvestreAudioDuration,
    pendingSilvestreAudioUrl,
    silvestreThinkingMessage,
    handleSendSilvestrePreset,
    handlePlayPendingAudio,
    stopSilvestreResponse,
  } = useSilvestreVoice();
  const isSilvestreThinking = isSilvestreFetching || isSilvestreResponding;
  const isSendVoiceDisabled = isSubmittingVoice;
  const hasVoiceDraftText = voiceDraft.trim().length > 0;
  // Después de la primera réplica el formulario se apaga hasta que la persona
  // traiga el borrador de otra forma: una réplica por forma (Carlos, 19 nov
  // 2026; D-45).
  const traeBorradorDeOtraForma = hasVoiceDraftText
    && Boolean(borradorPortal)
    && !misReplicas.some((r) => formasDe(r).includes(borradorPortal));
  const formularioApagado = actoFinalTransformado && !traeBorradorDeOtraForma;
  // El candado del tercer acto (Carlos, 30 nov 2026, noche: «el tercer acto
  // tiene que tener un lock donde no puedas dejar réplica a menos que hayas
  // iniciado sesión»; «no tienes que empezar por el principio, también puedes
  // empezar por el final»). Aquí es donde se pide la cuenta. El candado cierra
  // solo el acto de dejarla: sin sesión se lee el borrador que trae del pozo,
  // se escribe y se corrige (se guarda en el navegador y vuelve después de
  // iniciar sesión), y en el lugar de «Dejar mi réplica» va «Iniciar sesión».
  // Con sesión, todo igual.
  // Solo para quien empieza por el final (Carlos, 1 dic 2026): «Iniciar sesión
  // para dejar una réplica es para el usuario que quiere empezar. Desde el
  // tercer acto siendo un anónimo. Es el costo… es seguridad incluso. Ese
  // botón de dejar la réplica debe estar libre para quien ya recorrió forma y
  // esperó 3 días, de lo contrario es una grosería». Con una escena cumplida
  // en este navegador, la réplica se deja sin cuenta.
  // 1 dic 2026, noche: el candado se va. Carlos: la sesión se pide «después,
  // con "Al entrar, tu texto…"», no antes de dejar la réplica. Cuadra con D-10
  // (el primer contacto es anónimo). Las réplicas siguen pasando por revisión
  // antes de mostrarse, y el tope de una por forma se cuenta por navegador o por
  // cuenta. La variable se queda en falso hasta la limpieza de la arquitectura
  // vieja, para no tocar ahora las ramas que dependían de ella.
  const candadoDeSesion = false;
  // En foco, las voces de los demás no se ven: se esconden, no se borran
  // (Carlos: «ya no vamos a poner lo que dicen otras personas. Pero no lo
  // borraremos tal cual. Es decir, estará invisible y cuando el usuario ponga
  // enviar a su réplica, va a aparecer su réplica allí. Para que pueda
  // escuchar las cosas con drama»). Antes de enviarla, el recuadro de la
  // derecha queda vacío; enviada, aparece la suya con el botón del drama y sin
  // «Leer otra». Al volver otro día, el acto final es el de siempre.
  const focoDelPozo = llegoDelPozo && (Boolean(replicaEnElRecuadro) || !formularioApagado);
  // Las formas que la persona ya terminó (regreso y Memoria contestados): el
  // tercer acto las enseña (Carlos, 30 nov 2026, noche: «en el tercer acto es
  // donde se debe demostrar la forma o las formas que se han completado»).
  // No conviven con el bloque de la réplica: van en la entrada, en el lugar
  // de las comillas, y «Pasar al acto final» las cambia por el bloque. Se lee en
  // cada render: es el registro de este navegador.
  const conEscenas = leerEscenasCumplidas().length > 0;
  // La pausa (ver leerPausaDeLaReplica): solo para quien todavía no deja
  // réplica y no trae una escena cumplida; se relee cuando cambia el registro
  // de una forma, al volver a la pestaña y cuando el reloj llega a cero.
  const [pausaHasta, setPausaHasta] = useState(leerPausaDeLaReplica);
  useEffect(() => {
    const releer = () => setPausaHasta(leerPausaDeLaReplica());
    window.addEventListener('gatoencerrado:registro-de-la-forma', releer);
    window.addEventListener('focus', releer);
    window.addEventListener('storage', releer);
    document.addEventListener('visibilitychange', releer);
    return () => {
      window.removeEventListener('gatoencerrado:registro-de-la-forma', releer);
      window.removeEventListener('focus', releer);
      window.removeEventListener('storage', releer);
      document.removeEventListener('visibilitychange', releer);
    };
  }, []);
  useEffect(() => {
    if (!pausaHasta) return undefined;
    const falta = new Date(pausaHasta).getTime() - Date.now();
    if (falta > 2147483000) return undefined;
    const t = window.setTimeout(() => setPausaHasta(leerPausaDeLaReplica()), Math.max(0, falta) + 1000);
    return () => window.clearTimeout(t);
  }, [pausaHasta]);
  const replicaEnPausa = Boolean(pausaHasta) && !actoFinalTransformado && !conEscenas;
  // «Leer otra» se apaga mientras escribe su réplica: así no se contagia de las
  // voces de los demás (Carlos, 19 nov 2026).
  const escribiendoSuReplica = !formularioApagado && hasVoiceDraftText;
  const scrollToReplicaCard = useCallback(() => {
    const card = replicaCardRef.current;
    if (!card || card.hidden) return;
    // El foco no abre el teclado ni dispara otro scroll sobre el campo.
    card.focus({ preventScroll: true });
    card.scrollIntoView({ behavior: prefersReducedMotion ? 'instant' : 'smooth', block: 'start' });
  }, [prefersReducedMotion]);

  // Abierta de entrada (8 dic 2026), la ficha no jala la página hacia ella ni
  // toma el foco al cargar: solo cuando pasa de cerrada a abierta.
  const fichaAbiertaAntesRef = useRef(isVoiceInputOpen);
  useEffect(() => {
    const antes = fichaAbiertaAntesRef.current;
    fichaAbiertaAntesRef.current = isVoiceInputOpen;
    if (!isVoiceInputOpen || antes || isProvocaDesktopViewport()) return undefined;
    // Cuando el contenedor de las escenas se transforma en el bloque, la
    // cabecera se queda a la vista, como en el cuadro 3 del guion de Carlos
    // (1 dic 2026): la página no sube hasta la ficha.
    if (abriendoConTransformacionRef.current) {
      abriendoConTransformacionRef.current = false;
      return undefined;
    }
    // Espera al commit que retira hidden antes de medir y alinear la ficha.
    const frame = window.requestAnimationFrame(scrollToReplicaCard);
    return () => window.cancelAnimationFrame(frame);
  }, [isVoiceInputOpen, scrollToReplicaCard]);
  useEffect(() => {
    // El envío integrado presupone el campo abierto en desktop, también al
    // ampliar una ventana que se montó con el formulario móvil cerrado.
    const media = window.matchMedia('(min-width: 1024px)');
    const openDesktopComposer = () => {
      // Con escenas cumplidas, primero se ven ellas y «Pasar al acto final», también
      // en escritorio (Carlos, 30 nov 2026, noche). Y quien todavía no deja
      // ninguna réplica ve primero el botón «Puedes empezar por el final», en
      // escritorio igual que en teléfono (Carlos, 1 dic 2026, noche: «En ambos
      // casos, el botón que abre la ficha sin voces»). Solo quien ya dejó la
      // suya encuentra el campo abierto, con su devolución, como antes.
      if (media.matches && actoFinalTransformado && !hayEscenasCumplidas() && !telonEnCurso()) setIsVoiceInputOpen(true);
    };
    openDesktopComposer();
    if (media.addEventListener) {
      media.addEventListener('change', openDesktopComposer);
      return () => media.removeEventListener('change', openDesktopComposer);
    }
    media.addListener(openDesktopComposer);
    return () => media.removeListener(openDesktopComposer);
  }, [actoFinalTransformado]);
  // La pregunta solo se detiene cuando llega un borrador con su palabra. Del
  // 19 nov al mediodía se detenía también en la palabra de la última réplica;
  // Carlos: «Me sacó de onda que la pregunta ya no se rotara». Ahora lo que
  // cambia con cada forma es el recuadro, desde las esferas de arriba.
  const terminoDeLaPregunta = terminoFijado;
  const currentProvocaTitleTerm = terminoDeLaPregunta ?? PROVOCA_TITLE_TERMS[provocaTitleTermIndex];
  // Quien llega del pozo con «otra» —ninguna de las siete se acercó— no recibe
  // una palabra de la obra en la pregunta, sino la pregunta abierta (Carlos, 15
  // nov 2026).
  const preguntaDeLaReplica = terminoDeLaPregunta === FUERA_DE_LA_LISTA
    ? PREGUNTA_FUERA_DE_LA_LISTA
    : `¿Qué te provoca ${currentProvocaTitleTerm}?`;
  const isEscucharButtonDisabled = isSilvestreThinking || isSilvestrePlaying;
  const voicesPool = approvedTestimonials.length > 0 ? approvedTestimonials : fallbackTestimonials;
  const rankedVoicesPool = useMemo(() => {
    const rankedPublic = voicesPool.length
      ? [...voicesPool]
          .map((voice, index) => ({
            voice,
            index,
            pulseCount: Number(voiceLikeCountsById[String(voice?.sourceId || '')] ?? 0),
          }))
          .sort((a, b) => (b.pulseCount - a.pulseCount) || (a.index - b.index))
          .map((entry) => entry.voice)
      : [];

    // Las propias en revisión van al frente: aún no tienen pulsos y el ranking
    // las hundiría justo cuando su autor quiere escucharlas.
    return [...pendingTestimonials, ...rankedPublic];
  }, [pendingTestimonials, voiceLikeCountsById, voicesPool]);
  const canRefreshVoices = rankedVoicesPool.length > 1;
  const visibleTestimonials = useMemo(() => {
    if (!rankedVoicesPool.length) return [];

    const total = rankedVoicesPool.length;
    const startIndex = ((visibleVoiceCursor % total) + total) % total;
    const first = rankedVoicesPool[startIndex];
    const firstIsLarge = isLargeVoiceCard(first);

    if (firstIsLarge || total === 1) {
      return [{ ...first, displayVariant: 'large' }];
    }

    return [{ ...first, displayVariant: 'small' }].slice(0, PROVOCA_VISIBLE_VOICE_CARDS);
  }, [rankedVoicesPool, visibleVoiceCursor]);
  const visibleVoiceRefreshStep = Math.max(visibleTestimonials.length, 1);

  const isEscucharButtonActive =
    isSilvestreThinking || isSilvestrePlaying || Boolean(pendingSilvestreAudioUrl);
  const formattedResponseCountdown = `${String(Math.floor(responseCountdownSeconds / 60)).padStart(2, '0')}:${String(
    responseCountdownSeconds % 60
  ).padStart(2, '0')}`;
  const escucharStatusLabel = isSilvestrePlaying
    ? `Te estoy respondiendo · ${formattedResponseCountdown}`
    : pendingSilvestreAudioUrl
      ? 'Reproducir respuesta'
      : isSilvestreThinking
        ? silvestreThinkingMessage
        : '"Quiero más drama"';
  const escucharButtonVisualLabel =
    pendingSilvestreAudioUrl && !isSilvestrePlaying ? 'Reproducir' : escucharStatusLabel;

  useEffect(() => {
    return () => {
      if (responseCountdownRef.current) {
        clearInterval(responseCountdownRef.current);
      }
      Object.values(pulseDeltaTimeoutsRef.current).forEach((timeoutId) => {
        clearTimeout(timeoutId);
      });
      pulseDeltaTimeoutsRef.current = {};
    };
  }, []);

  const handleOpenObraInfo = useCallback(() => {
    obraInfoScrollRef.current = window.scrollY;
    setIsObraInfoOpen(true);
  }, []);
  const handleCloseObraInfo = useCallback(() => setIsObraInfoOpen(false), []);
  const handleCloseListenLimit = useCallback(() => setIsListenLimitOpen(false), []);

  // Misma ruta que el buscador: navegar no lo remonta, por eso Blog.jsx escucha
  // el cambio de query en vez de leer el parámetro solo al montar.
  const handleAskApuntador = useCallback(() => {
    setIsListenLimitOpen(false);
    navigate(`/?apuntador_q=${encodeURIComponent(PROVOCA_APUNTADOR_QUESTION)}#dialogo-critico`);
  }, [navigate]);

  useEffect(() => {
    if (!isObraInfoOpen && obraInfoScrollRef.current === null) return undefined;
    const frame = window.requestAnimationFrame(() => {
      if (isObraInfoOpen) {
        if (!isProvocaDesktopViewport()) scrollToReplicaCard();
        obraInfoRef.current?.focus({ preventScroll: true });
      } else {
        if (!isProvocaDesktopViewport()) {
          window.scrollTo({ top: obraInfoScrollRef.current, behavior: 'instant' });
        }
        obraInfoTriggerRef.current?.focus({ preventScroll: true });
        obraInfoScrollRef.current = null;
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isObraInfoOpen, scrollToReplicaCard]);

  useEffect(() => {
    const userId = user?.id ?? null;
    setSubmitCooldownKey(getProvocaSubmitCooldownKey(userId));
    setListenCooldownKey(getProvocaListenCooldownKey(userId));
    setListenCountKey(getProvocaListenCountKey(userId));
    const likedKey = getProvocaLikedVoicesKey(userId);
    setLikedVoicesStorageKey(likedKey);
    if (!likedKey) {
      setLikedVoiceIds([]);
      return;
    }
    try {
      const parsed = JSON.parse(safeGetItem(likedKey) || '[]');
      setLikedVoiceIds(Array.isArray(parsed) ? parsed.map((id) => String(id || '')).filter(Boolean) : []);
    } catch {
      setLikedVoiceIds([]);
    }
  }, [user?.id]);

  // La pregunta rota solo con La Réplica a la vista (auditoría de eficiencia,
  // 4 dic 2026): antes el reloj seguía toda la visita y volvía a pintar esta
  // sección cada 3,8 s aunque nadie la viera.
  const [replicaALaVista, setReplicaALaVista] = useState(true);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const nodo = escenarioRef.current ?? document.getElementById('provoca');
    if (!nodo) return undefined;
    const observador = new IntersectionObserver((entradas) => {
      setReplicaALaVista(Boolean(entradas[entradas.length - 1]?.isIntersecting));
    });
    observador.observe(nodo);
    return () => observador.disconnect();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (prefersReducedMotion || terminoDeLaPregunta || !replicaALaVista) return undefined;

    const intervalId = window.setInterval(() => {
      setProvocaTitleTermIndex((previous) => (previous + 1) % PROVOCA_TITLE_TERMS.length);
    }, PROVOCA_TITLE_ROTATION_MS);

    return () => window.clearInterval(intervalId);
  }, [terminoDeLaPregunta, replicaALaVista]);

  useEffect(() => {
    audioDurationRef.current = silvestreAudioDuration;
  }, [silvestreAudioDuration]);

  useEffect(() => {
    // El contador refleja el tiempo restante de reproducción, no la espera del API.
    // La duración se lee de un ref, no de la dependencia: si viniera en las deps,
    // el metadato que llega DESPUÉS de arrancar el audio volvería a ejecutar este
    // efecto y reiniciaría la cuenta a mitad de la reproducción.
    const measured = audioDurationRef.current;
    const totalSeconds =
      Number.isFinite(measured) && measured > 0
        ? Math.ceil(measured)
        : PROVOCA_RESPONSE_ESTIMATE_SECONDS;

    if (!isSilvestrePlaying) {
      if (responseCountdownRef.current) {
        clearInterval(responseCountdownRef.current);
        responseCountdownRef.current = null;
      }
      setResponseCountdownSeconds(totalSeconds);
      return;
    }

    setResponseCountdownSeconds(totalSeconds);
    if (responseCountdownRef.current) {
      clearInterval(responseCountdownRef.current);
    }

    responseCountdownRef.current = setInterval(() => {
      setResponseCountdownSeconds((previous) => {
        if (previous <= 1) {
          if (responseCountdownRef.current) {
            clearInterval(responseCountdownRef.current);
            responseCountdownRef.current = null;
          }
          return 0;
        }
        return previous - 1;
      });
    }, 1000);

    return () => {
      if (responseCountdownRef.current) {
        clearInterval(responseCountdownRef.current);
        responseCountdownRef.current = null;
      }
    };
  }, [isSilvestrePlaying]);

  // Después de la réplica, sin confeti: la vista va a las voces (Carlos, 1 dic
  // 2026, noche: «no es una fiesta»; «sí, quítalo y lleva la vista a las
  // voces»). En teléfono quedan debajo del campo; en escritorio ya están a un
  // lado y no se mueve nada.
  const llevarLaVistaALasVoces = useCallback(() => {
    window.setTimeout(() => {
      const voces = document.querySelector('#provoca .provoca-stage-response');
      if (!voces) return;
      const arriba = voces.getBoundingClientRect().top;
      const orilla = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 80;
      if (arriba >= orilla - 4 && arriba <= window.innerHeight * 0.55) return;
      voces.scrollIntoView({ behavior: prefersReducedMotion ? 'instant' : 'smooth', block: 'start' });
    }, 500);
  }, [prefersReducedMotion]);

  const persistLikedVoiceIds = useCallback((nextIds) => {
    const normalized = Array.from(
      new Set((Array.isArray(nextIds) ? nextIds : []).map((id) => String(id || '')).filter(Boolean))
    );
    setLikedVoiceIds(normalized);
    if (likedVoicesStorageKey) {
      safeSetItem(likedVoicesStorageKey, JSON.stringify(normalized));
    }
  }, [likedVoicesStorageKey]);

  const showPulseDelta = useCallback((perspectiveId) => {
    if (!perspectiveId) return;
    setPulseDeltaById((previous) => ({ ...previous, [perspectiveId]: '+1' }));
    const currentTimeout = pulseDeltaTimeoutsRef.current[perspectiveId];
    if (currentTimeout) {
      clearTimeout(currentTimeout);
    }
    pulseDeltaTimeoutsRef.current[perspectiveId] = setTimeout(() => {
      setPulseDeltaById((previous) => {
        if (!previous[perspectiveId]) return previous;
        const next = { ...previous };
        delete next[perspectiveId];
        return next;
      });
      delete pulseDeltaTimeoutsRef.current[perspectiveId];
    }, 1300);
  }, []);

  useEffect(() => {
    const stored = safeGetItem(PROVOCA_DRAFT_KEY);
    if (!stored) {
      return;
    }
    try {
      const parsed = JSON.parse(stored);
      if (parsed?.quote) setVoiceDraft(parsed.quote);
      if (parsed?.huella) setHuellaDeOrigen(parsed.huella);
      if (parsed?.termino) setTerminoFijado(parsed.termino);
      if (parsed?.borradorId) setBorradorId(parsed.borradorId);
      if (parsed?.portal) setBorradorPortal(parsed.portal);
      if (Array.isArray(parsed?.formas) && parsed.formas.length > 1) setBorradorFormas(parsed.formas);
      // El borrador que trae forma es el del pozo: también al volver de
      // iniciar sesión, la réplica se presenta en foco.
      if (parsed?.portal && parsed?.quote) setLlegoDelPozo(true);
      if (parsed?.name) setVoiceName(parsed.name);
      if (parsed?.role) setVoiceRole(parsed.role);
      const hasDraft = parsed?.quote || parsed?.name || parsed?.role;
      const shouldAutoOpen =
        typeof window !== 'undefined' && decodeURIComponent(window.location.hash || '') === '#provoca';
      if (hasDraft && shouldAutoOpen && !telonEnCurso()) {
        setIsVoiceInputOpen(true);
      }
    } catch {
      safeRemoveItem(PROVOCA_DRAFT_KEY);
    }
  }, []);

  useEffect(() => {
    const handleProvocaDraft = (e) => {
      const quote = e.detail?.quote ?? '';
      if (quote) setVoiceDraft(quote);
      if (e.detail?.huella) setHuellaDeOrigen(e.detail.huella);
      if (e.detail?.termino) setTerminoFijado(e.detail.termino);
      if (e.detail?.borradorId) setBorradorId(e.detail.borradorId);
      if (e.detail?.portal) setBorradorPortal(e.detail.portal);
      if (e.detail?.portal) setBorradorFormas(Array.isArray(e.detail?.formas) && e.detail.formas.length > 1 ? e.detail.formas : null);
      if (e.detail?.portal) setLlegoDelPozo(true);
      // Con el telón del pozo en curso, el bloque espera su transformación.
      if (telonEnCurso()) return;
      setIsVoiceInputOpen(true);
      if (isVoiceInputOpen || isProvocaDesktopViewport()) {
        window.requestAnimationFrame(() => {
          scrollToReplicaCard();
          if (isProvocaDesktopViewport()) voiceTextareaRef.current?.focus({ preventScroll: true });
        });
      }
    };
    window.addEventListener('gatoencerrado:provoca-draft', handleProvocaDraft);
    return () => window.removeEventListener('gatoencerrado:provoca-draft', handleProvocaDraft);
  }, [isVoiceInputOpen, scrollToReplicaCard]);

  useEffect(() => {
    const payload = {
      quote: voiceDraft.trim(),
      name: voiceName.trim(),
      role: voiceRole.trim(),
      ...(huellaDeOrigen ? { huella: huellaDeOrigen } : {}),
      ...(terminoFijado ? { termino: terminoFijado } : {}),
      ...(borradorId ? { borradorId } : {}),
      ...(borradorPortal ? { portal: borradorPortal } : {}),
      ...(borradorPortal && borradorFormas ? { formas: borradorFormas } : {}),
      updatedAt: new Date().toISOString(),
    };
    if (!payload.quote && !payload.name && !payload.role) {
      safeRemoveItem(PROVOCA_DRAFT_KEY);
      return;
    }
    safeSetItem(PROVOCA_DRAFT_KEY, JSON.stringify(payload));
  }, [voiceDraft, voiceName, voiceRole, huellaDeOrigen, terminoFijado, borradorId, borradorPortal, borradorFormas]);

  useEffect(() => {
    let cancelled = false;
    const loadApproved = async () => {
      try {
        const { data, error } = await fetchApprovedAudiencePerspectives(PROVOCA_APPROVED_FETCH_LIMIT);
        if (cancelled || error || !Array.isArray(data) || data.length === 0) {
          return;
        }

        const mapped = data
          .map((item, index) => {
            const normalizedQuote = typeof item?.quote === 'string' ? item.quote.trim() : '';
            if (!normalizedQuote) return null;
            return {
              id: item?.id ? `approved-${item.id}` : `approved-fallback-${index}`,
              sourceId: item?.id ? String(item.id) : null,
              quote: normalizedQuote.startsWith('“') ? normalizedQuote : `“${normalizedQuote}”`,
              author: item?.author_name || 'Voz del público',
              role: item?.author_role || 'Perspectiva compartida',
            };
          })
          .filter(Boolean);

        if (!cancelled && mapped.length > 0) {
          setApprovedTestimonials(mapped);
          setVisibleVoiceCursor(0);
        }
      } catch (error) {
        console.error('[Provoca] No se pudieron cargar perspectivas aprobadas:', error);
      }
    };
    loadApproved();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadPendingPerspectives = useCallback(async () => {
    try {
      const { data, error } = await fetchMyPendingPerspectives(5);
      if (error || !Array.isArray(data)) {
        setPendingTestimonials([]);
        return;
      }

      const mapped = data
        .map((item, index) => {
          const normalizedQuote = typeof item?.quote === 'string' ? item.quote.trim() : '';
          if (!normalizedQuote) return null;
          return {
            id: item?.id ? `pending-${item.id}` : `pending-fallback-${index}`,
            sourceId: item?.id ? String(item.id) : null,
            quote: normalizedQuote.startsWith('“') ? normalizedQuote : `“${normalizedQuote}”`,
            author: item?.author_name || 'Tu voz',
            role: item?.author_role || 'Perspectiva compartida',
            isPending: true,
          };
        })
        .filter(Boolean);

      setPendingTestimonials(mapped);
    } catch (error) {
      console.error('[Provoca] No se pudieron cargar perspectivas en revisión:', error);
      setPendingTestimonials([]);
    }
  }, []);

  useEffect(() => {
    void loadPendingPerspectives();
  }, [loadPendingPerspectives, user?.id]);

  useEffect(() => {
    let cancelled = false;
    const perspectiveIds = voicesPool
      .map((voice) => String(voice?.sourceId || '').trim())
      .filter(Boolean);

    if (!perspectiveIds.length) {
      setVoiceLikeCountsById({});
      return () => {
        cancelled = true;
      };
    }

    const loadPulseCounts = async () => {
      const { countsById, error } = await getAudiencePerspectiveLikeCounts(perspectiveIds);
      if (cancelled) return;
      if (error) {
        console.error('[Provoca] No se pudieron cargar los pulsos por voz:', error);
      }
      setVoiceLikeCountsById((previous) => ({ ...previous, ...countsById }));
    };

    loadPulseCounts();
    return () => {
      cancelled = true;
    };
  }, [voicesPool]);

  const handleRefreshVoices = useCallback(() => {
    if (!canRefreshVoices) return;
    stopSilvestreResponse();
    setReplicaEnElRecuadro(null);
    setMiraOtrasVoces(true);
    setVisibleVoiceCursor((previous) => (previous + visibleVoiceRefreshStep) % rankedVoicesPool.length);
  }, [canRefreshVoices, rankedVoicesPool.length, stopSilvestreResponse, visibleVoiceRefreshStep]);

  const handleVoicePulse = useCallback(async (voice) => {
    const perspectiveId = String(voice?.sourceId || '').trim();
    if (!perspectiveId) {
      toast({ description: 'Este testimonio aún no admite pulso.' });
      return;
    }

    const alreadyLiked = likedVoiceIds.includes(perspectiveId);
    const status = voiceLikeStatusById[perspectiveId];
    if (alreadyLiked || status === 'loading') return;

    setVoiceLikeStatusById((previous) => ({ ...previous, [perspectiveId]: 'loading' }));
    const { success, error } = await recordAudiencePerspectiveLike({ perspectiveId, user });
    if (!success) {
      console.error('[Provoca] No se pudo registrar el pulso:', error);
      toast({ description: 'No pudimos registrar el pulso. Intenta de nuevo más tarde.' });
      setVoiceLikeStatusById((previous) => ({ ...previous, [perspectiveId]: 'idle' }));
      return;
    }

    setVoiceLikeCountsById((previous) => ({
      ...previous,
      [perspectiveId]: Number(previous[perspectiveId] ?? 0) + 1,
    }));
    persistLikedVoiceIds([...likedVoiceIds, perspectiveId]);
    showPulseDelta(perspectiveId);
    setVoiceLikeStatusById((previous) => ({ ...previous, [perspectiveId]: 'success' }));
  }, [likedVoiceIds, persistLikedVoiceIds, showPulseDelta, user, voiceLikeStatusById]);

  // Corregir la huella guardada con lo que la persona dejó en el editor. Sólo
  // cuando el texto cambió: publicar sin tocar nada no es corregir.
  const corregirHuellaGuardada = useCallback(async (textoPublicado) => {
    if (!huellaDeOrigen?.sessionId || !huellaDeOrigen?.anonId) return;
    if (!textoPublicado || textoPublicado === huellaDeOrigen.original) return;
    try {
      await fetch(`${OBRA_API_URL}/api/huella/${encodeURIComponent(huellaDeOrigen.sessionId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          anon_id: huellaDeOrigen.anonId,
          [huellaDeOrigen.campo]: textoPublicado,
        }),
      });
      setHuellaDeOrigen((previo) => (previo ? { ...previo, original: textoPublicado } : previo));
    } catch {
      // Si falla, lo publicado sigue en pie y la huella queda como estaba: no
      // se pierde nada, sólo no se corrigió.
    }
  }, [huellaDeOrigen]);

  // La segunda versión del dato (D-45, 25 oct 2026): lo que publicó, guardado
  // junto a lo que el gato propuso. Si falla, lo publicado sigue en pie.
  const registrarPublicadoEnBorrador = useCallback(async (textoPublicado, perspectiveId = null) => {
    if (!borradorId || !huellaDeOrigen?.anonId || !textoPublicado) return;
    try {
      await fetch(`${OBRA_API_URL}/api/huella/ultima-pregunta/${encodeURIComponent(borradorId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          anon_id: huellaDeOrigen.anonId,
          publicado_texto: textoPublicado,
          publicado_termino: terminoFijado,
          ...(perspectiveId ? { perspective_id: perspectiveId } : {}),
        }),
      });
    } catch {}
  }, [borradorId, huellaDeOrigen, terminoFijado]);

  const retirarHuellaGuardada = useCallback(async () => {
    if (!huellaDeOrigen?.anonId) return;
    try {
      const res = await fetch(`${OBRA_API_URL}/api/huella`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ anon_id: huellaDeOrigen.anonId }),
      });
      if (!res.ok) throw new Error();
      // Lo retirado tampoco puede seguir esperando en el editor.
      setVoiceDraft('');
      setHuellaDeOrigen(null);
      setTerminoFijado(null);
      setBorradorId(null);
      safeRemoveItem(PROVOCA_DRAFT_KEY);
      try {
        const claves = [];
        for (let i = 0; i < localStorage.length; i += 1) {
          const k = localStorage.key(i);
          if (k && k.startsWith('gatoencerrado:resonance:')) claves.push(k);
        }
        claves.forEach((k) => localStorage.removeItem(k));
      } catch {}
      toast({ description: 'Lo que escribiste se retiró. Ya no está en la investigación ni en ningún corpus.' });
    } catch {
      toast({ description: 'No se pudo retirar lo que escribiste ahora. Inténtalo de nuevo más tarde.' });
    }
  }, [huellaDeOrigen, toast]);

  // La devolución: sólo la ve quien acaba de publicar en esta visita. No es una
  // invitación a conocer la causa; es decirle qué falta para que su palabra llegue.
  // Guarda además de dónde vino: 'recorrido' si la réplica traía huella (la persona
  // dio dos veces: al entrar y al volver), 'directo' si escribió en frío.
  const [acabaDePublicar, setAcabaDePublicar] = useState(false);

  // "Antes de irte" puede no estar montada todavía: se deja la petición en
  // sessionStorage, se pide el revelado y se avisa por si ya está a la escucha.
  const irAImpulsa = useCallback(() => {
    try { window.sessionStorage.setItem('gatoencerrado:abrir-impulsa', '1'); } catch {}
    window.dispatchEvent(new CustomEvent('gatoencerrado:reveal-before-leaving'));
    window.dispatchEvent(new CustomEvent('gatoencerrado:abrir-impulsa'));
    // La sección se monta en diferido, al acercarse: este primer scroll la alcanza
    // (su marcador de espera ya lleva el id) y al montar ella misma se acomoda.
    window.setTimeout(() => {
      document.getElementById('conoce-sistema')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 150);
  }, []);

  const handleSubmitVoice = useCallback(async () => {
    // Sin candado antes de la réplica (Carlos, 1 dic 2026, noche): la sesión
    // se pide después, con «Al entrar, tu texto…».
    const rawQuote = voiceDraft.trim();
    const rawName = voiceName.trim();
    const rawRole = voiceRole.trim();

    // La palabra de la obra va en primera persona en la réplica (19 nov 2026).
    const quote = palabraEnPrimeraPersona(rawQuote.replace(/[\u0000-\u001F\u007F]/g, ''));
    const authorName = (rawName || 'Voz del público').replace(/[\u0000-\u001F\u007F]/g, '');
    const authorRole = rawRole ? rawRole.replace(/[\u0000-\u001F\u007F]/g, '') : '';

    if (!quote || quote.length < 10) {
      toast({ description: 'Comparte una perspectiva un poco más completa.' });
      return;
    }

    if (quote.length > PROVOCA_QUOTE_MAX_CHARS) {
      toast({ description: `Tu texto es muy largo. Máximo ${PROVOCA_QUOTE_MAX_CHARS} caracteres.` });
      return;
    }

    if (authorName.length > PROVOCA_NAME_MAX_CHARS) {
      toast({ description: `Tu nombre es muy largo. Máximo ${PROVOCA_NAME_MAX_CHARS} caracteres.` });
      return;
    }

    if (authorRole && authorRole.length > PROVOCA_ROLE_MAX_CHARS) {
      toast({ description: `Tu rol/ciudad es muy largo. Máximo ${PROVOCA_ROLE_MAX_CHARS} caracteres.` });
      return;
    }

    if (isSubmittingVoice) return;

    if (submitCooldownKey) {
      const last = Number(safeGetItem(submitCooldownKey) || '0');
      const now = Date.now();
      if (last && now - last < PROVOCA_SUBMIT_COOLDOWN_MS) {
        const waitSeconds = Math.ceil((PROVOCA_SUBMIT_COOLDOWN_MS - (now - last)) / 1000);
        toast({ description: `Espera ${waitSeconds}s antes de enviar otra vez.` });
        return;
      }
    }

    setIsSubmittingVoice(true);
    let submitError = null;
    let perspectivePublicadaId = null;
    // De dónde viene la réplica (D-45, nota del 14 dic 2026): del borrador del
    // pozo, del pozo sin borrador, o de ninguna forma (en frío; entonces solo
    // cuenta la emoción que escogió, el término). Nada le inventa una forma.
    const formasDeOrigen = borradorPortal
      ? (borradorFormas?.length > 1 && borradorFormas[borradorFormas.length - 1] === borradorPortal ? borradorFormas : [borradorPortal])
      : leerFormasDeOrigen();
    const formaDeOrigen = formasDeOrigen[formasDeOrigen.length - 1] ?? null;
    try {
      const { data, error } = await submitAudiencePerspective({
        quote,
        authorName,
        authorRole: authorRole || null,
        honeypot: voiceTrap,
        metadata: {
          source: 'provoca_section',
          user_id: user?.id ?? null,
          anon_id: ensureAnonId() ?? null,
          ...(borradorId ? { borrador_id: borradorId } : {}),
          ...(terminoFijado ? { termino: terminoFijado } : {}),
          formas: formasDeOrigen,
        },
      });
      submitError = error;
      if (!error) perspectivePublicadaId = typeof data === 'string' ? data : (data?.id ?? null);
    } catch (error) {
      submitError = error;
    } finally {
      setIsSubmittingVoice(false);
    }

    if (submitError) {
      toast({ description: getProvocaSubmitErrorMessage(submitError) });
      return;
    }

    if (submitCooldownKey) {
      safeSetItem(submitCooldownKey, String(Date.now()));
    }

    // La voz recién enviada queda en revisión: recargarla la coloca al frente del
    // pool para que su autor pueda pedirle la réplica de inmediato.
    await loadPendingPerspectives();
    setVisibleVoiceCursor(0);

    const shouldPromptLogin = !user?.email;
    llevarLaVistaALasVoces();
    setAcabaDePublicar(huellaDeOrigen ? 'recorrido' : 'directo');
    setVoiceRole('');
    setVoiceTrap('');
    if (shouldPromptLogin) {
      setVoiceName('');
    } else {
      setVoiceName(authorName);
    }
    // Lo que se publicó es también la versión corregida de la huella: editar
    // aquí ya no cambia sólo lo que se publica (D-38).
    void corregirHuellaGuardada(quote);
    void registrarPublicadoEnBorrador(quote, perspectivePublicadaId);
    // Queda en «Tus réplicas» con su forma, y en el recuadro, para escucharla
    // con la voz de la obra (19 nov 2026).
    anotarMiReplica({ portal: formaDeOrigen, formas: formasDeOrigen, texto: quote, termino: terminoFijado, perspectiveId: perspectivePublicadaId, nombre: authorName });
    olvidarFormasDeOrigen();
    setReplicaEnElRecuadro({
      id: perspectivePublicadaId || `local-${Date.now()}`,
      perspectiveId: perspectivePublicadaId != null ? String(perspectivePublicadaId) : null,
      portal: formaDeOrigen,
      ...(formasDeOrigen.length > 1 ? { formas: formasDeOrigen } : {}),
      texto: quote,
      nombre: authorName,
      etiqueta: 'Solo tú ves esto · en revisión',
    });
    setHuellaDeOrigen(null);
    setTerminoFijado(null);
    setBorradorId(null);
    setBorradorPortal(null);
    setBorradorFormas(null);
    safeRemoveItem(PROVOCA_DRAFT_KEY);
    // La ficha queda abierta para mostrar la voz recién enviada y su devolución.
    setVoiceDraft('');
    setIsVoiceInputOpen(true);
    // Si otra forma dejó su borrador pendiente, entra ahora a la caja: cada
    // forma guarda el suyo (19 nov 2026).
    const pendiente = siguienteBorradorPendiente();
    if (pendiente) {
      setVoiceDraft(pendiente.quote);
      setHuellaDeOrigen(pendiente.huella ?? null);
      setTerminoFijado(pendiente.termino ?? null);
      setBorradorId(pendiente.borradorId ?? null);
      setBorradorPortal(pendiente.portal);
      setBorradorFormas(Array.isArray(pendiente.formas) && pendiente.formas.length > 1 ? pendiente.formas : null);
    }
  }, [
    corregirHuellaGuardada,
    registrarPublicadoEnBorrador,
    llevarLaVistaALasVoces,
    huellaDeOrigen,
    borradorPortal,
    borradorFormas,
    terminoFijado,
    isSubmittingVoice,
    loadPendingPerspectives,
    user,
    voiceDraft,
    voiceName,
    voiceRole,
    voiceTrap,
    submitCooldownKey,
  ]);

  useEffect(() => {
    if (!isVoiceInputOpen) {
      return;
    }
    if (voiceName.trim()) {
      return;
    }
    const suggestedName =
      user?.user_metadata?.alias ||
      user?.user_metadata?.full_name ||
      user?.email?.split('@')?.[0] ||
      '';
    if (suggestedName) {
      setVoiceName(suggestedName);
    }
  }, [isVoiceInputOpen, user, voiceName]);

  const handleOpenReplica = useCallback(() => {
    if (isSubmittingVoice) return;
    setIsVoiceInputOpen(true);
  }, [isSubmittingVoice]);
  const abrirConTransformacion = useCallback(() => {
    if (isSubmittingVoice) return;
    const contenedor = contenedorDeEscenasRef.current;
    const escenario = escenarioRef.current;
    if (!contenedor || !escenario || prefersReducedMotion) {
      setIsVoiceInputOpen(true);
      return;
    }
    setEscenasSeVan(true);
    window.setTimeout(() => {
      const re = escenario.getBoundingClientRect();
      const rc = contenedor.getBoundingClientRect();
      setFantasma({
        desde: { top: rc.top - re.top, left: rc.left - re.left, width: rc.width, height: rc.height, borderRadius: 18 },
        hasta: null,
        llego: false,
      });
      abriendoConTransformacionRef.current = true;
      setIsVoiceInputOpen(true);
      setEscenasSeVan(false);
    }, 420);
  }, [isSubmittingVoice, prefersReducedMotion]);
  // Ya abierto el bloque (oculto), se mide a dónde viaja la caja.
  useLayoutEffect(() => {
    if (!fantasma || fantasma.hasta || !isVoiceInputOpen) return;
    const escenario = escenarioRef.current;
    const bloque = replicaCardRef.current;
    if (!escenario || !bloque) { setFantasma(null); return; }
    const re = escenario.getBoundingClientRect();
    const rb = bloque.getBoundingClientRect();
    setFantasma((f) => (f ? { ...f, hasta: { top: rb.top - re.top, left: rb.left - re.left, width: rb.width, height: rb.height, borderRadius: 13.6 } } : f));
  }, [fantasma, isVoiceInputOpen]);
  useEffect(() => {
    if (!fantasma?.llego) return undefined;
    const t = window.setTimeout(() => setFantasma(null), 520);
    return () => window.clearTimeout(t);
  }, [fantasma?.llego]);
  const bloqueEnTransformacion = Boolean(fantasma && !fantasma.llego);
  // El telón del pozo deja el sitio en la entrada y, ya a la vista, pide la
  // transformación.
  const abrirConTransformacionRef = useRef(abrirConTransformacion);
  abrirConTransformacionRef.current = abrirConTransformacion;
  useEffect(() => {
    // La entrada ya no cierra la tarjeta (10 dic 2026: siempre a la vista).
    const aLaEntrada = () => {};
    const desdeElPozo = () => {
      if (!hayEscenasCumplidas()) { setIsVoiceInputOpen(true); return; }
      abrirConTransformacionRef.current();
    };
    window.addEventListener('gatoencerrado:replica-a-la-entrada', aLaEntrada);
    window.addEventListener('gatoencerrado:replica-desde-el-pozo', desdeElPozo);
    return () => {
      window.removeEventListener('gatoencerrado:replica-a-la-entrada', aLaEntrada);
      window.removeEventListener('gatoencerrado:replica-desde-el-pozo', desdeElPozo);
    };
  }, []);

  // La réplica que se toca en «Tus réplicas» ocupa el recuadro de la derecha,
  // donde se escucha con la voz de la obra; el texto no se repite a la
  // izquierda (Carlos, 19 nov 2026).
  const nombreDeLaForma = (portal) => CATALOG.find((f) => f.key === portal)?.form ?? null;
  // Con varias formas, todas: «El riesgo, La pregunta y La escritura».
  const nombresDeLaReplica = (r) => {
    const nombres = formasDe(r).map(nombreDeLaForma).filter(Boolean);
    if (!nombres.length) return null;
    try { return new Intl.ListFormat('es', { type: 'conjunction' }).format(nombres); } catch { return nombres.join(' y '); }
  };
  // Ya transformado el acto final, el recuadro es de la comunidad: sus réplicas
  // se ven y se editan en «Armar mi texto», esfera por esfera (Carlos, 19 nov
  // 2026: «ya no estaría viendo su réplica en el recuadro. Ya lo estaría viendo
  // en armar mi texto»). Solo la que acaba de publicar aparece ahí, en la caja
  // de «Solo tú ves esto · en revisión».
  const replicaMostrada = replicaEnElRecuadro;
  const vozEnElRecuadro = replicaMostrada ? {
    id: `mia-${replicaMostrada.id}`,
    sourceId: null,
    quote: `“${replicaMostrada.texto}”`,
    author: replicaMostrada.nombre || voiceName.trim() || 'Tú',
    // La escrita en frío ya no dice de dónde viene (19 nov 2026).
    role: nombresDeLaReplica(replicaMostrada) ?? '',
    isPending: true,
    // Texto de Claude, por revisar: «Tu réplica · <forma>».
    etiqueta: replicaMostrada.etiqueta
      ?? (nombresDeLaReplica(replicaMostrada) ? `Tu réplica · ${nombresDeLaReplica(replicaMostrada)}` : 'Tu réplica'),
    displayVariant: 'large',
  } : null;
  // Las voces de los demás, ya transformado el acto final: el recuadro dice
  // solo «Réplicas de la comunidad» (Carlos, 19 nov 2026: «que cuando se
  // seleccione el signo de comillas… no diga tu réplica y tampoco diga de dónde
  // viene. Simplemente "Réplicas de la comunidad"»).
  const enComunidad = actoFinalTransformado && !vozEnElRecuadro;
  // Las voces de los demás esperan a que la persona deje la suya (Carlos, 1 dic
  // 2026, noche: «preséntalo sin las voces de los demás. Que se muestren
  // después de que el usuario registra su réplica… así evito lo de la
  // contaminación, tanto la visual como la del usuario que va a empezar apenas
  // el recorrido por sus formas»). Al llegar del pozo ya pasaba (focoDelPozo),
  // y ahí el recuadro sigue vacío, como se aprobó el 30 nov.
  const vocesEsperan = !focoDelPozo && !replicaEnElRecuadro && !actoFinalTransformado && !acabaDePublicar;
  // La cuenta se pide del otro lado de la ficha, en «Tu texto» (Carlos, 1 dic
  // 2026, noche: «El botón de armar mi texto activa un pequeño efecto como de
  // flip. Entonces eso vamos a hacer cuando el usuario no esté autenticado»).
  // Junto a las voces ya no hay tarjeta ni hint: quien no tiene escenas
  // cumplidas entra desde el programa de mano.
  // «Requiere sesión»: el hint de «Armar mi texto» sin sesión, hasta que lo
  // toca la primera vez (Carlos: «que solo aparece la primera vez»).
  const [requiereSesionVisto, setRequiereSesionVisto] = useState(
    () => safeGetItem('gatoencerrado:requiere-sesion-visto') === '1',
  );
  // La invitación a las escenas: después de la réplica, sin ninguna escena
  // cumplida (Carlos, 1 dic 2026, noche).
  const invitacionALasEscenas = (acabaDePublicar || actoFinalTransformado) && !conEscenas;
  // «sé parte de las escenas»: quien no ha hecho el Primer acto entra a él por
  // la misma puerta que «¿Comenzamos?» (fundido y camino de regreso); quien ya
  // lo hizo vuelve a las formas del Segundo acto.
  const irALasEscenas = useCallback(() => {
    if (safeGetItem('gatoencerrado:bienvenida-completed') === '1') {
      navigate({ hash: '#transmedia' });
      return;
    }
    if (typeof document !== 'undefined') document.documentElement.dataset.bienvenidaFade = 'true';
    setBienvenidaReturnPath(`${window.location.pathname}${window.location.search}${window.location.hash}`);
    window.setTimeout(() => navigate('/primeracto', { replace: true }), 450);
  }, [navigate]);
  // Quién ve La Réplica antes de escribir (Carlos, 1 dic 2026, noche). Una vez
  // por visita, cuando la sección entra a la vista, con el estado de la
  // persona; y otra cuando, tras su réplica, las voces de los demás se ven.
  const estadoAlVerLaReplica = useCallback(() => ({
    primer_acto: safeGetItem('gatoencerrado:bienvenida-completed') === '1',
    formas_en_curso: CATALOG
      .filter((f) => { const p = readResonanceProgress(f.key); return p.l1Done && !p.bitacoraDone; })
      .map((f) => f.key),
    escenas_cumplidas: leerEscenasCumplidas(),
    con_cuenta: Boolean(user),
    llego_del_pozo: Boolean(llegoDelPozo),
    replicas_previas: misReplicas.length,
    // Si la encontró en pausa, con el reloj del regreso (D-80, nota del 8 dic
    // 2026; Carlos, 9 dic: «Sí, agrega en_pausa al registro»).
    en_pausa: replicaEnPausa,
  }), [user, llegoDelPozo, misReplicas.length, replicaEnPausa]);
  const replicaVistaRegistrada = useRef(false);
  useEffect(() => {
    if (replicaVistaRegistrada.current || typeof IntersectionObserver === 'undefined') return undefined;
    const nodo = escenarioRef.current ?? document.getElementById('provoca');
    if (!nodo) return undefined;
    const observador = new IntersectionObserver((entradas) => {
      if (replicaVistaRegistrada.current || !entradas.some((e) => e.isIntersecting)) return;
      replicaVistaRegistrada.current = true;
      observador.disconnect();
      registrarReplicaVista(
        { momento: 'al_verla', voces_visibles: !vocesEsperan && !focoDelPozo, ...estadoAlVerLaReplica() },
        user?.id ?? null,
      );
    }, { threshold: 0.35 });
    observador.observe(nodo);
    return () => observador.disconnect();
  }, [estadoAlVerLaReplica, vocesEsperan, focoDelPozo, user?.id]);
  const vocesTrasSuReplicaRegistradas = useRef(false);
  useEffect(() => {
    // Las voces se ven justo después de la réplica; el login en línea va
    // debajo de ellas, no encima (1 dic 2026, noche).
    if (!acabaDePublicar || vocesTrasSuReplicaRegistradas.current) return;
    vocesTrasSuReplicaRegistradas.current = true;
    registrarReplicaVista(
      { momento: 'voces_tras_su_replica', voces_visibles: true, ...estadoAlVerLaReplica() },
      user?.id ?? null,
    );
  }, [acabaDePublicar, estadoAlVerLaReplica, user?.id]);
  const vocesEnElRecuadro = vozEnElRecuadro ? [vozEnElRecuadro] : visibleTestimonials;
  const llevarAlRecuadro = useCallback((replica) => {
    stopSilvestreResponse();
    setReplicaEnElRecuadro(replica);
  }, [stopSilvestreResponse]);
  // Después de publicar, en el lugar del formulario, las esferas de sus
  // réplicas (Carlos, 10 dic 2026, con maqueta): las encendidas llevan su
  // réplica de esa forma al recuadro de la derecha; «Leer otra» sigue con las
  // voces de la comunidad; «Armar mi texto» empieza con la que se tocó.
  const [esferaElegida, setEsferaElegida] = useState(null);
  const esferasEnElFormulario = formularioApagado && conEscenas && !replicaEnPausa;

  // La caja de la réplica crece con su texto (Carlos, 15 dic 2026, con captura
  // del iPhone): con alto fijo, el borrador largo se deslizaba por dentro y
  // pasaba por detrás de «Dejar mi réplica», que va dentro de la caja.
  const crecerConElTexto = useCallback((campo) => {
    if (!campo) return;
    campo.style.height = 'auto';
    campo.style.height = `${campo.scrollHeight + 2}px`;
  }, []);
  useLayoutEffect(() => {
    crecerConElTexto(voiceTextareaRef.current);
  }, [voiceDraft, crecerConElTexto]);

  // «Armar mi texto»: la ficha entera se da vuelta (Carlos, 19 nov 2026). El
  // otro lado conserva el alto de la ficha para que nada brinque alrededor.
  const abrirTuTexto = useCallback(() => {
    stopSilvestreResponse();
    setAltoDeLaFicha(fichaRef.current?.offsetHeight ?? null);
    setFichaVuelve(false);
    setLadoDelTexto(true);
    window.requestAnimationFrame(() => {
      replicaCardRef.current?.scrollIntoView({ behavior: prefersReducedMotion ? 'instant' : 'smooth', block: 'start' });
    });
  }, [prefersReducedMotion, stopSilvestreResponse]);
  const volverDeTuTexto = useCallback(() => {
    setLadoDelTexto(false);
    setFichaVuelve(true);
    // Al volver sigue «Armar mi texto»; «Sostener con mi huella» se quitó de
    // aquí (Carlos, 1 dic 2026, noche): la causa se encuentra en la Salida.
  }, []);
  // «Armar mi texto» sin sesión hace el mismo flip (Carlos, 1 dic 2026, noche:
  // «Se hace el flip y lo que se va a mostrar es esta versión repartida»): del
  // otro lado, «Tu texto» restringido y, a la derecha, la tarjeta para entrar.
  // La IA de «Tu texto» y el registro de sus gestos (D-76) van con la cuenta.
  // Si entra con Google o Apple, al volver «Tu texto» se abre solo.
  const armarMiTexto = useCallback(() => {
    if (!user) {
      safeSetItem(TU_TEXTO_TRAS_ENTRAR_KEY, String(Date.now()));
      safeSetItem('gatoencerrado:requiere-sesion-visto', '1');
      setRequiereSesionVisto(true);
    }
    abrirTuTexto();
  }, [user, abrirTuTexto]);
  useEffect(() => {
    if (!user) return;
    const marca = Number(safeGetItem(TU_TEXTO_TRAS_ENTRAR_KEY) || 0);
    if (!marca || !conEscenas || !(acabaDePublicar || actoFinalTransformado)) return;
    safeRemoveItem(TU_TEXTO_TRAS_ENTRAR_KEY);
    if (ladoDelTexto || Date.now() - marca > 15 * 60 * 1000) return;
    setIsVoiceInputOpen(true);
    abrirTuTexto();
  }, [user, conEscenas, acabaDePublicar, actoFinalTransformado, ladoDelTexto, abrirTuTexto]);
  // En las visitas siguientes, quien ya dejó su réplica y tiene escenas
  // cumplidas abre la ficha directo del lado de «Tu texto» (Carlos, 1 dic 2026,
  // noche: «después de que el usuario ya hizo su primera réplica, esto es lo que
  // va a ver. O sea, ya no se va a voltear la tarjeta»). Sus escenas y «Ahora te
  // toca…» se quedan a la entrada. Si trae la réplica de otra forma por
  // escribir, la ficha abre con el campo: es la escritura diferida (v10).
  const fichaAbiertaAntes = useRef(isVoiceInputOpen);
  useEffect(() => {
    const seAbrio = isVoiceInputOpen && !fichaAbiertaAntes.current;
    fichaAbiertaAntes.current = isVoiceInputOpen;
    if (!seAbrio || !conEscenas || !actoFinalTransformado || acabaDePublicar || traeBorradorDeOtraForma) return;
    setAltoDeLaFicha(null);
    setFichaVuelve(false);
    setLadoDelTexto(true);
  }, [isVoiceInputOpen, conEscenas, actoFinalTransformado, acabaDePublicar, traeBorradorDeOtraForma]);
  // «Compartirlo» se fue el 19 nov 2026: las dos salidas («Llevármelo» y
  // «Proponerlo para el blog») viven dentro de «Tu texto».
  const iniciarSesionDesdeElActoFinal = useCallback(() => {
    window.dispatchEvent(new CustomEvent('open-login-modal'));
  }, []);
  // En teléfono no cabe «Tus réplicas» junto al recuadro: el enlace del pie
  // sube a ellas (Carlos, 19 nov 2026).

  const handleListenToObra = useCallback(async (voice) => {
    if (pendingSilvestreAudioUrl) {
      await handlePlayPendingAudio();
      return;
    }

    if (isSilvestreThinking || isSilvestrePlaying) return;

    // El tope se revisa antes que el cooldown: a quien ya llegó al límite no le
    // sirve saber cuántos segundos faltan, le sirve la puerta al Apuntador.
    if (
      !hasProvocaDevBypass() &&
      readProvocaListenCount(listenCountKey).count >= PROVOCA_LISTEN_MAX_PER_WINDOW
    ) {
      setIsListenLimitOpen(true);
      return;
    }

    if (listenCooldownKey) {
      const last = Number(safeGetItem(listenCooldownKey) || '0');
      const now = Date.now();
      if (last && now - last < PROVOCA_LISTEN_COOLDOWN_MS) {
        const waitSeconds = Math.ceil((PROVOCA_LISTEN_COOLDOWN_MS - (now - last)) / 1000);
        toast({ description: `Espera ${waitSeconds}s antes de intentar de nuevo.` });
        return;
      }
    }

    const message = String(voice?.quote || '')
      .replace(/^[“\"]+|[”\"]+$/g, '')
      .trim();

    if (!message) {
      toast({ description: 'Esta voz no tiene texto suficiente para provocar una reacción.' });
      return;
    }

    if (message.length > PROVOCA_QUOTE_MAX_CHARS) {
      toast({ description: `Tu texto es muy largo. Máximo ${PROVOCA_QUOTE_MAX_CHARS} caracteres.` });
      return;
    }

    if (listenCooldownKey) {
      safeSetItem(listenCooldownKey, String(Date.now()));
    }

    if (listenCountKey) {
      const current = readProvocaListenCount(listenCountKey);
      safeSetItem(
        listenCountKey,
        JSON.stringify({
          count: current.count + 1,
          windowStart: current.windowStart || Date.now(),
        })
      );
    }

    await handleSendSilvestrePreset(message, {
      modeId: PROVOCA_TERM_TO_MODE[currentProvocaTitleTerm] ?? 'emocion-sin-nombre',
      context: 'provoca',
    });
  }, [
    pendingSilvestreAudioUrl,
    handlePlayPendingAudio,
    isSilvestreThinking,
    isSilvestrePlaying,
    handleSendSilvestrePreset,
    listenCooldownKey,
    listenCountKey,
    currentProvocaTitleTerm,
  ]);

  return (
    <>
      <section id="provoca" className={`provoca-continuum${isVoiceInputOpen ? '' : ' provoca-continuum--collapsed'}${conEscenas && !isVoiceInputOpen ? ' provoca-continuum--escenas' : ''}${!conEscenas && !isVoiceInputOpen ? ' provoca-continuum--empezar' : ''} relative pt-20 pb-24 md:pt-24 lg:pt-28`}>
        <div className="container mx-auto px-6">
          <motion.div
          ref={escenarioRef}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3, ease: 'easeOut' }}
          viewport={{ once: true }}
          className="provoca-escenario relative py-8 md:py-12"
        >
          <CabeceraDeLaReplica />

          <div className={`provoca-stage-entry${isVoiceInputOpen ? ' provoca-stage-entry--open' : ''}${conEscenas && !isVoiceInputOpen ? ' provoca-stage-entry--escenas' : ''}${!conEscenas && !isVoiceInputOpen ? ' provoca-stage-entry--empezar' : ''}`}>
            {/* El adorno de las comillas se va con el botón cuando aparece la
                réplica (Carlos, 26 nov 2026). Con escenas cumplidas, ellas
                toman su lugar (30 nov 2026, noche). */}
            {!isVoiceInputOpen && conEscenas ? (
              <EscenasCumplidas ref={contenedorDeEscenasRef} className={escenasSeVan ? 'escenas-cumplidas--se-va' : ''}>
                <Button
                  type="button"
                  variant="outline"
                  onClick={abrirConTransformacion}
                  disabled={isSubmittingVoice || escenasSeVan}
                  aria-controls="provoca-replica-card"
                  aria-expanded={isVoiceInputOpen}
                  className="ge-chip-action ge-mobile-cta-width provoca-share-cta ge-chip-action--primary ge-chip-action--bisagra"
                  data-ahora-te-toca
                >
                  Pasar al acto final
                </Button>
              </EscenasCumplidas>
            ) : null}
            {!isVoiceInputOpen && !conEscenas ? (
              <div className="miniverse-inline-threshold" aria-hidden="true">
                <span className="miniverse-inline-threshold__mark"><Quote size={28} strokeWidth={1.5} /></span>
              </div>
            ) : null}
            {/* Quien todavía no deja ninguna réplica puede empezar por el final:
                el botón lo dice y abre la ficha sin voces (Carlos, 1 dic 2026,
                noche). Quien ya dejó la suya, sin escenas cumplidas, sigue
                viendo «Pasar al acto final». */}
            {!isVoiceInputOpen && !conEscenas && <Button
              type="button"
              variant="outline"
              onClick={handleOpenReplica}
              disabled={isSubmittingVoice}
              aria-controls="provoca-replica-card"
              aria-expanded={isVoiceInputOpen}
              className="ge-chip-action ge-mobile-cta-width provoca-share-cta ge-chip-action--primary ge-chip-action--bisagra"
              data-empezar-por-el-final={actoFinalTransformado ? undefined : ''}
            >
              {actoFinalTransformado ? 'Pasar al acto final' : 'Puedes empezar por el final'}
            </Button>}
          </div>
          {fantasma?.hasta ? (
            <motion.div
              aria-hidden="true"
              className="replica-fantasma"
              initial={{ ...fantasma.desde, opacity: 1 }}
              animate={{ ...fantasma.hasta, opacity: fantasma.llego ? 0 : 1 }}
              transition={{ duration: fantasma.llego ? 0.45 : 0.7, ease: [0.65, 0, 0.35, 1] }}
              onAnimationComplete={() => setFantasma((f) => (f && !f.llego ? { ...f, llego: true } : f))}
            />
          ) : null}
          <motion.div
            id="provoca-replica-card"
            ref={replicaCardRef}
            hidden={!isVoiceInputOpen}
            tabIndex={-1}
            role="region"
            aria-label="Tu réplica y las voces del público"
            initial={false}
            animate={{ opacity: isVoiceInputOpen && !bloqueEnTransformacion ? 1 : 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : bloqueEnTransformacion || fantasma ? 0.5 : 0.28 }}
            className="provoca-stage-shell"
          >
          {ladoDelTexto && !isObraInfoOpen ? (
            <motion.div
              className="provoca-stage-content provoca-stage-lado-texto"
              style={{ minHeight: altoDeLaFicha ?? undefined, transformPerspective: 1200 }}
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, rotateY: -12 }}
              animate={{ opacity: 1, rotateY: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.42, ease: 'easeOut' }}
            >
              {/* La versión repartida (Carlos, 1 dic 2026, noche, con su
                  maqueta): a la izquierda «Tu texto»; a la derecha, sin sesión,
                  la tarjeta para entrar, más chica (sin el renglón de la «o»,
                  Google y Apple lado a lado), con su copy («Tu obra, en tu
                  cuenta»); con sesión, el archivo que se genera. */}
              <TuTexto
                replicas={misReplicas}
                elegidaInicial={esferaElegida}
                user={user ?? null}
                onVolver={volverDeTuTexto}
                onSostener={irAImpulsa}
                bloqueado={!user}
                aparte={user ? null : (
                  <LoginOverlay
                    inline
                    compacto
                    ceja="Iniciar sesión"
                    titulo={<>Tu obra,<br />en tu cuenta</>}
                    frase="Al entrar, armas con tus réplicas un texto tuyo, con o sin la IA de #GatoEncerrado, y lo retomas desde cualquier dispositivo."
                    boton="Cruzar al otro lado"
                  />
                )}
              />
            </motion.div>
          ) : null}
          <div
            ref={fichaRef}
            hidden={isObraInfoOpen || ladoDelTexto}
            className={`provoca-stage-content grid items-start gap-8 md:grid-cols-[3fr_2fr]${fichaVuelve ? ' provoca-stage-content--vuelve' : ''}`}
          >
            <div className="min-w-0">
              <h3
                className="provoca-stage-question font-display mb-6 text-3xl italic text-slate-100"
                aria-label={preguntaDeLaReplica}
              >
                <span className="provoca-stage-question__stack">
                  {/* Todas comparten celda: la más alta reserva el espacio real
                      con esta fuente y este ancho, sin cortar las frases largas. */}
                  {PROVOCA_TITLE_TERMS.map((term) => (
                    <span key={term} className="provoca-stage-question__measure" aria-hidden="true">
                      ¿Qué te provoca {term}?
                    </span>
                  ))}
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={currentProvocaTitleTerm}
                      aria-hidden="true"
                      className="provoca-stage-question__current bg-gradient-to-r from-slate-100 via-slate-300 to-slate-500 bg-clip-text pr-2 text-transparent"
                      initial={{ opacity: 0, y: 8, filter: 'blur(5px)' }}
                      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                      exit={{ opacity: 0, y: -7, filter: 'blur(5px)' }}
                      transition={{ duration: 0.45, ease: 'easeOut' }}
                    >
                      {preguntaDeLaReplica}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </h3>
             
              <AnimatePresence initial={false}>
                {isVoiceInputOpen ? (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ duration: 0.22, ease: 'easeOut' }}
                    className="mt-4"
                  >
                    <div className={`provoca-stage-composer${(formularioApagado || replicaEnPausa) && !esferasEnElFormulario ? ' provoca-stage-composer--apagado' : ''}`} data-candado-de-sesion={candadoDeSesion ? '' : undefined} data-replica-en-pausa={replicaEnPausa ? '' : undefined}>
                      {esferasEnElFormulario ? (
                        <div className="form-surface provoca-stage-esferas" data-esferas-del-formulario>
                          {/* Acompaña a las esferas en el lugar y con el aspecto
                              del placeholder de antes (Carlos, 10 dic 2026: «solo
                              pon "Escenas interpretadas:"»). */}
                          <p className="provoca-stage-esferas__pista">Escenas interpretadas:</p>
                          <div className="provoca-stage-esferas__fila" role="list" aria-label="Tus réplicas">
                          {(() => {
                            // Lo que dejó y no publicó también se ve (Carlos, 10
                            // dic 2026): la esfera de esa forma lleva su borrador
                            // al recuadro con su chip. La palomita se gana al
                            // pasar del segundo acto al tercero.
                            const borradores = leerBorradoresPorForma();
                            return CATALOG.map((forma) => {
                            // La réplica de varias formas enciende las esferas de
                            // todas, y cada una la trae (D-45, nota del 14 dic 2026).
                            const publicada = [...misReplicas].reverse().find((r) => formasDe(r).includes(forma.key)) ?? null;
                            const borrador = !publicada && borradores[forma.key]?.quote ? borradores[forma.key] : null;
                            const suya = publicada ?? (borrador ? {
                              id: `borrador-${forma.key}`,
                              perspectiveId: null,
                              portal: forma.key,
                              texto: borrador.quote,
                              /* Texto de Claude, por revisar. */
                              etiqueta: 'Borrador · sin publicar',
                            } : null);
                            const conPalomita = Boolean(suya) || readResonanceProgress(forma.key).bitacoraDone;
                            const enElRecuadro = Boolean(suya && replicaEnElRecuadro && claveDe(replicaEnElRecuadro) === claveDe(suya));
                            const nombre = publicada ? `Tu réplica de ${nombresDeLaReplica(publicada) ?? forma.form}` : borrador ? `Tu borrador de ${forma.form}, sin publicar` : null;
                            return (
                              <span key={forma.key} className="provoca-stage-esferas__una" role="listitem">
                                <button
                                  type="button"
                                  disabled={!suya}
                                  onClick={suya ? () => { llevarAlRecuadro(suya); setEsferaElegida(claveDe(suya)); } : undefined}
                                  title={nombre ?? `${forma.form}: la siguiente réplica se abre cuando cumplas esta forma`}
                                  aria-label={nombre ?? `${forma.form}: todavía sin réplica`}
                                  aria-pressed={suya ? enElRecuadro : undefined}
                                  className={`tus-replicas__esfera${suya ? ' tus-replicas__esfera--encendida' : ''}${enElRecuadro ? ' tus-replicas__esfera--en-el-recuadro' : ''}`}
                                >
                                  <img src={PORTAL_EMBLEM_URL[forma.key]} alt="" aria-hidden="true" />
                                </button>
                                {conPalomita ? <span className="palomita-de-escena" aria-hidden="true"><Check strokeWidth={3.2} /></span> : null}
                              </span>
                            );
                            });
                          })()}
                          </div>
                          {/* En escritorio, «Armar mi texto» dentro de la caja, en el
                              lugar del antiguo «Dejar mi réplica» (Carlos, 10 dic
                              2026, con maqueta). En el teléfono va debajo de los
                              campos. */}
                          {(acabaDePublicar || actoFinalTransformado) && conEscenas ? (
                            <button
                              type="button"
                              onClick={armarMiTexto}
                              className="ultima-pregunta__salida relative provoca-stage-esferas__armar"
                              data-armar-mi-texto
                            >
                              Armar mi texto
                              {!user && !requiereSesionVisto ? (
                                <span className="armar-mi-texto__requiere" data-requiere-sesion>
                                  Requiere sesión
                                </span>
                              ) : null}
                            </button>
                          ) : null}
                        </div>
                      ) : (
                      <textarea
                        ref={voiceTextareaRef}
                        aria-label="Comparte algo que cambió tu forma de mirar, sentir o recordar"
                        value={formularioApagado || replicaEnPausa ? '' : voiceDraft}
                        onChange={(event) => setVoiceDraft(event.target.value)}
                        onInput={(event) => crecerConElTexto(event.currentTarget)}
                        rows={3}
                        disabled={formularioApagado || replicaEnPausa}
                        className="form-surface w-full px-4 py-3 resize-none"
                        /* Texto de Claude, por revisar. */
                        placeholder={replicaEnPausa ? 'Tu réplica se abre cuando vuelva tu pregunta.' : formularioApagado ? (conEscenas ? 'Ya dejaste tu réplica. La siguiente se abre cuando cumplas otra forma del Segundo acto.' : 'Para escribir más, entra a las escenas.') : candadoDeSesion ? 'Contéstale lo que te provoca. Para dejarla, inicia sesión.' : 'Contéstale lo que te provoca…'}
                      />
                      )}
                      {esferasEnElFormulario ? null : candadoDeSesion ? (
                        <button
                          type="button"
                          onClick={iniciarSesionDesdeElActoFinal}
                          className="cabina-escritura-accion provoca-stage-submit"
                          data-iniciar-sesion-para-replicar
                        >
                          <LogIn size={15} aria-hidden="true" />
                          Iniciar sesión
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleSubmitVoice}
                          disabled={formularioApagado || replicaEnPausa || !hasVoiceDraftText || isSendVoiceDisabled}
                          className="cabina-escritura-accion provoca-stage-submit"
                        >
                          <Send size={15} aria-hidden="true" />
                          {isSubmittingVoice ? 'Dejando…' : 'Dejar mi réplica'}
                        </button>
                      )}
                    </div>

                    {/* Cuando el texto vino de la Memoria, aquí se cumplen las dos
                        cosas que ella promete: corregir —lo que se publique
                        reemplaza lo guardado— y retirar, que lo saca de todos los
                        corpus (D-38). Sin esto, editar aquí sólo cambiaba lo que se
                        iba a publicar y la huella seguía intacta. */}
                    {/* Solo el enlace: la frase explicativa salió (Carlos, 22 oct 2026). */}
                    {huellaDeOrigen ? (
                      <div className="mt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            if (typeof window !== 'undefined'
                              && !window.confirm('Se borra todo lo que escribiste en tu recorrido, aquí y en la investigación. No se puede deshacer.')) return;
                            void retirarHuellaGuardada();
                          }}
                          className="text-[0.7rem] text-slate-500/80 underline underline-offset-4 transition hover:text-rose-200"
                        >
                          Retirar lo que escribí
                        </button>
                      </div>
                    ) : null}

                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <input
                        aria-label="Tu nombre"
                        value={voiceName}
                        onChange={(event) => setVoiceName(event.target.value)}
                        disabled={formularioApagado}
                        className={`form-surface w-full px-4 py-2${formularioApagado ? ' provoca-campo--apagado' : ''}`}
                        placeholder="Tu nombre (recomendado)"
                        required
                      />
                      <input
                        aria-label="Tu rol o ciudad"
                        value={voiceRole}
                        onChange={(event) => setVoiceRole(event.target.value)}
                        disabled={formularioApagado}
                        className={`form-surface w-full px-4 py-2${formularioApagado ? ' provoca-campo--apagado' : ''}`}
                        placeholder="Rol, ciudad o vínculo (opcional)"
                      />
                    </div>
                    <input
                      tabIndex={-1}
                      autoComplete="off"
                      aria-hidden="true"
                      inputMode="none"
                      value={voiceTrap}
                      onChange={(event) => setVoiceTrap(event.target.value)}
                      className="hidden"
                      name="website"
                    />
                {/* Debajo de nombre y rol, del lado de la tarjeta, en teléfono y en
                    escritorio (Carlos, 10 dic 2026: «Pasa el botón a ese lado. En
                    escritorio también (pero no lo hagas kilométrico)»); antes
                    iba al pie de las voces.
                    Solo quien ya cumplió una escena llega a «Armar mi texto», con
                    o sin sesión (Carlos, 1 dic 2026, noche: «no hay señal del
                    botón para abrir "Tu texto"»). Sin sesión, el botón abre la
                    tarjeta de iniciar sesión y al entrar se abre «Tu texto». */}
                {(acabaDePublicar || actoFinalTransformado) && conEscenas ? (
                  <motion.div
                    key="devolucion"
                    initial="oculto"
                    animate="visible"
                    exit="oculto"
                    variants={{
                      oculto: {},
                      visible: { transition: { delayChildren: acabaDePublicar ? 1 : 0, staggerChildren: 0.35 } },
                    }}
                    className={`armar-mi-texto-junto mt-3 w-full space-y-4${esferasEnElFormulario ? ' armar-mi-texto-junto--en-la-caja' : ''}`}
                    data-devolucion="armar"
                  >
                    {/* Después de la primera réplica (Carlos, 19 nov 2026):
                        «Armar mi texto», que da vuelta a la ficha. Sobre él ya
                        no va frase: lo dice el otro lado (1 dic 2026: «quita el
                        copy que está por fuera porque ya lo tenemos dentro»).
                        Al volver del texto ya no aparece «Sostener con mi
                        huella»: vuelve «Armar mi texto» (Carlos, 1 dic 2026,
                        noche: «vamos a quitar esto de conocer la causa y regresar
                        en su lugar el botón que ya había de abrir el texto. Voy
                        a confiar en que el usuario simplemente haga scroll y vea
                        abajo la salida»). */}
                    <motion.div
                      variants={{ oculto: { opacity: 0, y: 10 }, visible: { opacity: 1, y: 0, transition: { duration: 0.6 } } }}
                    >
                      <button
                        type="button"
                        onClick={armarMiTexto}
                        className="ultima-pregunta__salida relative"
                        data-armar-mi-texto
                      >
                        Armar mi texto
                        {/* El hint del botón largo, sin sesión y solo hasta la
                            primera vez que se toca (Carlos, 1 dic 2026, noche:
                            «El hint dice requiere sesión»). */}
                        {!user && !requiereSesionVisto ? (
                          <span className="armar-mi-texto__requiere" data-requiere-sesion>
                            Requiere sesión
                          </span>
                        ) : null}
                      </button>
                    </motion.div>
                  </motion.div>
                ) : null}

                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
            <div
              className="provoca-stage-response min-w-0 space-y-4"
              data-voice-state={isSilvestrePlaying ? 'speaking' : isSilvestreThinking ? 'thinking' : 'idle'}
              data-foco-del-pozo={focoDelPozo ? (replicaEnElRecuadro ? 'con-su-replica' : 'esperando') : undefined}
              data-voces-esperan={vocesEsperan ? '' : undefined}
            >
              <div className="provoca-stage-response__spacer flex items-center justify-between gap-3" />
              {/* En pausa, el reloj ocupa el lado de las voces, que de todos modos
                  esperan a la réplica (Carlos, 8 dic 2026: «es un espacio que
                  se puede prestar para el temporizador»), con la pista de que
                  vuelve a contar. Textos de Claude, por revisar. */}
              {replicaEnPausa ? (
                <div className="provoca-stage-response__pausa" data-reloj-de-la-replica>
                  <CuentaDelRegreso fecha={pausaHasta} ceja="Tu réplica se abre en" />
                  <p className="provoca-stage-response__esperan">
                    Si empiezas otra forma, el reloj vuelve a contar desde ahí. Las voces de quienes ya pasaron por #GatoEncerrado aparecen cuando dejas la tuya.
                  </p>
                </div>
              ) : vocesEsperan || (focoDelPozo && !replicaEnElRecuadro) ? (
                /* También al llegar del pozo (Carlos, 10 dic 2026: «Aquí debería
                   de decir que las voces que pasan por gatoencerrado aparecen
                   aquí… ¿Por qué no está presente?»); desde el 30 nov ahí el
                   recuadro iba vacío. */
                <p className="provoca-stage-response__esperan">
                  Las voces de quienes ya pasaron por #GatoEncerrado aparecen cuando dejas la tuya.
                </p>
              ) : null}
              {vocesEnElRecuadro.map((item, index) => (
                <div
                  key={`${item.id}-${index}-${item.displayVariant}`}
                  className={`provoca-stage-voice flex h-[230px] flex-col rounded-2xl bg-black/30 md:h-[240px] ${
                    item.isPending
                      ? 'border border-dashed border-amber-200/35'
                      : 'border border-white/10'
                  } ${item.displayVariant === 'large' ? 'p-7' : 'p-5'}`}
                >
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <Quote className="text-purple-300" size={item.displayVariant === 'large' ? 30 : 24} />
                    {item.isPending ? (
                      <span className="shrink-0 rounded-full border border-amber-200/30 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] text-amber-100/75">
                        {item.etiqueta ?? 'Solo tú ves esto · en revisión'}
                      </span>
                    ) : enComunidad ? (
                      <span className="shrink-0 rounded-full border border-purple-200/25 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] text-purple-100/75" data-etiqueta-comunidad>
                        Réplicas de la comunidad
                      </span>
                    ) : null}
                  </div>
                  <div className="provoca-stage-quote mb-4 min-h-0 flex-1 overflow-y-auto pr-2">
                    <p
                      className={`text-slate-200 italic leading-relaxed ${
                        item.displayVariant === 'large' ? 'text-base md:text-[1.05rem]' : 'text-sm md:text-base'
                      }`}
                    >
                      {item.quote}
                    </p>
                  </div>
                  <div className="flex items-end justify-between gap-4">
                    <div className="text-sm text-slate-400">
                      <p className="text-slate-200 font-semibold">{item.author}</p>
                      <p>{item.role}</p>
                    </div>
                    {item.isPending ? null : (() => {
                      const perspectiveId = String(item?.sourceId || '').trim();
                      const hasLiked = likedVoiceIds.includes(perspectiveId);
                      const pulseStatus = voiceLikeStatusById[perspectiveId] || 'idle';
                      const pulseDisabled = !perspectiveId || pulseStatus === 'loading' || hasLiked;
                      const pulseDelta = pulseDeltaById[perspectiveId] || null;

                      return (
                        <div className="flex shrink-0 flex-col items-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleVoicePulse(item)}
                            disabled={pulseDisabled}
                            aria-label={
                              hasLiked
                                ? 'Ya dejaste pulso en esta voz'
                                : pulseStatus === 'loading'
                                  ? 'Registrando pulso'
                                  : 'Dejar pulso a esta voz'
                            }
                            className={`inline-flex items-center justify-center p-1 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black/40 ${
                              hasLiked
                                ? 'text-fuchsia-300'
                                : 'text-slate-400 hover:text-violet-200'
                            } disabled:cursor-not-allowed disabled:opacity-60`}
                          >
                            <Heart
                              size={22}
                              className={`mx-auto ${hasLiked ? 'fill-current' : 'fill-transparent'} ${
                                pulseStatus === 'loading' ? 'animate-pulse' : ''
                              }`}
                            />
                          </button>
                          {pulseDelta ? (
                            <span className="text-[10px] uppercase tracking-[0.14em] text-fuchsia-300/90 animate-pulse">
                              {pulseDelta} pulso
                            </span>
                          ) : null}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              ))}
              <div className="provoca-stage-resonance" aria-hidden="true">
                <span className="provoca-stage-resonance__line" />
                <span className="provoca-stage-resonance__bars">
                  {[8, 15, 24, 12, 34, 18, 26, 14, 7].map((height, index) => (
                    <span key={index} style={{ '--bar-height': `${height}px`, '--bar-delay': `${index * -0.11}s` }} />
                  ))}
                </span>
                <span className="provoca-stage-resonance__line" />
              </div>
              <div className={`provoca-stage-actions ui-segmented ui-segmented--rect ${focoDelPozo ? 'grid-cols-1' : 'grid-cols-2'} w-full`}>
                {focoDelPozo ? null : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleRefreshVoices}
                  disabled={!canRefreshVoices || escribiendoSuReplica}
                  title={escribiendoSuReplica ? 'Mientras escribes tu réplica, las demás voces esperan.' : undefined}
                  className="ui-segmented__btn ui-segmented__btn--primary w-full justify-center gap-2 whitespace-normal text-center"
                >
                  <RefreshCw size={14} />
                  Leer otra
                </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleListenToObra(vocesEnElRecuadro[0])}
                  disabled={isEscucharButtonDisabled || vocesEnElRecuadro.length === 0}
                  className={`provoca-stage-listen ui-segmented__btn ui-segmented__btn--secondary w-full justify-center gap-2 text-center whitespace-normal ${
                    isEscucharButtonActive ? 'ui-segmented__btn--active' : ''
                  } ${isSilvestreThinking ? 'thinking-blink' : ''}`}
                  aria-pressed={isEscucharButtonActive}
                  aria-live="polite"
                  aria-label={escucharStatusLabel}
                >
                  {pendingSilvestreAudioUrl && !isSilvestrePlaying ? (
                    <Play size={16} className="shrink-0" aria-hidden="true" />
                  ) : null}
                  <span>{escucharButtonVisualLabel}</span>
                </Button>
              </div>
              {micError && !isSilvestreThinking ? (
                <p className="w-full text-xs text-red-200/90">{micError}</p>
              ) : null}
   
              <button
              
                type="button"
                ref={obraInfoTriggerRef}
                onClick={handleOpenObraInfo}
                className="group/info inline-flex w-fit items-center gap-2 text-left text-[14px] text-slate-300 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/50"
                aria-controls="provoca-obra-info"
                aria-expanded={isObraInfoOpen}
              >
                     <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 transition group-hover/info:border-cyan-200/40 group-hover/info:text-white">
                  <Info size={13} />
                </span>
                ¿Qué es la voz que responde?
           
              </button>

              {/* La alianza (Isabel A.C.), en el bloque de las voces de los demás:
                  ahí es más congruente (Carlos, 10 dic 2026). Antes iba debajo
                  del formulario. Se ve también mientras las voces esperan. */}
              <details className="provoca-stage-response__alianza group rounded-2xl border border-emerald-300/20 bg-emerald-500/10 px-4 py-3 text-left">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
                  <span className="flex items-center gap-3">
                    <HeartHandshake size={16} className="text-emerald-200" />
                    <span className="text-[0.66rem] uppercase tracking-[0.23em] text-emerald-200/85">
                      Si algo se te mueve más de lo esperado...
                    </span>
                  </span>
                  <span className="text-[0.62rem] uppercase tracking-[0.16em] text-emerald-200/80 group-open:text-white">
                    <span className="group-open:hidden">Pulsar Aquí</span>
                    <span className="hidden group-open:inline">Cerrar</span>
                  </span>
                </summary>
                <div className="mt-4 grid gap-4 pl-7">
                  <p className="text-sm leading-relaxed text-slate-200/95">
                    El equipo de Isabel A.C. te ofrece acompañamiento confidencial y puede orientarte.
                  </p>
                  <a
                    href="https://www.ayudaparalavida.com/contacto.html"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Contacto directo con Isabel Ayuda para la Vida, A.C."
                    className="group/isabel inline-flex min-h-16 min-w-0 w-full items-center gap-3 rounded-xl border border-emerald-300/30 bg-black/25 px-3 py-2.5 text-emerald-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_8px_24px_rgba(0,0,0,0.2)] transition duration-300 hover:-translate-y-0.5 hover:border-emerald-200/55 hover:bg-emerald-300/[0.08] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_10px_28px_rgba(0,0,0,0.26),0_0_18px_rgba(52,211,153,0.1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/60"
                  >
                    <img
                      src="/assets/isabel_banner.png"
                      alt="Isabel Ayuda para la Vida, A.C."
                      loading="lazy"
                      className="h-9 min-w-0 w-auto max-w-[8.5rem] rounded-md object-contain sm:h-10 lg:shrink-0"
                    />
                    <span className="hidden h-9 w-px shrink-0 bg-emerald-200/15 lg:block" aria-hidden="true" />
                    <span className="hidden min-w-0 flex-1 text-[0.65rem] font-semibold uppercase leading-relaxed tracking-[0.14em] lg:block">
                      Contacto directo
                    </span>
                    <ArrowUpRight
                      size={16}
                      aria-hidden="true"
                      className="ml-auto shrink-0 text-emerald-200/75 transition-transform duration-300 group-hover/isabel:-translate-y-0.5 group-hover/isabel:translate-x-0.5 group-hover/isabel:text-white lg:ml-0"
                    />
                  </a>
                </div>
              </details>

              {/* La devolución. Entra en cascada un segundo después de la réplica
                  (sin confeti desde el 1 dic 2026), en el punto que la persona
                  ya está mirando: su propia cita. No
                  compite con la réplica de la voz; espera debajo. Copy provisional:
                  el definitivo lo escribe Carlos. */}
              <AnimatePresence>
                {/* La invitación a las escenas (Carlos, 1 dic 2026, noche: «A,
                    pero sin botón, que la frase "sé parte de las escenas"
                    funcione como link. También así para los Con cuenta»). Para
                    quien deja su réplica sin ninguna escena cumplida, con o sin
                    cuenta: «no se le va a otorgar escribir más réplicas… se le va
                    a invitar a ser parte de las escenas». Aparece justo después
                    de la réplica, con o sin sesión. */}
                {invitacionALasEscenas ? (
                  <motion.div
                    key="invitacion-a-las-escenas"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    transition={{ duration: 0.6, delay: acabaDePublicar ? 0.6 : 0 }}
                    className="mt-4 w-full border-t border-emerald-200/15 pt-5"
                    data-invitacion-a-las-escenas
                  >
                    <p className="text-[15px] leading-relaxed text-slate-100">
                      Tu réplica ya está en la obra. Para escribir más,{' '}
                      <button type="button" className="invitacion-a-las-escenas__enlace" onClick={irALasEscenas}>
                        sé parte de las escenas
                      </button>
                      .
                    </p>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </div>
          {isObraInfoOpen && (
            <motion.div
              id="provoca-obra-info"
              ref={obraInfoRef}
              role="region"
              aria-labelledby="provoca-obra-info-title"
              tabIndex={-1}
              initial={{ opacity: 0, y: prefersReducedMotion ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.28 }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.stopPropagation();
                  handleCloseObraInfo();
                }
              }}
              className="provoca-stage-info"
            >
              <div className="provoca-stage-resonance" aria-hidden="true">
                <span className="provoca-stage-resonance__line" />
                <span className="provoca-stage-resonance__bars">
                  {[8, 15, 24, 12, 34, 18, 26, 14, 7].map((height, index) => (
                    <span key={index} style={{ '--bar-height': `${height}px` }} />
                  ))}
                </span>
                <span className="provoca-stage-resonance__line" />
              </div>
              <p className="provoca-stage-eyebrow">LA VOZ DE LA OBRA</p>
              <h3 id="provoca-obra-info-title" className="font-display">
                ¿Quién o qué responde?
              </h3>
              <div className="provoca-stage-info__copy">
                  <p>La obra tiene un archivo interno: escenas, capas dramáticas, símbolos, estructura emocional. Esta voz lo consulta en tiempo real cuando alguien escribe.</p>
                  <p>No interpreta lo que viste. No aconseja. Encuentra en ese archivo lo que resuena con lo que trajiste —y lo devuelve en voz alta.</p>
                  <p>Cada reacción se genera en el momento. No se repite.</p>
              </div>
              <button
                type="button"
                onClick={handleCloseObraInfo}
                className="provoca-stage-info__return"
              >
                Volver a La Réplica
              </button>
            </motion.div>
          )}
          </motion.div>
          </motion.div>
        </div>
      </section>

      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {isListenLimitOpen ? (
            <motion.div
              className="fixed inset-0 z-[600] flex items-center justify-center px-4"
              initial="hidden"
              animate="visible"
              exit="hidden"
            >
              <motion.div
                className="absolute inset-0 bg-[#04020f] backdrop-blur-[18px]"
                variants={PROVOCA_INFO_BACKDROP_VARIANTS}
                aria-hidden="true"
                onClick={handleCloseListenLimit}
              />

              <motion.div
                role="dialog"
                aria-modal="true"
                aria-labelledby="provoca-listen-limit-title"
                variants={PROVOCA_INFO_PANEL_VARIANTS}
                className="relative z-10 flex max-h-[100dvh] w-full max-w-lg flex-col items-center overflow-y-auto px-5 py-10 text-center"
              >
                <button
                  type="button"
                  onClick={handleCloseListenLimit}
                  className="absolute right-2 pwa-safe-top z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-200 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-200/70"
                  aria-label="Cerrar"
                >
                  <X size={18} />
                </button>

                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-20 h-64 w-64 -translate-x-1/2 rounded-full blur-[72px]"
                  style={{ background: 'radial-gradient(circle, rgba(217,160,54,0.3) 0%, rgba(109,40,217,0.18) 48%, transparent 72%)' }}
                />

                <div className="relative" aria-hidden="true">
                  <motion.img
                    src="/assets/laObraDorada.webp"
                    alt=""
                    className="h-28 w-28 object-contain sm:h-32 sm:w-32"
                    animate={prefersReducedMotion ? undefined : {
                      scale: [1, 1.08, 1],
                      filter: [
                        'drop-shadow(0 0 12px rgba(139,92,246,0.4))',
                        'drop-shadow(0 0 28px rgba(251,191,36,0.62))',
                        'drop-shadow(0 0 12px rgba(139,92,246,0.4))',
                      ],
                    }}
                    transition={{ duration: 1.4, ease: 'easeInOut' }}
                    draggable="false"
                  />
                </div>

                <h2
                  id="provoca-listen-limit-title"
                  className="relative mt-8 text-3xl font-medium leading-tight tracking-[-0.02em] text-white sm:text-4xl"
                >
                  ¿Te gustó el drama?
                </h2>

                <div className="relative mt-6 max-w-md text-sm leading-relaxed text-slate-300 sm:text-base">
                  <p>Si quieres saber qué hace cada réplica, hay alguien más adentro con quien puedes hablar.</p>
                </div>

                <button
                  type="button"
                  onClick={handleAskApuntador}
                  className="group relative mt-9 inline-flex min-h-14 w-full max-w-sm items-center justify-center overflow-hidden rounded-full border border-violet-200/25 bg-white/[0.06] px-7 py-4 text-base font-semibold text-white shadow-[0_16px_50px_rgba(109,40,217,0.28)] backdrop-blur-md transition-all duration-300 hover:scale-[1.015] hover:border-violet-200/45 hover:bg-white/[0.1] hover:shadow-[0_18px_58px_rgba(139,92,246,0.4)] active:scale-[0.985]"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-r from-[#1f2f63]/55 via-[#6e30ab]/55 to-[#d91f8b]/55 opacity-80 transition-opacity duration-300 group-hover:opacity-100"
                  />
                  <span className="relative">Preguntar al Apuntador →</span>
                </button>
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
};

// La Réplica en pausa (Carlos, 8 dic 2026). Quien llega a ella por su cuenta,
// o desde el Primer acto, la usa de inmediato. Quien empezó el Segundo acto y
// tiene una forma Entre bambalinas la encuentra en pausa hasta que vuelva su
// pregunta: la ficha se ve, con el reloj del regreso del lado de las voces
// («si empieza por el acto 2 y llega a tras bambalinas, entonces ahí sí se
// bloquea temporalmente. Ya es otra experiencia»). El reloj es el mismo del
// cuaderno (D-35: cada forma nueva vuelve a contar). Devuelve la fecha en que
// la pausa termina, o null.
const leerPausaDeLaReplica = () => {
  if (!CATALOG.some(({ key }) => momentoDeLaForma(key) === 'espera')) return null;
  const fecha = fechaDeLaVentana();
  return fecha && new Date(fecha).getTime() > Date.now() ? fecha : null;
};

const About = () => {
  const shouldReduceMotion = useReducedMotion();
  const [trailer, setTrailer] = useState(null);
  const [isTrailerOpen, setIsTrailerOpen] = useState(false);
  const [isTrailerLoading, setIsTrailerLoading] = useState(false);
  const [lessAloneTermIndex, setLessAloneTermIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches
  );
  const [isTabletLandscape, setIsTabletLandscape] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(min-width: 768px) and (max-width: 1180px) and (orientation: landscape)').matches
  );
  const [isTabletPortrait, setIsTabletPortrait] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(min-width: 768px) and (max-width: 1024px) and (orientation: portrait)').matches
  );
  const trailerVideoRef = useRef(null);
  const currentLessAloneGlyph = shouldReduceMotion
    ? 'x'
    : LESS_ALONE_GLYPHS[lessAloneTermIndex];

  useEffect(() => {
    if (shouldReduceMotion) return undefined;
    const intervalId = window.setInterval(() => {
      setLessAloneTermIndex((previous) => (previous + 1) % LESS_ALONE_GLYPHS.length);
    }, LESS_ALONE_ROTATION_MS);
    return () => window.clearInterval(intervalId);
  }, [shouldReduceMotion]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }

    const mediaQuery = window.matchMedia('(max-width: 768px)');
    const tabletLandscapeQuery = window.matchMedia(
      '(min-width: 768px) and (max-width: 1180px) and (orientation: landscape)'
    );
    const tabletPortraitQuery = window.matchMedia(
      '(min-width: 768px) and (max-width: 1024px) and (orientation: portrait)'
    );
    const handleChange = (event) => setIsMobile(event.matches);
    const handleTabletLandscapeChange = (event) => setIsTabletLandscape(event.matches);
    const handleTabletPortraitChange = (event) => setIsTabletPortrait(event.matches);

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
      tabletLandscapeQuery.addEventListener('change', handleTabletLandscapeChange);
      tabletPortraitQuery.addEventListener('change', handleTabletPortraitChange);
    } else if (typeof mediaQuery.addListener === 'function') {
      mediaQuery.addListener(handleChange);
      tabletLandscapeQuery.addListener(handleTabletLandscapeChange);
      tabletPortraitQuery.addListener(handleTabletPortraitChange);
    }

    return () => {
      if (typeof mediaQuery.removeEventListener === 'function') {
        mediaQuery.removeEventListener('change', handleChange);
        tabletLandscapeQuery.removeEventListener('change', handleTabletLandscapeChange);
        tabletPortraitQuery.removeEventListener('change', handleTabletPortraitChange);
      } else if (typeof mediaQuery.removeListener === 'function') {
        mediaQuery.removeListener(handleChange);
        tabletLandscapeQuery.removeListener(handleTabletLandscapeChange);
        tabletPortraitQuery.removeListener(handleTabletPortraitChange);
      }
    };
  }, []);

  const trailerPreviewSrc = isTabletPortrait || isTabletLandscape
    ? TRAILER_FALLBACK_URL_SQUARE
    : isMobile
      ? TRAILER_FALLBACK_URL_MOBILE
      : TRAILER_FALLBACK_URL;

  const handleWatchTrailer = useCallback(async () => {
    if (isTrailerLoading) {
      return;
    }

    const preferredName = isMobile || isTabletLandscape ? 'trailer_landing_v' : 'trailerlanding';
    const hasMatchingTrailer =
      trailer?.url &&
      (trailer.name?.toLowerCase().includes(preferredName) || trailer.url.toLowerCase().includes(preferredName));

    if (hasMatchingTrailer) {
      setIsTrailerOpen(true);
      return;
    }

    try {
      setIsTrailerLoading(true);
      const trailerData = await getTrailerPublicUrl(preferredName);

      if (trailerData?.url) {
        let finalTrailer = trailerData;

        if (isMobile && !trailerData.url.toLowerCase().includes('trailer_landing_v')) {
          finalTrailer = {
            ...trailerData,
            url: TRAILER_FALLBACK_URL_MOBILE,
            name: 'trailer_landing_v.mp4',
          };
        }

        setTrailer(finalTrailer);
        setIsTrailerOpen(true);
      } else {
        toast({ description: 'El tráiler aún no está disponible. Intenta más tarde.' });
      }
    } catch (err) {
      console.error('Error al obtener el tráiler:', err);
      toast({ description: 'No se pudo cargar el tráiler. Inténtalo de nuevo más tarde.' });
    } finally {
      setIsTrailerLoading(false);
    }
  }, [isTrailerLoading, isMobile, trailer]);

  const stopTrailerPlayback = useCallback(({ reset = false } = {}) => {
    const video = trailerVideoRef.current;
    if (!video) return;
    try {
      video.pause();
      if (reset) {
        video.currentTime = 0;
      }
    } catch {
      // noop
    }
  }, []);

  const handleCloseTrailer = useCallback(() => {
    stopTrailerPlayback({ reset: true });
    setIsTrailerOpen(false);
  }, [stopTrailerPlayback]);

  useEffect(() => {
    if (!isTrailerOpen || typeof document === 'undefined') return undefined;
    const handleEscape = (event) => {
      if (event.key === 'Escape') handleCloseTrailer();
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isTrailerOpen, handleCloseTrailer]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleShowcaseVisibility = (event) => {
      if (!event?.detail?.open) return;
      stopTrailerPlayback({ reset: true });
      setIsTrailerOpen(false);
    };
    window.addEventListener('gatoencerrado:showcase-visibility', handleShowcaseVisibility);
    return () => window.removeEventListener('gatoencerrado:showcase-visibility', handleShowcaseVisibility);
  }, [stopTrailerPlayback]);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') {
        stopTrailerPlayback();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [stopTrailerPlayback]);

  useEffect(
    () => () => {
      stopTrailerPlayback({ reset: true });
    },
    [stopTrailerPlayback]
  );

  // Los créditos ya no se abren con el archivo: el botón los revela y baja a
  // ellos cuando ya están montados (Carlos, 23 nov 2026).
  const handleOpenCredits = useCallback(() => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent('gatoencerrado:reveal-creditos'));
    let intentos = 0;
    const bajar = () => {
      const creditos = document.getElementById('team');
      if (creditos) {
        creditos.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      intentos += 1;
      if (intentos < 25) window.setTimeout(bajar, 100);
    };
    window.setTimeout(bajar, 120);
  }, []);

  const handleOpenFractalGallery = useCallback(() => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent('gatoencerrado:reveal-fractal-gallery'));
  }, []);

  return (
    <>
    {/* Se abre con «Cómo empezó» en Bajar el telón (Carlos, 23 nov 2026):
        sin línea divisoria, la ceja llega a la altura de la de La Réplica y
        después vienen los créditos y la galería, y al final las temporadas
        (App.jsx, TemporadasEscenicas). */}
    <section id="about" className="relative pt-28 pb-24 md:pt-36 lg:pt-40">

      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >

                  <p className="text-xs uppercase tracking-[0.4em] text-slate-400/70 mb-4">
  El origen
</p>
          <h2 className="font-display text-4xl md:text-5xl font-medium mb-6 text-gradient italic">
            Es un gato encerrado
          </h2>
          <div className="max-w-3xl mx-auto">
            {aboutParagraphs.map((paragraph) => (
              <p
                key={paragraph.key}
                className={`${paragraph.className} ${paragraph.extraClass ?? ''}`}
              >
                {paragraph.text}
              </p>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
          viewport={{ once: true }}
          className="glass-effect rounded-2xl p-8 md:p-12"
        >
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <button
              type="button"
              onClick={handleWatchTrailer}
              disabled={isTrailerLoading}
              className="group relative order-2 block w-full overflow-hidden rounded-xl text-left shadow-2xl shadow-black/50 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-black disabled:cursor-wait disabled:opacity-80 md:order-1"
              aria-label={isTrailerLoading ? 'Cargando tráiler' : 'Escuchar el tráiler'}
            >
              <video
                className="h-96 w-full object-cover transition duration-500 group-hover:scale-[1.015] group-focus-visible:scale-[1.015]"
                aria-hidden="true"
                src={trailerPreviewSrc}
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent rounded-xl" aria-hidden="true" />
              <span
                className="absolute bottom-4 left-4 inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-black/45 text-slate-100 shadow-[0_0_24px_rgba(168,85,247,0.24)] backdrop-blur-sm transition group-hover:border-violet-300/60 group-hover:bg-violet-500/20 group-focus-visible:border-violet-300/70"
                aria-hidden="true"
              >
                <Headphones size={22} />
              </span>
            </button>
            <div className="order-1 md:order-2">
              <h3
                className="font-display mb-6 text-3xl font-medium text-slate-100"
                aria-label="Sentirse menos solxs"
              >
                <span aria-hidden="true">Sentirse menos </span>
                {/* «solxs» es una sola palabra: sus letras que cambian no se
                    quedan huérfanas en el renglón de abajo (Carlos, 23 nov 2026). */}
                <span className="whitespace-nowrap">
                <span aria-hidden="true">sol</span>
                <span aria-hidden="true" className="relative inline-grid min-w-[1ch] text-center align-baseline">
                  <span className="invisible col-start-1 row-start-1">x</span>
                  <AnimatePresence initial={false}>
                    <motion.span
                      key={currentLessAloneGlyph}
                      className={`col-start-1 row-start-1 ${
                        currentLessAloneGlyph === '#'
                          ? 'text-cyan-200 drop-shadow-[0_0_8px_rgba(103,232,249,0.45)]'
                          : ''
                      }`}
                      initial={{ opacity: 0, filter: 'blur(4px)', scale: 0.94 }}
                      animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
                      exit={{ opacity: 0, filter: 'blur(4px)', scale: 1.04 }}
                      transition={{ duration: 0.32, ease: 'easeOut' }}
                    >
                      {currentLessAloneGlyph}
                    </motion.span>
                  </AnimatePresence>
                </span>
                <span aria-hidden="true">s</span>
                </span>
              </h3>
              <p className="text-slate-50/50 leading-relaxed mb-8 font-light">
                El Chivis —Silvestre Filis— despliega su mente como <strong>escenario</strong>. Quizá reconozcas en él algo que creías encerrado solo en ti.
              </p>
              <div className="flex flex-col lg:flex-row gap-4">
                <Button
                  variant="outline"
                  type="button"
                  onClick={handleOpenCredits}
                  aria-controls="team"
                  className="ge-chip-action ge-chip-action--primary"
                >
                  <Users size={20} />
                  {/* Una palabra por botón (Carlos, 12 nov 2026): los títulos de
                      abajo y el Programa de mano conservan los nombres completos. */}
                  Créditos
                </Button>
                <Button
                  variant="outline"
                  type="button"
                  onClick={handleOpenFractalGallery}
                  aria-controls="instagram"
                  className="ge-chip-action ge-chip-action--secondary"
                >
                  <Camera size={20} />
                  Fotos
                </Button>
              </div>
            </div>
          </div>
        </motion.div>

      </div>

      {typeof document !== 'undefined' && createPortal(
      <AnimatePresence>
        {isTrailerOpen && trailer?.url && (
          <motion.div
            className="fixed inset-0 z-[100] flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="absolute inset-0 bg-black/70"
              onClick={handleCloseTrailer}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />

            <motion.div
              className={`relative z-10 w-full h-full ${isMobile ? 'max-w-4xl p-4' : 'p-6 sm:p-8'} overflow-hidden bg-slate-950/95 backdrop-blur-xl`}
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 220, damping: 28 }}
            >
              <div className="w-full max-w-6xl mx-auto flex flex-col gap-4 h-full">
                <div className="flex items-center justify-between px-4 sm:px-6 py-4 border border-white/10 rounded-2xl bg-black/40 text-slate-200 uppercase tracking-[0.35em] text-xs shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
                  <span>Tráiler #GatoEncerrado</span>
                  <button
                    onClick={handleCloseTrailer}
                    className="text-slate-300 hover:text-white transition"
                    aria-label="Cerrar tráiler"
                  >
                    ✕
                  </button>
                </div>
                {/*
                  Mantiene letterbox en desktop y usa formato vertical (9/16) en móvil
                  cuando el tráiler es la versión vertical.
                */}
                {(() => {
                  const isVerticalTrailer =
                    isMobile &&
                    (trailer?.url?.toLowerCase().includes('trailer_landing_v') ||
                      trailer?.name?.toLowerCase().includes('trailer_landing_v'));
                  const aspectClass = isVerticalTrailer ? 'aspect-[9/16]' : 'aspect-video';

                  return (
                    <div
                      className={`relative w-full ${aspectClass} bg-black rounded-2xl overflow-hidden mx-auto flex items-center justify-center shadow-[0_18px_60px_rgba(0,0,0,0.55)]`}
                    >
                      <video
                        ref={trailerVideoRef}
                        id="gato-encerrado-trailer"
                        key={trailer.url}
                        src={trailer.url}
                        controls
                        autoPlay
                        playsInline
                        className="h-full w-full object-contain"
                      />
                    </div>
                  );
                })()}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>,
      document.body
      )}
    </section>
    </>
  );
};

export default About;
