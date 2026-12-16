import React, { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { abrirContacto } from '@/lib/contacto';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  BookOpen,
  Dice5,
  HeartHandshake,
  Feather,
  Palette,
  CheckCircle2,
  Wrench,
  Zap,
  Smartphone,
  Coffee,
  Drama,
  Film,
  Video,
  Music,
  Heart,
  Brain,
  Map,
  Scan,
  RadioTower,
  Sparkles,
  Layers,
  MapIcon,
  Coins,
  Quote,
  CheckCheckIcon,
  Hand,
  User,
  Send,
  X,
  ArrowLeft,
  PawPrint,
  QrCode,
  GalleryHorizontalEnd,
  Lock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ToastAction } from '@/components/ui/toast';
import CallToAction from '@/components/CallToAction';
import { fetchBlogPostBySlug } from '@/services/blogService';
import { toast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { consumeBienvenidaTransmediaIntent, setBienvenidaReturnPath } from '@/lib/bienvenida';
import {
  extractRecommendedAppId,
  normalizeBridgeKey,
  resolveShowcaseFromAppId,
  resolveShowcaseFromHash,
} from '@/lib/bienvenidaBridge';
import { resolvePortalRoute } from '@/lib/miniversePortalRegistry';
import { createPortalLaunchState } from '@/lib/portalNavigation';
import { trackVitranaOpen } from '@/services/portalTrackingService';
import MiniversoSonoroPreview from '@/components/miniversos/sonoro/MiniversoSonoroPreview';
import { useSonoroPreview } from '@/hooks/useSonoroPreview';
import '@/styles/dreamModes.css';
import { useMobileVideoPresentation } from '@/hooks/useMobileVideoPresentation';
import IAInsightCard from '@/components/IAInsightCard';
import DiosasCarousel from '@/components/DiosasCarousel';
import RelatedReadingTooltipButton from '@/components/portal/RelatedReadingTooltipButton';
import MiniverseIconBadge from '@/components/transmedia/MiniverseIconBadge';
import VitranaQuestionReveal from '@/components/portal/VitranaQuestionReveal';
import { fichaEnPasado } from '@/lib/fichaEnPasado';
import { useMetodoEnLaFicha, CampoDeLaIntuicion, FirmaOPuerta, RecuadroDelMetodo, LoQueFalta } from '@/components/transmedia/MetodoEnLaFicha';
import { leerCarril } from '@/lib/carril';
import { SEGUNDO_ACTO_SIN_PRIMER_ACTO } from '@/lib/segundoActoAbierto';
import BotonDeRetorno from '@/components/transmedia/BotonDeRetorno';
import MemoriaSola from '@/components/transmedia/MemoriaSola';
import TresEsferas from '@/components/transmedia/TresEsferas';
import { precargarVitrinas } from '@/lib/precargaVitrinas';
import { PORTAL_EMBLEM_URL } from '@/lib/resonanceDramaturgy';
import { esperarLasTresEsferas, soltarMusicaAlPrimerContacto, soltarMusicaTrasLasTresEsferas } from '@/lib/transmediaSectionAudio';
import { writePendingContinuation } from '@/lib/pendingContinuation';
import { registrarVitrinaBloqueada } from '@/lib/registroSitio';
import { leerRecuerdoDelPrimerActo } from '@/lib/recuerdoDelPrimerActo';
import { ConstelacionEnLaTarjeta } from '@/components/portal/CuadernoHolografico';
import MazoDeEscenas, { TarjetaQueSeVuelveCabina } from '@/components/transmedia/MazoDeEscenas';
import ResonanceModal, { LEVEL2_QUESTIONS, buildL1Acknowledgment, enviarPrimeraIntuicion, marcarEscenaAbierta, marcarEscenaSinGesto, marcarRecorridoEnLaTarjeta, marcarFichaRevelada } from '@/components/portal/ResonanceModal';
import DorsoPrimeraIntuicion from '@/components/transmedia/DorsoPrimeraIntuicion';
import DorsoLogin from '@/components/transmedia/DorsoLogin';
import RecuadroDeLaCuenta from '@/components/transmedia/RecuadroDeLaCuenta';
import { AVISO_DE_OTRA_FORMA, formaSinTerminar, pideCuentaParaEmpezar } from '@/lib/otraForma';
import TableroEnLaTarjeta from '@/components/transmedia/TableroEnLaTarjeta';
import ComplicesEnLaObra from '@/components/transmedia/ComplicesEnLaObra';
import { useSilvestreVoice } from '@/hooks/useSilvestreVoice';
import ObraConversationControls from '@/components/miniversos/obra/ObraConversationControls';
import ObraQuestionList from '@/components/miniversos/obra/ObraQuestionList';
import { supabase } from '@/lib/supabaseClient';
import { safeGetItem, safeRemoveItem, safeSetItem } from '@/lib/safeStorage';
import { isSafariBrowser } from '@/lib/browser';
import { sanitizeExternalHttpUrl } from '@/lib/urlSafety';
import { fetchFocusAppMetadata } from '@/services/focusAppMetadataService';
import useActiveSubscription from '@/hooks/useActiveSubscription';
import useObraEmotionTracking from '@/hooks/useObraEmotionTracking';
import useQuironCinemaFlow from '@/hooks/useQuironCinemaFlow';
import useShowcaseCarousel from '@/hooks/useShowcaseCarousel';
import useShowcaseTransition from '@/hooks/useShowcaseTransition';
import useTransmediaCredits, { ECONOMIA_GAT_ENCENDIDA } from '@/hooks/useTransmediaCredits';
import useGatBalanceToast from '@/hooks/useGatBalanceToast';
import useExplorerBadge from '@/hooks/useExplorerBadge';
import { marcarLlegadaParaProponer } from '@/lib/salidaPropuesta';
import useMiniversoUnlocks from '@/hooks/useMiniversoUnlocks';
import useMerchCheckout from '@/hooks/useMerchCheckout';
import usePdfPreview from '@/hooks/usePdfPreview';
import useShowcaseData from '@/hooks/useShowcaseData';
import useMiniversoShare from '@/hooks/useMiniversoShare';
import useNovelaAppCTA from '@/hooks/useNovelaAppCTA';
import useExternalPanels from '@/hooks/useExternalPanels';
import useBodyScrollLock from '@/hooks/useBodyScrollLock';
import useObraVoiceInteraction from '@/hooks/useObraVoiceInteraction';
import useTransmediaSectionAudio from '@/hooks/useTransmediaSectionAudio';
import useMusicaEnPausaMientras from '@/hooks/useMusicaEnPausaMientras';
import useShowcaseGuard from '@/hooks/useShowcaseGuard';
import useScrambleText from '@/hooks/useScrambleText';
import MiniVersoCard from '@/components/transmedia/MiniVersoCard';
import ShowcaseReactionInline from '@/components/transmedia/ShowcaseReactionInline';
import CauseImpactAccordion from '@/components/transmedia/CauseImpactAccordion';
import { CATALOG, momentoDeLaForma, patchResonanceRecord, readGlobalConsent, readResonanceProgress, ROTULO_DEL_MOMENTO } from '@/lib/bitacoraShared';
import { tomarElMomento, UMBRAL_EVENTO } from '@/lib/umbralDelRegreso';

const MARIANA_GALLERY = [
  {
    type: 'image',
    url: 'https://ytubybkoucltwnselbhc.supabase.co/storage/v1/object/public/Merch/prototito_transmedia.png',
    caption: 'Pulsa el gato',
  },
];

const MiniverseModal = lazy(() => import('@/components/MiniverseModal'));
const ARExperience = lazy(() => import('@/components/ar/ARExperience'));
const AutoficcionPreviewOverlay = lazy(() => import('@/components/novela/AutoficcionPreviewOverlay'));
const LiteraturaAppOverlay = lazy(() => import('@/components/novela/LiteraturaAppOverlay'));
const LoginOverlay = lazy(() => import('@/components/ContributionModal/LoginOverlay'));
const PdfPreviewDocument = lazy(() => import('@/components/transmedia/PdfPreviewDocument'));
const HashtagButton3D = lazy(() => import('@/components/HashtagButton3D'));
import {
  GAT_COSTS,
  SHOWCASE_REQUIRED_GAT,
  MOVEMENT_COLLABORATOR_CALL_ITEMS,
  LEGACY_TAZA_VIEWER_ENABLED,
  SHOWCASE_BADGE_IDS,
  EXPLORER_BADGE_STORAGE_KEY,
  HERO_PENDING_MINIVERSE_SELECTION_KEY,
  LOGIN_RETURN_KEY,
  EXPLORER_BADGE_REWARD,
  EXPLORER_BADGE_NAME,
  SHOWCASE_OPEN_TRANSITION,
  INTERACTIVE_EXPERIENCE_GOAL,
  DEFAULT_BADGE_STATE,
  requestCameraAccess,
  MINIVERSO_TILE_GRADIENTS,
  MINIVERSO_TILE_COLORS,
  VITRINA_MIRROR_EFFECTS,
  ORACULO_URL,
  CAUSE_SITE_URL,
  MINIVERSO_EDITORIAL_INTERCEPTION_ENABLED,
  readStoredJson,
  MINIVERSO_VERSE_EFFECTS,
  shuffleArray,
  OBRA_VOICE_MODES,
  DEFAULT_OBRA_VOICE_MODE_ID,
  MOBILE_OBRA_SECONDARY_CTA_STATES,
  normalizeSilvestrePrompt,
  showcaseDefinitions,
  formats,
  getHashAnchor,
  parseNumericValue,
  extractFocusIncomingGAT,
  getFocusParamFromLocation,
  CAUSE_ACCORDION,
  ORACULO_RECOMMENDED_SHOWCASE_KEY,
} from '@/components/transmedia/transmediaConstants';

const OBRA_TRAILER_URL = 'https://ytubybkoucltwnselbhc.supabase.co/storage/v1/object/public/cedes/gatoencerrado-trailer-web.mp4';

const SHOWCASE_EYEBROW_COLOR = {
  copycats:            'text-sky-300',
  lataza:              'text-amber-300',
  miniversoNovela:     'text-violet-300',
  miniversoSonoro:     'text-cyan-300',
  miniversoGrafico:    'text-fuchsia-300',
  miniversoMovimiento: 'text-emerald-300',
  apps:                'text-emerald-300',
  oraculo:             'text-violet-300',
  miniversos:          'text-purple-300',
};

const getFocusSourceParamFromLocation = (locationLike) => {
  if (!locationLike) return null;

  const searchParams = new URLSearchParams(locationLike.search || '');
  const fromSearch = searchParams.get('from') || searchParams.get('source');
  if (fromSearch) return normalizeBridgeKey(fromSearch);

  const hashRaw = String(locationLike.hash || '');
  const [hashAnchor, hashQuery = ''] = hashRaw.split('?');
  if (normalizeBridgeKey(hashAnchor) !== 'transmedia' || !hashQuery) return null;

  const hashParams = new URLSearchParams(hashQuery);
  const fromHash = hashParams.get('from') || hashParams.get('source');
  return fromHash ? normalizeBridgeKey(fromHash) : null;
};

const SHOWCASE_CARD_GRADIENT = {
  copycats:            'to-sky-900/25',
  lataza:              'to-amber-900/25',
  miniversoNovela:     'to-violet-900/25',
  miniversoSonoro:     'to-cyan-900/25',
  miniversoGrafico:    'to-fuchsia-900/25',
  miniversoMovimiento: 'to-emerald-900/25',
  apps:                'to-emerald-900/25',
  oraculo:             'to-violet-900/25',
  miniversos:          'to-rose-900/35',
};

// Botón de la vitrina recomendada para quien llega con pase (1 nov 2026, noche,
// a propuesta de Carlos): no lleva a iniciar sesión, lleva a su forma, como el
// toque en la tarjeta. Magenta, el color que ya marca la recomendada, y un
// rótulo corto que es verdad tanto si la forma vino del ranking como si la
// eligió en la cuadrícula del Umbral. «Entra en escena» (Carlos, 1 nov, noche):
// anuncia el nivel de participación que hay al abrir la vitrina, cuyo primer
// bloque ya dice «Al entrar en escena…». Las demás vitrinas reveladas conservan
// el botón amarillo a iniciar sesión.
const VITRINA_TU_FORMA_LABEL = 'Entra en escena';
// Mientras la pregunta madre no se ha contestado, el botón dice lo que va a
// pasar: la tarjeta gira y se contesta ahí mismo (Carlos, 13 nov 2026).
const VITRINA_IMPROVISA_LABEL = 'Improvisa una respuesta';
// Quien ya contestó y dejó el tablero a medias en la tarjeta (13 nov 2026).
const VITRINA_SIGUE_LABEL = 'Sigue donde quedaste';
// De ahí en adelante el botón dice el momento de la forma con la palabra de la
// línea de la Memoria —«Entre bambalinas», «Termina la escena», «Tu memoria»—,
// la misma que el botón del recuadro «Lo que deja la duda» (Carlos, 17 nov
// 2026; ROTULO_DEL_MOMENTO en bitacoraShared.js).

const VITRANA_QUESTION_BY_SHOWCASE = {
  miniversos:          '¿Qué significa para ti habitar una emoción delante de otros?',
  miniversoSonoro:     '¿Qué sigue sonando en ti cuando ya no queda nada que mirar?',
  miniversoGrafico:    '¿Qué te ocurre cuando alguien más interpreta tu apariencia?',
  miniversoMovimiento: '¿Qué sabe tu cuerpo antes de que el pensamiento alcance a nombrarlo?',
  apps:                '¿Qué cambia en ti cuando una decisión tuya cambia el rumbo de una historia?',
  copycats:            '¿Qué descubres de ti al verte fallar desde afuera?',
  lataza:              '¿Cuándo un objeto deja de ser para ti solo un objeto?',
  miniversoNovela:     '¿Qué cambia en ti cuando una experiencia personal se convierte en relato?',
  cine:                '¿Qué descubres de ti al verte fallar desde afuera?',
  oraculo:             '¿Cuándo reconoces en otros una experiencia que creías solo tuya?',
};

// El sorteo de quien llega sin Primer acto (Carlos, 8 dic 2026): la forma que
// la ruleta le dio. Se guarda una vez y no se vuelve a sortear. Ver más abajo,
// junto a las tres esferas.
const FORMA_SORTEADA_KEY = 'gatoencerrado:forma-sorteada';
// El sorteo, en espera (Carlos, 12 dic 2026): «no tienes que borrar el código
// de sorteo, simplemente dejarlo en standby y dejar que el segundo acto se
// revele tal como es». Quien llega sin Primer acto escoge su pregunta sin que
// el azar le encienda una. Para volver a encenderlo: false.
const SORTEO_EN_ESPERA = true;
// El carril parejo (bloque 3 del plan del 14 dic 2026; Carlos, 15 dic: «la
// experiencia del carrusel iba a ser igual en todas las posibilidades […]
// tomar como referencia la visita que pasa directo al segundo acto»). Con
// Primer acto o sin él: las nueve a color, la pregunta con el cursor o el
// toque, el aviso y el botón que voltea. La recomendada solo queda al centro:
// sin color propio, sin borde, sin su botón ni su emblema y sin giro solo.
// Deshace la regla del 7 dic («la recomendada gira sola»; nota en D-72 y
// D-81). Para volver a lo de antes: false.
const CARRIL_PAREJO = true;
// Las tres esferas se mudan al pozo del Primer acto (bloque 3 del plan del 14
// dic 2026): el sitio ya no las juega al llegar con el boleto. El componente
// (TresEsferas.jsx) se queda; el sorteo dormido lo sigue usando. Se publica el
// mismo día que el Primer acto que las trae. Para volver a lo de antes: false.
const ESFERAS_EN_EL_POZO = true;
// El emblema en esfera sobre «Improvisa una respuesta» de la forma escogida (7
// dic 2026), retirado el 15 dic 2026 (Carlos). Para volver a ponerlo: true.
const EMBLEMA_EN_LA_BISAGRA = false;

// El nombre de la forma que se revuelve, en su propio componente (9 dic 2026):
// antes el revuelto vivía en Transmedia y cada letra volvía a dibujar la
// galería y la ficha enteras, decenas de veces por segundo, justo durante el
// viaje desde el cuaderno (en el iPhone se veía «choppy» y la app instalada
// se cerraba).
function TituloQueSeRevuelve({ texto, activo, demora }) {
  const visto = useScrambleText(texto, { active: activo, demora });
  return visto;
}
// El video de la obra se reproduce al montarse, una sola vez: con una
// función en línea, React lo volvía a llamar en cada dibujo.
const reproducirAlMontar = (el) => { if (el) el.play().catch(() => {}); };
// De la ficha al cuaderno en pantallas angostas: lo que tarda la página en
// apagarse debajo del vestíbulo (index.css, html[data-vestibulo], 0.5 s).
const CUADERNO_TRAS_LA_FICHA_MS = 560;

// La entrada propia de la ficha en el historial (ver cerrarConAtrasRef) y los
// «atrás» que la retiran, que no son de la persona.
const FICHA_EN_EL_HISTORIAL = 'gatoencerradoFichaAbierta';
const RETIROS_DE_LA_FICHA = new WeakSet();

const Transmedia = ({ allianceOnlyMode = false }) => {
  const [isMiniverseOpen, setIsMiniverseOpen] = useState(false);
  const [hasLoadedMiniverseModal, setHasLoadedMiniverseModal] = useState(false);
  const [isMiniverseShelved, setIsMiniverseShelved] = useState(false);
  const [miniverseContext, setMiniverseContext] = useState(null);
  const [miniverseInitialTabId, setMiniverseInitialTabId] = useState(null);
  const [activeShowcase, setActiveShowcase] = useState(null);
  const hasHandledDeepLinkRef = useRef(false);
  const [showcaseContent, setShowcaseContent] = useState({});
  const showcaseRef = useRef(null);
  const supportSectionRef = useRef(null);
  const [isMiniversoEditorialModalOpen, setIsMiniversoEditorialModalOpen] = useState(false);
  const [showAutoficcionPreview, setShowAutoficcionPreview] = useState(false);
  const [hasLoadedAutoficcionPreview, setHasLoadedAutoficcionPreview] = useState(false);
  const [showLiteraturaApp, setShowLiteraturaApp] = useState(false);
  const [obraCardIndex, setObraCardIndex] = useState(0);
  const obraCardDirRef = useRef(0);
  const [mobileVitranaRevealId, setMobileVitranaRevealId] = useState(null);
  const [desktopVitranaRevealId, setDesktopVitranaRevealId] = useState(null);
  const [showMobilePortalLogin, setShowMobilePortalLogin] = useState(false);
  // La ficha que se abre desde el cuaderno del vestíbulo llega ya en su lugar,
  // sin su animación de entrada: el vestíbulo dibujó el marco y la esfera
  // viajó a su emblema (26 nov 2026).
  const [fichaDesdeElVestibulo, setFichaDesdeElVestibulo] = useState(false);
  const [viajeALaFicha, setViajeALaFicha] = useState(false);
  // El pulso de la ficha, destapado con «Déjame un pulso →» (Carlos, 9 dic
  // 2026): la ficha lo esconde desde el 30 nov («para no atiborrar»); recorrido
  // el método, el botón del recuadro lo destapa ahí mismo, debajo. Se vuelve a
  // esconder al cambiar o cerrar la ficha.
  const [pulsoDeLaFicha, setPulsoDeLaFicha] = useState(null);
  // El login que abre «Interpretar» desde el cuaderno lleva la imagen y el
  // nombre de la forma (26 nov 2026).
  const [loginDeLaForma, setLoginDeLaForma] = useState(null);
  const [hasLoadedMobilePortalLogin, setHasLoadedMobilePortalLogin] = useState(false);
  const {
    micPromptVisible,
    transcript,
    micError,
    isListening,
    showSilvestreCoins,
    isSilvestreResponding,
    isSilvestreFetching,
    isSilvestrePlaying,
    pendingSilvestreAudioUrl,
    silvestreThinkingMessage,
    isSilvestreThinkingPulse,
    getSpentSilvestreSetForMode,
    isSilvestreQuestionFullySpent,
    getSilvestreQuestionProgress,
    markSilvestreQuestionSpent,
    handleOpenSilvestreChat,
    handleSendSilvestrePreset,
    handlePlayPendingAudio,
    resetSilvestreQuestions,
  } = useSilvestreVoice();
  const {
    obraModeUsage,
    obraEmotionOrbs,
    incrementObraModeUsage,
  } = useObraEmotionTracking();
  const [recommendedShowcaseId, setRecommendedShowcaseId] = useState(null);
  const [focusLockShowcaseId, setFocusLockShowcaseId] = useState(null);
  const [focusIncomingGAT, setFocusIncomingGAT] = useState(null);
  const [focusAppMetadata, setFocusAppMetadata] = useState(null);
  const [isMovementCreditsOpen, setIsMovementCreditsOpen] = useState(false);
  const [openCollaboratorId, setOpenCollaboratorId] = useState(null);
  // "AL ENTRAR EN ESCENA…" y Cómplices comparten columna en cada
  // miniverso — solo uno de los dos acordeones puede estar abierto a la vez.
  const [isArtesaniasDeviceInfoOpen, setIsArtesaniasDeviceInfoOpen] = useState(false);
  const [isDramaDeviceInfoOpen, setIsDramaDeviceInfoOpen] = useState(false);
  const [isCineDeviceInfoOpen, setIsCineDeviceInfoOpen] = useState(false);
  const [isGraficosDeviceInfoOpen, setIsGraficosDeviceInfoOpen] = useState(false);
  const [isLiteraturaDeviceInfoOpen, setIsLiteraturaDeviceInfoOpen] = useState(false);
  const [isSonoridadesDeviceInfoOpen, setIsSonoridadesDeviceInfoOpen] = useState(false);
  const [movementFeaturedIndex, setMovementFeaturedIndex] = useState(0);
  const [detonadoresHintActive, setDetonadoresHintActive] = useState(false);
  const detonadoresHintFiredRef = useRef(false);
  const { isMobileViewport, canUseInlinePlayback, requestMobileVideoPresentation } = useMobileVideoPresentation();
  // El carrusel de vitrinas (mobileVitranaRevealId / navegación a portal) se
  // muestra vía CSS con "lg:hidden" (breakpoint 1024px) — no con los 768px de
  // isMobileViewport (ese es de useMobileVideoPresentation, para decisiones de
  // reproducción de video, otro criterio). Antes del fix, un iPad en portrait
  // (768-1023px) mostraba la tarjeta del carrusel pero handleFormatClick creía
  // que era "desktop" y actualizaba el estado que esa tarjeta nunca escucha —
  // el toque no hacía nada. Este check replica el breakpoint real del CSS.
  const [isVitrinaCarouselViewport, setIsVitrinaCarouselViewport] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(max-width: 1023px)').matches;
  });
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const query = window.matchMedia('(max-width: 1023px)');
    const handleChange = () => setIsVitrinaCarouselViewport(query.matches);
    handleChange();
    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, []);
  // Una sola ficha para todos (Carlos, 9 dic 2026: «pasamos a hacer el número
  // 2, ¿no? Que el teléfono abra la misma ficha que el escritorio»). La ficha
  // de escritorio ya trae el método, el pulso y el viaje desde el cuaderno; en
  // pantallas angostas va a una columna (index.css, «Una sola ficha»). Las
  // páginas de cada forma (Portal*.jsx) se quedan para los enlaces directos.
  // Esa misma tarde, antes, la tableta vertical había pasado a la página
  // propia (propuesta 3); para volver a ella, `isVitrinaCarouselViewport`.
  const fichaEnSuPagina = false;
  const { user, session, isDevAuth } = useAuth();
  const { hasActiveSubscription } = useActiveSubscription(user?.id, session);
  const isAuthenticated = Boolean(user);
  const isSubscriber = Boolean(
    user?.user_metadata?.isSubscriber ||
      user?.user_metadata?.is_subscriber ||
      user?.user_metadata?.subscription_status === 'active' ||
      user?.app_metadata?.roles?.includes?.('subscriber') ||
      hasActiveSubscription
  );
  const navigate = useNavigate();
  const location = useLocation();
  const [isNarrativeDramaOpen, setIsNarrativeDramaOpen] = useState(false);
  const [isDramaResonanceOpen, setIsDramaResonanceOpen] = useState(false);

  // Mapa showcaseId → clave de portal usada en ResonanceModal / localStorage
  const SHOWCASE_TO_PORTAL = {
    miniversos:        'obra',
    miniversoNovela:   'literatura',
    lataza:            'artesanias',
    miniversoGrafico:  'grafico',
    copycats:          'cine',
    miniversoSonoro:   'sonoridades',
    miniversoMovimiento: 'movimiento',
    apps:              'juegos',
    oraculo:           'oraculo',
  };
  // Desde las filas de «Entre bambalinas», en la tarjeta (15 nov 2026): a qué
  // lado de la ficha se llega. Por el revés, la Memoria; por el frente, la obra
  // destacada. En teléfono la ficha es la página del portal y la seña viaja con
  // la navegación.
  const abrirMetodoAlLlegarRef = useRef(null);
  const irALaObraDestacadaRef = useRef(null);
  // La pregunta ya volvió (pasaron los días) y el regreso sigue sin contestar.
  const elRegresoYaVolvio = (formatId) => {
    const portal = SHOWCASE_TO_PORTAL[formatId];
    if (!portal) return false;
    const progreso = readResonanceProgress(portal);
    if (!progreso.l1Done || progreso.bitacoraDone) return false;
    const regreso = progreso.record.bitacora_available_at;
    return Boolean(regreso) && new Date(regreso).getTime() <= Date.now();
  };

  // Indica si el usuario ya contestó el Nivel 1 del portal activo
  const [activePortalL1Done, setActivePortalL1Done] = useState(false);
  const [activePortalL2Done, setActivePortalL2Done] = useState(false);
  const [activePortalL2Answer, setActivePortalL2Answer] = useState(null);
  const [activePortalL3Done, setActivePortalL3Done] = useState(false);
  const [activePortalL3Step3, setActivePortalL3Step3] = useState(null);
  const [activePortalL3RecommendedPortal, setActivePortalL3RecommendedPortal] = useState(null);
  const [activePortalL3RecommendedForma, setActivePortalL3RecommendedForma] = useState(null);
  const [activePortalBitacoraDone, setActivePortalBitacoraDone] = useState(false);
  const [showL3RewardCoins, setShowL3RewardCoins] = useState(false);
  const [showL3RewardChip, setShowL3RewardChip] = useState(false);

  // Lee localStorage cada vez que cambia la vitrana activa
  useEffect(() => {
    const portal = SHOWCASE_TO_PORTAL[activeShowcase];
    if (!portal) {
      setActivePortalL1Done(false); setActivePortalL2Done(false);
      setActivePortalL2Answer(null); setActivePortalL3Done(false); setActivePortalL3Step3(null);
      return;
    }
    const progress = readResonanceProgress(portal);
    setActivePortalL1Done(progress.l1Done);
    setActivePortalL2Done(progress.l2Done);
    setActivePortalL2Answer(progress.l2Answer);
    setActivePortalL3Done(progress.l3Done);
    setActivePortalL3Step3(progress.l3Step3);
    setActivePortalL3RecommendedPortal(progress.l3RecommendedPortal);
    setActivePortalL3RecommendedForma(progress.l3RecommendedForma);
    setActivePortalBitacoraDone(progress.bitacoraDone);
  }, [activeShowcase]);

  // Indica si el usuario completó la experiencia narrativa del portal activo
  // (siempre false hasta que el trigger de GATokens escriba experience_ts)
  const [activePortalExperienceDone, setActivePortalExperienceDone] = useState(false);

  // Relee localStorage cuando cambia la vitrana o se cierra cualquier ResonanceModal
  const refreshActivePortalL1 = useCallback(() => {
    const portal = SHOWCASE_TO_PORTAL[activeShowcase];
    if (!portal) return;
    const progress = readResonanceProgress(portal);
    setActivePortalL1Done(progress.l1Done);
    setActivePortalL2Done(progress.l2Done);
    setActivePortalL2Answer(progress.l2Answer);
    setActivePortalExperienceDone(progress.experienceDone);
    setActivePortalL3Done(progress.l3Done);
    setActivePortalL3Step3(progress.l3Step3);
    setActivePortalL3RecommendedPortal(progress.l3RecommendedPortal);
    setActivePortalL3RecommendedForma(progress.l3RecommendedForma);
    setActivePortalBitacoraDone(progress.bitacoraDone);
  }, [activeShowcase]);

  // También lee experience_ts al cambiar vitrana
  useEffect(() => {
    const portal = SHOWCASE_TO_PORTAL[activeShowcase];
    if (!portal) { setActivePortalExperienceDone(false); return; }
    try {
      const raw = localStorage.getItem(`gatoencerrado:resonance:${portal}`);
      setActivePortalExperienceDone(!!(raw && JSON.parse(raw).experience_ts));
    } catch { setActivePortalExperienceDone(false); }
  }, [activeShowcase]);
  useEffect(() => { setHeartBounceKey(0); }, [activeShowcase]);
  const [isLiteraturaResonanceOpen, setIsLiteraturaResonanceOpen] = useState(false);
  const [isArtesaniasResonanceOpen, setIsArtesaniasResonanceOpen] = useState(false);
  const [isGraficosResonanceOpen, setIsGraficosResonanceOpen] = useState(false);
  const [isCineResonanceOpen, setIsCineResonanceOpen] = useState(false);
  const [isSonoroResonanceOpen, setIsSonoroResonanceOpen] = useState(false);
  const [isMovimientoResonanceOpen, setIsMovimientoResonanceOpen] = useState(false);
  const [isJuegosResonanceOpen, setIsJuegosResonanceOpen] = useState(false);
  const [isOraculoResonanceOpen, setIsOraculoResonanceOpen] = useState(false);
  const [heartBounceKey, setHeartBounceKey] = useState(0);
  const pendingAutoResonanceRef = useRef(null);

  useEffect(() => {
    if (!isNarrativeDramaOpen) return;
    const handler = (e) => { if (e.key === 'Escape') setIsNarrativeDramaOpen(false); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isNarrativeDramaOpen]);

  const releaseDesktopFocusLock = useCallback(() => {
    setFocusLockShowcaseId(null);
    setFocusIncomingGAT(null);
    setFocusAppMetadata(null);
  }, []);
  const {
    showcaseCarouselIndex,
    setShowcaseCarouselIndex,
    mobileShowcaseIndex,
    setMobileShowcaseIndex,
    mobileSwipeBlockTapRef,
    visibleShowcases,
    handleShowcaseNextBatch,
    handleShowcasePrevBatch,
    handleMobileShowcaseNext,
    handleMobileShowcasePrev,
    handleMobileShowcaseTouchStart,
    handleMobileShowcaseTouchMove,
    handleMobileShowcaseTouchEnd,
  } = useShowcaseCarousel({
    isMobileViewport,
    focusLockShowcaseId,
    releaseDesktopFocusLock,
    location,
  });
  const isSafari = isSafariBrowser();
  const {
    baseEnergyByShowcase,
    availableGATokens,
    sonoroSpent, setSonoroSpent,
    graphicSpent, setGraphicSpent,
    novelaQuestions, setNovelaQuestions,
    tazaActivations, setTazaActivations,
    showcaseBoosts, setShowcaseBoosts,
    showcaseEnergy, setShowcaseEnergy,
    tokenPrecareContext, setTokenPrecareContext,
    quironSpent, setQuironSpent,
    syncTransmediaCredits,
    trackTransmediaCreditEvent,
    hasSyncedOnce,
  } = useTransmediaCredits({ isAuthenticated, userId: user?.id, toast });
  const { isMerchCheckoutLoading, handleOpenNovelaReserve } = useMerchCheckout({ userEmail: user?.email, activeShowcase, toast });
  const [movementPendingAction, setMovementPendingAction] = useState(null);
  const [useLegacyTazaViewer, setUseLegacyTazaViewer] = useState(LEGACY_TAZA_VIEWER_ENABLED);
  const isDesktopFocusLockActive = Boolean(focusLockShowcaseId) && !isMobileViewport;

  // ── El carril de las vitrinas (prueba de Carlos, 24 nov 2026) ──────────────
  // Solo con ?carril=1 (se recuerda en la sesión; ?carril=0 lo apaga). Las nueve
  // vitrinas en un carril horizontal que se desliza solo, del alto que deja la
  // pantalla y sin recortarlas (index.css, .carril-de-vitrinas). Sin la marca,
  // las vitrinas siguen como siempre.
  const [enCarril] = useState(leerCarril);
  // Si la portada no la empezó (se llegó directo), la precarga arranca aquí.
  useEffect(() => { precargarVitrinas(); }, []);
  // En pantallas angostas (iPhone SE, 375 px) va una tarjeta a la vez, de
  // orilla a orilla, con los nueve puntitos de galería (Carlos, 24 nov 2026:
  // al dorso hay un formulario y apretado da fricción).
  const [carrilDeUna, setCarrilDeUna] = useState(false);
  // En teléfono, la ceja y el título conviven con la tarjeta si caben con ella
  // entera (y con alto para el formulario del dorso); solo en pantallas como
  // el SE se sacrifica el título (Carlos, 24 nov 2026).
  const [carrilConTitulo, setCarrilConTitulo] = useState(false);
  const carrilConTituloRef = useRef(false);
  const [tarjetaVisible, setTarjetaVisible] = useState(0);
  // El carril da la vuelta (paso 3, Carlos, 24 nov 2026): las nueve van tres
  // veces y la de en medio es la original; las copias de los extremos son
  // solo de vista (frente de la tarjeta, sin formulario ni marcas). Al
  // detenerse cerca de una orilla, el carril salta en silencio a la posición
  // equivalente del juego de en medio: siempre hay vecinas a los dos lados y
  // la recomendada queda al centro. El SE (una a la vez, con puntitos) no da
  // la vuelta.
  // Al volver del cuaderno del vestíbulo sideral solo queda su tarjeta (Carlos,
  // 26 nov 2026: «solo se vea la tarjeta que está en espera»; «siempre y
  // cuando sea regresando de cuaderno holográfico. Y no antes»). Dura la
  // visita.
  const SOLO_SU_TARJETA_KEY = 'gatoencerrado:solo-su-tarjeta';
  // Desde el 8 dic 2026 (Carlos: «Sí, quítala; que se vean las nueve»), al
  // volver del cuaderno se ven las nueve, con la suya al centro: quien tocaba
  // «Hilar mi memoria» en vez de «Ver las otras formas» ya no las encontraba.
  // La marca que haya quedado en la pestaña se borra al llegar.
  const [soloSuTarjetaId, setSoloSuTarjetaId] = useState(() => {
    try { window.sessionStorage.removeItem(SOLO_SU_TARJETA_KEY); } catch { /* sin almacenamiento */ }
    return null;
  });
  const quedarSoloSuTarjeta = (formatId) => {
    if (!formatId) return;
    setSoloSuTarjetaId(formatId);
    try { window.sessionStorage.setItem(SOLO_SU_TARJETA_KEY, formatId); } catch { /* sin almacenamiento */ }
  };
  // ── El mazo de las escenas (Carlos, 10 dic 2026, maqueta v8) ──
  // Las formas que llegaron a su regreso (con la pregunta de vuelta o ya
  // contestada) dejan su lugar en la galería y se juntan en una sola tarjeta,
  // en el lugar de la primera que llegó. Arriba, las que tienen el segundo acto
  // por cerrar (el beacon); las cerradas son dorsos, la más reciente primero.
  // Reemplaza a las vitrinas de «Escena cumplida».
  const MAZO_DEL_CARRIL = 'mazo';
  const [relojDelMazo, setRelojDelMazo] = useState(0);
  const [seVuelvenCabina, setSeVuelvenCabina] = useState([]);
  const fechaDelMazo = (iso) => {
    const t = iso ? new Date(iso).getTime() : NaN;
    return Number.isNaN(t) ? Infinity : t;
  };
  const enElMazo = formats
    .map((f) => {
      const portal = SHOWCASE_TO_PORTAL[f.id];
      const momento = momentoDeLaForma(portal);
      if (momento !== 'regreso' && momento !== 'memoria') return null;
      const { record } = readResonanceProgress(portal);
      return { id: f.id, cerrada: momento === 'memoria', llegada: fechaDelMazo(record.bitacora_available_at), cierre: fechaDelMazo(record.bitacora_completed_at) };
    })
    .filter(Boolean);
  const cierreReciente = (t) => (t === Infinity ? 0 : t);
  const cartasDelMazo = enElMazo
    .filter((c) => !seVuelvenCabina.includes(c.id))
    .sort((a, b) => (Number(a.cerrada) - Number(b.cerrada)) || (a.cerrada ? cierreReciente(b.cierre) - cierreReciente(a.cierre) : 0));
  const mazoActivo = cartasDelMazo.some((c) => !c.cerrada);
  const anfitrionDelMazo = cartasDelMazo.length
    ? [...cartasDelMazo].sort((a, b) => a.llegada - b.llegada)[0].id
    : null;
  const firmaDelMazo = `${anfitrionDelMazo}|${cartasDelMazo.map((c) => `${c.id}${c.cerrada ? '.' : '*'}`).join(',')}|${seVuelvenCabina.join(',')}`;
  const juegoDelCarril = useMemo(() => {
    const juego = [];
    formats.forEach((f) => {
      if (f.id === anfitrionDelMazo) juego.push({ id: MAZO_DEL_CARRIL, __mazo: true });
      if (cartasDelMazo.some((c) => c.id === f.id)) return;
      juego.push(seVuelvenCabina.includes(f.id) ? { ...f, __seVuelveCabina: true } : f);
    });
    return juego;
  }, [firmaDelMazo]); // eslint-disable-line react-hooks/exhaustive-deps
  // De qué lado del mazo estaba cada carta, para que entre desde ahí.
  const ladoEnElMazo = Object.fromEntries(cartasDelMazo.map((c) => [
    c.id,
    formats.findIndex((f) => f.id === c.id) < formats.findIndex((f) => f.id === anfitrionDelMazo) ? 'izq' : 'der',
  ]));
  const miembrosDelMazoRef = useRef([]);
  miembrosDelMazoRef.current = cartasDelMazo.map((c) => c.id);
  const mazoActivoRef = useRef(false);
  mazoActivoRef.current = mazoActivo;
  // La tarjeta que llega a su regreso con la galería a la vista se vuelve
  // cabina en su lugar y luego entra al mazo (Carlos, 10 dic 2026). Al llegar
  // a la página, las que ya estaban en regreso van directo al mazo.
  const pendientesDelMazo = enElMazo.filter((c) => !c.cerrada).map((c) => c.id).join(',');
  const pendientesVistosRef = useRef(null);
  const tiemposDelMazoRef = useRef([]);
  useEffect(() => {
    const ahora = pendientesDelMazo ? pendientesDelMazo.split(',') : [];
    const antes = pendientesVistosRef.current;
    pendientesVistosRef.current = ahora;
    if (antes === null) return;
    const nuevas = ahora.filter((id) => !antes.includes(id));
    if (!nuevas.length) return;
    setSeVuelvenCabina((previo) => [...previo, ...nuevas]);
    tiemposDelMazoRef.current.push(window.setTimeout(
      () => setSeVuelvenCabina((previo) => previo.filter((id) => !nuevas.includes(id))),
      1700
    ));
  }, [pendientesDelMazo]);
  useEffect(() => () => tiemposDelMazoRef.current.forEach((t) => window.clearTimeout(t)), []);
  // Un reloj para el momento en que se cumplen los días de Entre bambalinas.
  useEffect(() => {
    const proximas = formats
      .map((f) => readResonanceProgress(SHOWCASE_TO_PORTAL[f.id]))
      .filter((p) => p.l1Done && !p.bitacoraDone)
      .map((p) => fechaDelMazo(p.record.bitacora_available_at))
      .filter((t) => t !== Infinity && t > Date.now());
    if (!proximas.length) return undefined;
    const espera = Math.min(...proximas) - Date.now() + 80;
    if (espera > 2147483647) return undefined;
    const t = window.setTimeout(() => setRelojDelMazo((n) => n + 1), espera);
    return () => window.clearTimeout(t);
  }, [relojDelMazo, firmaDelMazo]); // eslint-disable-line react-hooks/exhaustive-deps

  const soloSuTarjeta = enCarril && Boolean(soloSuTarjetaId) && juegoDelCarril.some((f) => f.id === soloSuTarjetaId);
  // Con pocas tarjetas el carril no da vueltas: con menos de las que caben en
  // la pantalla se repetirían a la vista.
  const copiasDelCarril = enCarril && !carrilDeUna && !soloSuTarjeta && juegoDelCarril.length >= 5 ? 3 : 1;
  const listaDelCarril = useMemo(
    () => Array.from({ length: copiasDelCarril }, (_, c) => juegoDelCarril
      .filter((f) => !soloSuTarjeta || f.id === soloSuTarjetaId)
      .map((f) => ({ ...f, __copia: copiasDelCarril === 3 ? c : 1 }))).flat(),
    [copiasDelCarril, soloSuTarjeta, soloSuTarjetaId, juegoDelCarril]
  );
  const irALaOriginal = useCallback((copia, pista, formatId = null) => {
    if (copia === 1 || !pista || !pista.children[formats.length]) return;
    const primera = pista.children[0];
    const vuelta = pista.children[formats.length].offsetLeft - primera.offsetLeft;
    pista.scrollLeft += copia === 0 ? vuelta : -vuelta;
    // En la orilla de una vuelta (Carlos, 15 dic 2026: El drama, la primera,
    // tocada a la derecha de La pregunta, la última) el salto deja el centro
    // de la pantalla en la vuelta de al lado, y el vigía del carril (alMover)
    // la regresaba a la del medio: la tarjeta giraba fuera de la vista y solo
    // se veía un brinco. Ahí la original se desliza al centro y gira ahí.
    const centro = pista.scrollLeft + pista.clientWidth / 2 - primera.offsetLeft;
    if (!formatId || (centro >= vuelta && centro < 2 * vuelta)) return;
    const original = pista.querySelector(`[data-tarjeta-forma="${formatId}"]`);
    if (!original) return;
    const caja = original.getBoundingClientRect();
    const marco = pista.getBoundingClientRect();
    pista.scrollTo({ left: pista.scrollLeft + (caja.left + caja.width / 2) - (marco.left + marco.width / 2), behavior: 'smooth' });
  }, []);
  // Dos modos, según la pantalla (Carlos, 24 nov 2026):
  // - 'junto': el texto y las tarjetas caben juntos al llegar (las tarjetas
  //   no bajan de 440 px de alto ni pasan de 720): se ven así, sin botón.
  // - 'boton': no caben. Al llegar solo están el título, el texto y «Forma
  //   parte del tuyo»; el botón quita el texto y deja la ceja, el título y la
  //   galería juntos en la pantalla. Nunca una vitrina cortada.
  // null mientras se mide (un cuadro): ni tarjetas ni botón.
  const [modoCarril, setModoCarril] = useState(null);
  // En el teléfono, quien llega sin Primer acto, sin cuenta y sin ninguna
  // forma empezada ve las tarjetas de entrada, sin pasar por el botón (D-81,
  // Carlos, 6 dic 2026: la «concesión» del 27 nov «hay que bypasearla para
  // este caso también»). No trae forma recomendada ni momento que anunciar:
  // el botón no tendría nada que decirle.
  // La misma regla vale después de montar (Carlos, 7 dic 2026, con captura:
  // «ahí sigo viendo el botón para revelar la galería»): si la pantalla pasa a
  // medir como teléfono con la página ya abierta (el teléfono se enderezó, o
  // la ventana se angostó), la medida del carril la vuelve a consultar.
  const llegaSinBotonAlTelefono = () => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    if (!window.matchMedia('(max-width: 767px)').matches) return false;
    // El día del regreso ya no se queda el botón «Termina la escena» (Carlos,
    // 10 dic 2026): llegan las tarjetas con el mazo en medio. La forma en
    // regreso ya está empezada, así que entra por la regla de abajo.
    // Con una forma empezada (en espera o en su memoria) llegan las nueve
    // tarjetas, con la suya al centro y su «Hilar mi memoria» (Carlos, 8 dic
    // 2026: «Sí, quita el botón; que lleguen las nueve»). Retira el botón del
    // 27 nov para este caso; solo lo conserva quien trae un boleto por estrenar.
    if (CATALOG.some((f) => readResonanceProgress(f.key).l1Done)) {
      // Sin esferas en el sitio, el boleto ya no pide el botón.
      if (ESFERAS_EN_EL_POZO) return true;
      let boleto = null;
      try { boleto = window.sessionStorage.getItem('gatoencerrado:llega-con-boleto'); } catch { boleto = null; }
      return !boleto;
    }
    // Sin Primer acto (D-81) y sin cuenta. La primera vez, la ruleta va
    // primero, como con el boleto (Carlos, 8 dic 2026): entra por el botón y
    // el sorteo. Sin botón, solo quien ya tiene su forma (sorteada o escogida).
    if (safeGetItem('gatoencerrado:bienvenida-completed') !== '1') {
      if (!SEGUNDO_ACTO_SIN_PRIMER_ACTO || user) return false;
      // Con el sorteo en espera, entra sin botón, como antes del 8 dic.
      if (SORTEO_EN_ESPERA) return true;
      return Boolean(safeGetItem(FORMA_SORTEADA_KEY) || safeGetItem('gatoencerrado:forma-elegida'));
    }
    // Con Primer acto también (Carlos, 7 dic 2026: «que vuelva igual para
    // quien ya hizo el Primer acto»), pero la ruleta de las tres esferas va
    // primero («los que vienen del primer acto primero tienen la animación de
    // tipo ruleta»): solo entra sin botón quien ya la jugó y no trae un
    // boleto por estrenar. A los demás los recibe el botón, como siempre, y
    // es el botón el que abre la llegada completa.
    // Las esferas ya se jugaron en el pozo: llega como quien no trae boleto.
    if (ESFERAS_EN_EL_POZO) return true;
    let boletoPorEstrenar = null;
    try { boletoPorEstrenar = window.sessionStorage.getItem('gatoencerrado:llega-con-boleto'); } catch { boletoPorEstrenar = null; }
    if (safeGetItem('gatoencerrado:tres-esferas-hechas') === '1') return !boletoPorEstrenar;
    // Sin la ruleta jugada, el botón queda solo para quien trae boleto (Carlos,
    // 7 dic 2026: en ninguna pantalla el botón sustituye a las tarjetas, salvo
    // la ruleta). El boleto puede venir todavía en el aviso del Primer acto,
    // que la galería lee al montarse: se asoma sin consumirlo.
    let avisoConBoleto = false;
    try { avisoConBoleto = JSON.parse(safeGetItem('bienvenida:transmedia-intent') || 'null')?.conBoleto === true; } catch { avisoConBoleto = false; }
    return !boletoPorEstrenar && !avisoConBoleto;
  };
  const llegaSinBotonAlTelefonoRef = useRef(llegaSinBotonAlTelefono);
  llegaSinBotonAlTelefonoRef.current = llegaSinBotonAlTelefono;
  const [entraSinBoton] = useState(llegaSinBotonAlTelefono);
  const [carrilRevelado, setCarrilRevelado] = useState(entraSinBoton);
  // La llegada completa (Carlos, 7 dic 2026: «ya no vamos a hacer la concesión
  // que sacrifica la descripción de las 9 formas… colocarlo y encoger las
  // tarjetas para que quepa todo de un solo golpe… siempre y cuando las
  // tarjetas no se vean chaparras»). En esa llegada sin botón, la ceja, el
  // título, la descripción y la tarjeta caben juntos: la tarjeta se encoge
  // entera, con su letra y su proporción, y asoman más vecinas. Cuando una
  // tarjeta gira para contestarse, la galería vuelve a su tamaño de siempre:
  // al dorso se escribe varios minutos y necesita la pantalla.
  // Por debajo de esta escala la pregunta de la tarjeta ya no se lee.
  const ESCALA_MINIMA_DE_LLEGADA = 0.58;
  // El renglón «Forma parte del tuyo.» (12 dic 2026) se quita solo si por su
  // culpa la llegada completa ya no cabe: en el iPhone SE dejaba la escala al
  // 58.9 %, pegada al mínimo, y en Safari caía debajo y la tarjeta salía sola,
  // sin título ni descripción (Carlos, con captura).
  const [renglonDelTuyoSobra, setRenglonDelTuyoSobra] = useState(false);
  // De esta escala para arriba se puede escribir al dorso sin que la galería
  // crezca: la tarjeta gira en su lugar y la descripción se queda. Por debajo,
  // la letra del campo sería muy chica: la galería vuelve a su tamaño.
  const ESCALA_PARA_ESCRIBIR = 0.85;
  const escalaDeLlegadaRef = useRef(1);
  // La escala ya puesta en la galería: cuando cambia, la forma del centro se
  // vuelve a centrar (el carril cambió de ancho).
  const [escalaPuesta, setEscalaPuesta] = useState(1);
  const montadaEnRef = useRef(typeof performance !== 'undefined' ? performance.now() : 0);
  const [llegadaCompleta, setLlegadaCompleta] = useState(entraSinBoton);
  const llegadaCompletaRef = useRef(entraSinBoton);
  llegadaCompletaRef.current = llegadaCompleta;
  // Lo mismo en computadoras y tabletas con la ventana baja (Carlos, 7 dic
  // 2026: «ya no íbamos a hacer concesiones»; en su captura de 1024 × 770
  // salía el botón en vez de las tarjetas). Si bajo la descripción no caben
  // las tarjetas en su tamaño más chico (440 px de alto), las flechas pasan a
  // los costados y, si aún falta, la galería se encoge entera con una escala.
  // El botón queda solo para la ruleta y para el día del regreso.
  const ALTO_MINIMO_DE_TARJETA = 440;
  const ESCALA_MINIMA_EN_VENTANA_BAJA = 0.7;
  // El dorso de las preguntas más largas pide 468 px de alto (medido en las
  // nueve, a 280 px de ancho): con menos, o con la letra encogida de más, la
  // tarjeta no gira en su lugar; la galería toma la pantalla bajo el título.
  const ALTO_PARA_ESCRIBIR = 468;
  const creceAlGirarRef = useRef(false);
  const [ventanaBaja, setVentanaBaja] = useState(false);
  const [escalaEnVentanaBaja, setEscalaEnVentanaBaja] = useState(1);
  const escalaEnVentanaBajaRef = useRef(1);
  // Las tres esferas (Carlos, 3 dic 2026: «el juego solamente tiene sentido
  // la primera vez»). Quien llega del Primer acto por Exploración trae su boleto
  // (el Primer acto lo avisa con `conBoleto`); la llegada se recuerda solo en
  // esta pestaña, por si recarga antes de escoger, y al resolverse queda hecha
  // para siempre en este navegador. Ver TresEsferas.jsx.
  const LLEGA_CON_BOLETO_KEY = 'gatoencerrado:llega-con-boleto';
  const TRES_ESFERAS_HECHAS_KEY = 'gatoencerrado:tres-esferas-hechas';
  const [llegaConBoleto, setLlegaConBoleto] = useState(() => {
    // Con las esferas en el pozo, una marca vieja de esta pestaña ya no vale.
    if (ESFERAS_EN_EL_POZO) {
      try { window.sessionStorage.removeItem(LLEGA_CON_BOLETO_KEY); } catch { /* sin almacenamiento */ }
      return null;
    }
    try { return window.sessionStorage.getItem(LLEGA_CON_BOLETO_KEY) || null; } catch { return null; }
  });
  const [tresEsferasYaHechas] = useState(() => safeGetItem(TRES_ESFERAS_HECHAS_KEY) === '1');
  // El sorteo (Carlos, 8 dic 2026: «agreguemos una ruleta al azar como hacen en
  // los casinos y copiando el sistemita que ya existe»). Quien llega sin Primer
  // acto y sin forma todavía juega la misma ruleta, pero la forma sale al azar
  // entre las nueve (no hay boleto que reconocer). Como las tres esferas, se
  // decide al montar si hay sorteo y se queda a la vista hasta el botón; la
  // forma por sortear también se decide una sola vez.
  const [sinSorteoPendiente] = useState(() => Boolean(safeGetItem(FORMA_SORTEADA_KEY) || safeGetItem('gatoencerrado:forma-elegida')));
  const [formaPorSortear] = useState(() => {
    const conEmblema = formats.filter((f) => PORTAL_EMBLEM_URL[SHOWCASE_TO_PORTAL[f.id]]);
    return conEmblema.length ? conEmblema[Math.floor(Math.random() * conEmblema.length)].id : null;
  });
  const [tresEsferasResueltas, setTresEsferasResueltas] = useState(false);
  const tresEsferasCerradasRef = useRef(false);
  // Si las tres esferas están en juego en esta llegada (se calcula más abajo,
  // junto a formaDelBotonDelCarril); la medida del carril la lee para entrar en
  // modo botón también en escritorio.
  const tresEsferasEnJuegoRef = useRef(false);
  const alCerrarLasTresEsferas = useCallback(() => { tresEsferasCerradasRef.current = true; }, []);
  const alResolverLasTresEsferas = useCallback(() => {
    setTresEsferasResueltas(true);
    safeSetItem(TRES_ESFERAS_HECHAS_KEY, '1');
    try { window.sessionStorage.removeItem(LLEGA_CON_BOLETO_KEY); } catch { /* sin almacenamiento */ }
  }, []);
  const bajarAlCarrilRef = useRef(false);
  const carrilRef = useRef(null);
  const carrilMovilRef = useRef(null);
  const yaCentroElCarrilRef = useRef({ escritorio: false, movil: false });
  const centrarEnElCarril = useCallback((pista, formaId, cual) => {
    if (!pista || !formaId) return;
    // Las formas que están en el mazo se centran en el mazo.
    const objetivo = miembrosDelMazoRef.current.includes(formaId) ? 'mazo' : formaId;
    const tarjeta = pista.querySelector(`[data-tarjeta-forma="${objetivo}"]`);
    const lugar = tarjeta ? [...pista.children].find((hijo) => hijo.contains(tarjeta)) : null;
    if (!lugar) return;
    const izquierda = lugar.offsetLeft - (pista.clientWidth - lugar.offsetWidth) / 2;
    const suave = cual !== 'nuevo' && yaCentroElCarrilRef.current[cual];
    pista.scrollTo({ left: Math.max(0, izquierda), behavior: suave ? 'smooth' : 'auto' });
    if (cual !== 'nuevo') yaCentroElCarrilRef.current[cual] = true;
  }, []);
  // Lo que antes movía el carrusel (la recomendada, el salto a la tarjeta, el
  // regreso) ahora centra esa forma en el carril.
  useEffect(() => {
    if (!enCarril) return undefined;
    const cuadro = window.requestAnimationFrame(() => {
      // Con una escena por cerrar, el mazo va en medio (Carlos, 10 dic 2026).
      centrarEnElCarril(carrilRef.current, mazoActivoRef.current ? MAZO_DEL_CARRIL : formats[(showcaseCarouselIndex + 1) % formats.length]?.id, 'escritorio');
    });
    return () => window.cancelAnimationFrame(cuadro);
  }, [enCarril, carrilRevelado, showcaseCarouselIndex, centrarEnElCarril, mazoActivo, juegoDelCarril.length]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!enCarril) return undefined;
    const cuadro = window.requestAnimationFrame(() => {
      centrarEnElCarril(carrilMovilRef.current, mazoActivoRef.current ? MAZO_DEL_CARRIL : formats[mobileShowcaseIndex % formats.length]?.id, 'movil');
    });
    return () => window.cancelAnimationFrame(cuadro);
  }, [enCarril, carrilRevelado, mobileShowcaseIndex, centrarEnElCarril, mazoActivo, juegoDelCarril.length]); // eslint-disable-line react-hooks/exhaustive-deps
  // Después del botón, la sección vuelve a su llegada: la ceja y el título
  // arriba y la galería debajo, en la misma pantalla.
  useEffect(() => {
    if (!enCarril || !carrilRevelado || !bajarAlCarrilRef.current) return undefined;
    bajarAlCarrilRef.current = false;
    const espera = window.setTimeout(() => {
      // En escritorio, la ceja y el título con la galería; en teléfono, la
      // galería llena la pantalla (con el título encima la imagen se aplasta).
      // Con la llegada completa del teléfono (7 dic 2026), la descripción se
      // queda: la sección entera, como cuando se llega sin botón (8 dic 2026:
      // tras el sorteo la página bajaba hasta la galería y el título quedaba
      // fuera, con un hueco bajo las tarjetas encogidas).
      if (window.matchMedia('(min-width: 1024px)').matches || carrilConTituloRef.current || llegadaCompletaRef.current) {
        const seccion = transmediaSectionRef.current;
        seccion?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        // Safari no corrige el rumbo si algo de arriba cambia de alto mientras
        // baja (medido el 8 dic 2026: una de cada dos veces quedaba 225 px de
        // más y el título fuera). Lo mismo que al volver del Primer acto.
        if (seccion && llegadaCompletaRef.current) sostenerLaLlegada(seccion);
      } else {
        carrilMovilRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 80);
    return () => window.clearTimeout(espera);
  }, [enCarril, carrilRevelado]);
  // La medida: cuánto alto le queda a la tarjeta debajo del texto (o, ya con
  // el botón pulsado, debajo del título) cuando la sección llega a su lugar
  // (su línea pegada al header en escritorio, a 16 px en teléfono; index.css).
  useEffect(() => {
    if (!enCarril || allianceOnlyMode) return undefined;
    // El alto de la pantalla, sin lo que cambia al hacer scroll (Carlos, 15
    // dic 2026, en el iPhone SE: al bajar, las tarjetas se reacomodaban de un
    // tamaño a otro). En Safari del teléfono la barra de direcciones se esconde
    // y reaparece con el dedo, y cada vez la ventana cambia de alto: la escala
    // de la llegada se volvía a medir (0.606 → 0.620 → 0.593 medido con la
    // barra simulada) y si bajaba del mínimo la llegada se perdía. Se mide con
    // el alto grande (100lvh, la barra escondida), que no cambia: con la barra
    // a la vista, ella tapa el pie de la tarjeta hasta el primer movimiento,
    // como en cualquier página. En la app instalada y en escritorio es el
    // mismo alto de siempre.
    let sonda = null;
    if (typeof CSS !== 'undefined' && CSS.supports?.('height', '100lvh')) {
      sonda = document.createElement('div');
      sonda.setAttribute('aria-hidden', 'true');
      sonda.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100lvh;visibility:hidden;pointer-events:none;';
      document.body.appendChild(sonda);
    }
    const medir = () => {
      const altoDePantalla = Math.max(window.innerHeight, sonda?.getBoundingClientRect().height || 0);
      const seccion = transmediaSectionRef.current;
      const linea = seccion?.querySelector(':scope > .section-divider');
      const bloque = seccion?.querySelector('[data-carril-cabecera]');
      const titulo = bloque?.querySelector('h2');
      const texto = bloque?.querySelector('[data-carril-texto]');
      if (!seccion || !linea || !titulo) return;
      const esEscritorio = window.matchMedia('(min-width: 1024px)').matches;
      const llegada = esEscritorio ? 79 : 16;
      // el bloque entra con un desplazamiento (Framer): se descuenta
      let corrimiento = 0;
      try { corrimiento = new DOMMatrixReadOnly(window.getComputedStyle(bloque).transform).m42 || 0; } catch { corrimiento = 0; }
      const base = linea.getBoundingClientRect().top;
      const piso = (el) => llegada + (el.getBoundingClientRect().bottom - corrimiento - base);
      const resto = 16 + 14 + 22 + (esEscritorio ? 64 : 0) + 16;
      const conTexto = texto && texto.getBoundingClientRect().height > 0 ? altoDePantalla - piso(texto) - resto : -1;
      // Con el botón pulsado, en escritorio las flechas van a los costados
      // (no ocupan alto); en teléfono la galería llena la pantalla bajo el [#].
      // Todos los teléfonos van una a la vez (Carlos, 24 nov 2026): el
      // formulario del dorso necesita el ancho completo.
      const deUna = !esEscritorio && window.matchMedia('(max-width: 767px)').matches;
      setCarrilDeUna(deUna);
      // Donde empieza la tarjeta en el SE: 4 px bajo el pie del [#]. Se mide
      // su lugar de siempre (offsetTop), no el del momento: en teléfono la
      // cabecera se esconde al bajar.
      const hashtag = document.getElementById('header-index-hashtag');
      let pieDelHashtag = 62;
      if (hashtag && hashtag.offsetHeight > 0) {
        let y = 0;
        for (let el = hashtag; el; el = el.offsetParent) y += el.offsetTop;
        pieDelHashtag = y + hashtag.offsetHeight;
      }
      const arribaDeUna = Math.round(pieDelHashtag + 4);
      const sinTexto = esEscritorio
        ? altoDePantalla - piso(titulo) - (resto - 64)
        : Math.min(728, altoDePantalla - 80 - 14 - 22 - 16);
      // En teléfonos, siempre el botón: la tarjeta llena la pantalla (al dorso
      // se contesta varios minutos). Texto y tarjetas juntos solo en tabletas y
      // escritorio, si caben (Carlos, 24 nov 2026).
      const esTelefono = window.matchMedia('(max-width: 767px)').matches;
      // El día del regreso ya no hay botón (Carlos, 10 dic 2026: «ya no
      // queremos que el segundo acto recurra al icono y al botón»): la galería
      // llega abierta, con el mazo en medio. Antes, desde el 27 nov 2026, el
      // botón «Termina la escena» abría directo la cabina.
      const diaDelRegreso = false;
      // Las tres esferas, también en escritorio (Carlos, 3 dic 2026: «en
      // escritorio no lo aplicaste»): la primera llegada con boleto entra en
      // modo botón, como el día del regreso, y «Forma parte del tuyo» abre las
      // nueve cuando la persona ya escogió.
      const conTresEsferas = tresEsferasEnJuegoRef.current;
      // El botón, solo donde hace algo: el teléfono (que ya llega con la
      // galería abierta), el día del regreso y la ruleta. En lo demás, texto y
      // tarjetas juntos; si la ventana es baja, la galería se encoge entera.
      // La pantalla pasó a medir como teléfono con la página ya abierta: entra
      // como habría entrado al llegar, sin botón, con la llegada completa.
      if (esTelefono && !carrilRevelado && !diaDelRegreso && !conTresEsferas && llegaSinBotonAlTelefonoRef.current()) {
        setLlegadaCompleta(true);
        setCarrilRevelado(true);
        return;
      }
      // Y al revés: la llegada completa del teléfono no vale en una pantalla
      // más ancha (el teléfono se acostó); ahí la galería vuelve a medirse
      // junto a la descripción.
      if (!deUna && llegadaCompletaRef.current) {
        setLlegadaCompleta(false);
        setCarrilRevelado(false);
        return;
      }
      const modo = carrilRevelado || esTelefono || diaDelRegreso || conTresEsferas || conTexto < 0 ? 'boton' : 'junto';
      let altoJunto = conTexto;
      let baja = false;
      let escalaBaja = 1;
      if (modo === 'junto' && conTexto < ALTO_MINIMO_DE_TARJETA) {
        baja = true;
        // Con las flechas a los costados, la galería gana su renglón.
        const cabe = conTexto + (esEscritorio ? 64 : 0);
        altoJunto = Math.max(ALTO_MINIMO_DE_TARJETA, cabe);
        escalaBaja = Math.min(1, Math.max(ESCALA_MINIMA_EN_VENTANA_BAJA, cabe / ALTO_MINIMO_DE_TARJETA));
      }
      if (!deUna) {
        creceAlGirarRef.current = baja && (escalaBaja < ESCALA_PARA_ESCRIBIR || altoJunto < ALTO_PARA_ESCRIBIR);
        escalaEnVentanaBajaRef.current = escalaBaja;
        setVentanaBaja(baja);
        setEscalaEnVentanaBaja(Number(escalaBaja.toFixed(4)));
        if (escalaBaja < 1) seccion.style.setProperty('--carril-escala', escalaBaja.toFixed(4));
        else seccion.style.removeProperty('--carril-escala');
      }
      // Mientras espera el botón: el adorno queda al centro de la pantalla
      // (como el de La Réplica), sin acercarse al texto a menos de 12 px.
      const entrada = bloque.querySelector('.carril-entrada');
      if (entrada && texto) {
        const margenActual = Number.parseFloat(entrada.style.marginTop) || 0;
        const arribaHoy = llegada + (entrada.getBoundingClientRect().top - margenActual - corrimiento - base);
        const pieDelTexto = piso(texto);
        const franja = entrada.querySelector('.miniverse-inline-threshold')?.getBoundingClientRect().height || 120;
        const deseado = Math.max(pieDelTexto + 12, altoDePantalla / 2 - franja / 2);
        entrada.style.marginTop = `${Math.max(0, Math.round(deseado - arribaHoy))}px`;
      }
      setModoCarril((antes) => (carrilRevelado && antes ? antes : modo));
      const alto = modo === 'junto' ? altoJunto : sinTexto;
      // En teléfono, con la galería abierta, llegar a la sección (Programa de
      // mano, enlaces) deja la tarjeta entera bajo el [#], no el título con la
      // tarjeta cortada.
      const pistaMovil = carrilMovilRef.current;
      if (!esEscritorio && modo === 'boton' && !carrilConTituloRef.current && pistaMovil && pistaMovil.getBoundingClientRect().height > 0) {
        const hastaLaPista = pistaMovil.getBoundingClientRect().top - seccion.getBoundingClientRect().top;
        // En el SE la tarjeta sube hasta rozar el [#] (Carlos, 24 nov 2026).
        const corrimiento = deUna ? arribaDeUna - 14 - 80 : -14;
        seccion.style.scrollMarginTop = `${Math.round(corrimiento - hastaLaPista)}px`;
        pistaMovil.style.scrollMarginTop = `${Math.round(corrimiento)}px`;
      } else {
        seccion.style.removeProperty('scroll-margin-top');
        pistaMovil?.style.removeProperty('scroll-margin-top');
      }
      // Una a la vez (SE, Carlos, 24 nov 2026): de orilla a orilla (16 px a
      // cada lado) y las nueve con el mismo contorno. Si cabe, la imagen va en
      // su proporción (428 × 478); en el SE no cabe por unos 40 px: la tarjeta
      // toma todo el alto bajo la cabecera y solo la del botón cede imagen
      // (crece su pie); las demás conservan su proporción.
      let conTitulo = false;
      if (deUna) {
        // Con la galería encogida se lee el alto sin escalar (offsetHeight).
        const pies = [...(carrilMovilRef.current?.querySelectorAll('.vitrina-pozo-glass__meta') ?? [])]
          .map((pie) => (llegadaCompletaRef.current ? pie.offsetHeight : pie.getBoundingClientRect().height));
        const pie = pies.length ? Math.max(...pies) : 230;
        const anchoPleno = window.innerWidth - 32;
        const ideal = Math.round(anchoPleno * 478 / 428 + pie);
        // Con título: la tarjeta empieza bajo el título (su margen de 16 px y
        // el aire de 14 px del carril) y termina a 16 px del pie.
        const disponible = altoDePantalla - (piso(titulo) + 16 + 14) - 16;
        let ancho = anchoPleno;
        let altoUna;
        conTitulo = window.innerWidth > 380 && disponible >= 560;
        if (conTitulo) {
          altoUna = Math.min(disponible, ideal);
          if (altoUna < ideal) {
            ancho = Math.floor((altoUna - pie) * 428 / 478);
            if (ancho < 300) conTitulo = false;
            else altoUna = Math.round(ancho * 478 / 428 + pie);
          }
        }
        if (!conTitulo) {
          ancho = anchoPleno;
          altoUna = Math.min(altoDePantalla - arribaDeUna - 16, ideal);
        }
        // La llegada completa: la tarjeta en su tamaño ideal (de orilla a
        // orilla, la imagen en su proporción) y una escala que la hace caber
        // entera bajo la descripción. No se recorta ni se aplasta.
        const bajoElTexto = texto && texto.getBoundingClientRect().height > 0
          ? altoDePantalla - (piso(texto) + 16 + 14) - 22
          : 0;
        let escalaDeLlegada = Math.min(1, bajoElTexto / ideal);
        const renglonDelTuyo = texto?.querySelector('[data-renglon-del-tuyo]');
        if (renglonDelTuyo && escalaDeLlegada < ESCALA_MINIMA_DE_LLEGADA) {
          const renglon = Number.parseFloat(window.getComputedStyle(texto).lineHeight) || 0;
          const sinElRenglon = Math.min(1, (bajoElTexto + renglon) / ideal);
          if (sinElRenglon >= ESCALA_MINIMA_DE_LLEGADA) {
            escalaDeLlegada = sinElRenglon;
            setRenglonDelTuyoSobra(true);
          }
        }
        // La primera medida puede salir corta (la letra del título aún no
        // carga): la decisión de dejar la llegada completa espera a que la
        // página se asiente.
        const asentada = performance.now() - montadaEnRef.current > 1500;
        if (llegadaCompletaRef.current && (escalaDeLlegada >= ESCALA_MINIMA_DE_LLEGADA || !asentada)) {
          ancho = anchoPleno;
          altoUna = ideal;
          conTitulo = true;
          escalaDeLlegadaRef.current = Math.max(ESCALA_MINIMA_DE_LLEGADA, escalaDeLlegada);
          seccion.style.setProperty('--carril-escala', escalaDeLlegadaRef.current.toFixed(4));
          setEscalaPuesta(Number(escalaDeLlegadaRef.current.toFixed(4)));
        } else {
          escalaDeLlegadaRef.current = 1;
          setEscalaPuesta(1);
          seccion.style.removeProperty('--carril-escala');
          // En pantallas muy chicas la tarjeta quedaría diminuta: ahí sigue la
          // galería de siempre, sin la descripción.
          if (llegadaCompletaRef.current && bajoElTexto > 0) setLlegadaCompleta(false);
        }
        seccion.style.setProperty('--carril-ancho-una', `${ancho}px`);
        seccion.style.setProperty('--carril-alto-una', `${altoUna}px`);
      }
      carrilConTituloRef.current = conTitulo;
      setCarrilConTitulo(conTitulo);
      seccion.style.setProperty('--carril-alto-medido', `${Math.round(Math.max(300, Math.min(720, alto)))}px`);
    };
    const cuadro = window.requestAnimationFrame(medir);
    const espera = window.setTimeout(medir, 900);
    // Una medida más, ya asentada la página, para decidir la llegada completa.
    const asentada = llegadaCompletaRef.current ? window.setTimeout(medir, 1700) : 0;
    window.addEventListener('resize', medir);
    // La sección cambia de alto después (la tarjeta se voltea, cargan las
    // imágenes): la llegada se vuelve a medir para no quedar corrida.
    let cuadroRo = 0;
    const vigia = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
        window.cancelAnimationFrame(cuadroRo);
        cuadroRo = window.requestAnimationFrame(medir);
      })
      : null;
    if (transmediaSectionRef.current) vigia?.observe(transmediaSectionRef.current);
    return () => {
      window.cancelAnimationFrame(cuadro);
      window.cancelAnimationFrame(cuadroRo);
      window.clearTimeout(espera);
      window.clearTimeout(asentada);
      window.removeEventListener('resize', medir);
      vigia?.disconnect();
      sonda?.remove();
    };
  }, [enCarril, carrilRevelado, allianceOnlyMode, llegaConBoleto, recommendedShowcaseId, llegadaCompleta]);
  const muestraElCarril = enCarril && (modoCarril === 'junto' || (modoCarril === 'boton' && carrilRevelado));
  // Con una escena por cerrar, el mazo va en medio en cuanto el carril aparece
  // (también en el teléfono angosto, donde va una tarjeta a la vez).
  useEffect(() => {
    if (!muestraElCarril || !mazoActivo) return undefined;
    const cuadro = window.requestAnimationFrame(() => {
      centrarEnElCarril(carrilRef.current, MAZO_DEL_CARRIL, 'nuevo');
      centrarEnElCarril(carrilMovilRef.current, MAZO_DEL_CARRIL, 'nuevo');
    });
    return () => window.cancelAnimationFrame(cuadro);
  }, [muestraElCarril, mazoActivo, carrilDeUna, juegoDelCarril.length]); // eslint-disable-line react-hooks/exhaustive-deps
  // La tarjeta que se vuelve cabina va al centro mientras cambia, para que se
  // vea el momento; después el mazo toma el centro.
  const seVuelvenCabinaFirma = seVuelvenCabina.join(',');
  useEffect(() => {
    const id = seVuelvenCabina[0];
    if (!id || !muestraElCarril) return undefined;
    const cuadro = window.requestAnimationFrame(() => {
      centrarEnElCarril(carrilRef.current, id, 'escritorio');
      centrarEnElCarril(carrilMovilRef.current, id, 'movil');
    });
    return () => window.cancelAnimationFrame(cuadro);
  }, [seVuelvenCabinaFirma, muestraElCarril]); // eslint-disable-line react-hooks/exhaustive-deps
  // Con una o dos tarjetas (las nueve formas en el mazo), el juego va al centro.
  const juegoCorto = juegoDelCarril.length <= 2;
  // La rueda del mouse (que solo sube y baja) también mueve el carril, una
  // tarjeta por muesca. El trackpad, que ya desliza hacia los lados, no se toca;
  // y en las orillas del carril la rueda vuelve a mover la página.
  useEffect(() => {
    if (!enCarril) return undefined;
    const pista = carrilRef.current;
    if (!pista) return undefined;
    let espera = 0;
    const alGirar = (evento) => {
      if (evento.ctrlKey || Math.abs(evento.deltaX) >= Math.abs(evento.deltaY)) return;
      const esRueda = evento.deltaMode === 1 || (Math.abs(evento.deltaY) >= 50 && Number.isInteger(evento.deltaY) && evento.deltaX === 0);
      if (!esRueda) return;
      const tope = pista.scrollWidth - pista.clientWidth;
      if ((evento.deltaY < 0 && pista.scrollLeft <= 1) || (evento.deltaY > 0 && pista.scrollLeft >= tope - 1)) return;
      evento.preventDefault();
      if (espera) return;
      const paso = (pista.firstElementChild?.getBoundingClientRect().width ?? 300) + 32;
      pista.scrollBy({ left: evento.deltaY > 0 ? paso : -paso, behavior: 'smooth' });
      espera = window.setTimeout(() => { espera = 0; }, 320);
    };
    pista.addEventListener('wheel', alGirar, { passive: false });
    return () => {
      pista.removeEventListener('wheel', alGirar);
      window.clearTimeout(espera);
    };
  }, [enCarril, carrilRevelado, allianceOnlyMode]);
  useEffect(() => {
    if (!enCarril || copiasDelCarril !== 3) return undefined;
    const pistas = [carrilRef.current, carrilMovilRef.current].filter(Boolean);
    // La forma que va al centro: la recomendada o, sin ella, la que marca el
    // carrusel de siempre.
    // Las vueltas miden lo que tiene el juego: con el mazo son menos de nueve.
    const tamanoDelJuego = juegoDelCarril.length;
    const formaDelCentro = (pista) => (
      (mazoActivo ? MAZO_DEL_CARRIL : null)
      ?? formaPropiaDelCarril()
      ?? recommendedShowcaseId
      ?? (pista === carrilMovilRef.current
        ? formats[mobileShowcaseIndex % formats.length]?.id
        : formats[(showcaseCarouselIndex + 1) % formats.length]?.id)
    );
    const limpiezas = pistas.map((pista) => {
      // Si el carril se volvió a armar (vuelve al principio, con el hueco de
      // su orilla), regresa a la forma del centro. Y cada vez que se llega a
      // él (entra a la vista después de no estarlo), la recomendada vuelve al
      // centro (Carlos, 24 nov 2026: «que siempre esté en medio»).
      const primera0 = pista.children[0];
      const otra0 = pista.children[tamanoDelJuego];
      if (primera0 && otra0 && pista.scrollLeft < (otra0.offsetLeft - primera0.offsetLeft) / 2) {
        centrarEnElCarril(pista, formaDelCentro(pista), 'nuevo');
      }
      let estabaFuera = false;
      const vigia = typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(([entrada]) => {
          if (!entrada) return;
          if (!entrada.isIntersecting) { estabaFuera = true; return; }
          if (estabaFuera && recommendedShowcaseId) {
            estabaFuera = false;
            const anterior = pista.style.scrollBehavior;
            pista.style.scrollBehavior = 'auto';
            centrarEnElCarril(pista, formaPropiaDelCarril() ?? recommendedShowcaseId, 'nuevo');
            pista.style.scrollBehavior = anterior;
          }
        }, { threshold: 0 })
        : null;
      vigia?.observe(pista);
      let espera = 0;
      const alMover = () => {
        window.clearTimeout(espera);
        espera = window.setTimeout(() => {
          const primera = pista.children[0];
          const otraVuelta = pista.children[tamanoDelJuego];
          if (!primera || !otraVuelta) return;
          const vuelta = otraVuelta.offsetLeft - primera.offsetLeft;
          const centro = pista.scrollLeft + pista.clientWidth / 2 - primera.offsetLeft;
          if (centro < vuelta) pista.scrollLeft += vuelta;
          else if (centro >= 2 * vuelta) pista.scrollLeft -= vuelta;
        }, 160);
      };
      pista.addEventListener('scroll', alMover, { passive: true });
      return () => {
        pista.removeEventListener('scroll', alMover);
        window.clearTimeout(espera);
        vigia?.disconnect();
      };
    });
    return () => limpiezas.forEach((limpiar) => limpiar());
  }, [enCarril, copiasDelCarril, muestraElCarril, modoCarril, recommendedShowcaseId, juegoDelCarril.length, mazoActivo]); // eslint-disable-line react-hooks/exhaustive-deps
  const moverElCarril = useCallback((sentido) => {
    if (focusLockShowcaseId) releaseDesktopFocusLock();
    const pista = carrilRef.current;
    if (!pista) return;
    const paso = (pista.firstElementChild?.getBoundingClientRect().width ?? 300) + 32;
    pista.scrollBy({ left: sentido * paso, behavior: 'smooth' });
  }, [focusLockShowcaseId, releaseDesktopFocusLock]);

  useEffect(() => {
    if (isMiniverseOpen) setHasLoadedMiniverseModal(true);
  }, [isMiniverseOpen]);

  useEffect(() => {
    if (showAutoficcionPreview) setHasLoadedAutoficcionPreview(true);
  }, [showAutoficcionPreview]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (isSafari) {
      document.documentElement.classList.add('is-safari');
    }
  }, [isSafari]);
  const allShowcasesUnlocked = useMemo(
    () => SHOWCASE_BADGE_IDS.every((id) => showcaseBoosts?.[id]),
    [showcaseBoosts]
  );

  const {
    showGuardrailPrecareOnce,
    requireShowcaseAuth,
    consumeObraVoiceGAT,
    handleCloseTokenPrecare,
    handleTokenPrecareActivateHuella,
    resetGuardrailNotice,
  } = useShowcaseGuard({
    isAuthenticated,
    availableGATokens,
    setTokenPrecareContext,
    trackTransmediaCreditEvent,
    toast,
    supportSectionRef,
  });

  const {
    isQuironFullVisible,
    quironSignedUrl,
    isQuironPlaybackUnlocked,
    shouldResumeQuironPlay,
    isQuironPrecareVisible,
    hasQuironPlaybackStarted,
    setHasQuironPlaybackStarted,
    isQuironAftercareVisible,
    isQuironUnlocking,
    showQuironCoins,
    showQuironCommunityPrompt,
    quironVideoRef,
    handleToggleQuironPrompt,
    handleCloseQuironPrecare,
    handleConfirmQuironPrecare,
    handleQuironPlayRequest,
    handleCloseQuironFull,
    handleQuironPlaybackEnded,
    handleCloseQuironAftercare,
    setIsQuironFullVisible,
    setShouldResumeQuironPlay,
    resetOnLogout: resetQuironOnLogout,
  } = useQuironCinemaFlow({
    activeShowcase,
    isAuthenticated,
    toast,
  });

  const {
    explorerBadge,
    setExplorerBadge,
    showBadgeCoins,
    setShowBadgeCoins,
    showBadgeLoginOverlay,
    hasLoadedBadgeLoginOverlay,
    setCelebratedShowcaseId,
    handleBadgeLogin,
    handleCloseBadgeLogin,
    handleBadgeSubscribe,
    handleExplorerReward,
  } = useExplorerBadge({
    allShowcasesUnlocked,
    isSubscriber,
    showcaseBoosts,
    baseEnergyByShowcase,
    trackTransmediaCreditEvent,
  });

  useEffect(() => {
    if (showBadgeLoginOverlay) setHasLoadedBadgeLoginOverlay(true);
  }, [showBadgeLoginOverlay]);

  useEffect(() => {
    if (showMobilePortalLogin) setHasLoadedMobilePortalLogin(true);
  }, [showMobilePortalLogin]);

  // Salvaguarda de las vitrinas (desktop): leer/explorar no requiere sesión,
  // responder a la e gustaría iniciar
  // sesión?" que ya se usa en los portales móviles — al confirmar, reutiliza
  // el LoginOverlay genérico que ya carga este archivo (showMobilePortalLogin)
  // en vez de montar otro más.



  // En la espera, el botón del recuadro «Lo que deja la duda» (con la palabra
  // del momento, «Entre bambalinas») vuelve a abrir el cuaderno en el
  // vestíbulo sideral (Carlos, 26 nov 2026). Se llena más abajo, cuando ya
  // existen la ficha y la Memoria.
  const abrirElCuadernoDesdeLaFichaRef = useRef(null);
  // La ficha como tablero (30 nov 2026): en escritorio, «Improvisa una
  // respuesta» ya no abre la pantalla vieja del método; la ficha se
  // transforma cuadrante a cuadrante (MetodoEnLaFicha.jsx).
  const empezarElMetodoEnLaFichaRef = useRef(null);
  const handleAnswerResonance = useCallback((openResonance) => {
    if (abrirElCuadernoDesdeLaFichaRef.current?.()) return;
    if (empezarElMetodoEnLaFichaRef.current?.()) return;
    // La resonancia colectiva es del invitado también: dentro de su vitrina
    // recomendada responde sin cuenta, y el regreso a los tres días igual. La
    // sesión no es la puerta de la obra; es la puerta para cruzar a las otras
    // formas (Carlos, 18 sep 2026). Antes aquí aparecía el aviso de login y el
    // recorrido se cortaba justo donde el instrumento recoge su dato.
    openResonance(true);
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) return;
    setQuironSpent(false);
    resetQuironOnLogout();
  }, [isAuthenticated, resetQuironOnLogout]);

  // silvestre storage handled in useSilvestreVoice





  useEffect(() => {
    if (!isAuthenticated || typeof window === 'undefined') return;
    const pending = safeGetItem(LOGIN_RETURN_KEY);
    if (!pending) return;
    try {
      const parsed = JSON.parse(pending);
      if (parsed?.anchor !== '#transmedia') return;
      safeRemoveItem(LOGIN_RETURN_KEY);
      if (parsed?.action !== 'quiron-play') {
        window.setTimeout(() => {
          document.getElementById('transmedia')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
        return;
      }
      const targetShowcase = parsed?.showcaseId || 'copycats';
      setActiveShowcase(targetShowcase);
      setIsQuironFullVisible(true);
      setShouldResumeQuironPlay(true);
      window.setTimeout(() => {
        document.getElementById('transmedia')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    } catch {
      safeRemoveItem(LOGIN_RETURN_KEY);
    }
  }, [isAuthenticated, setIsQuironFullVisible, setShouldResumeQuironPlay]);

  const renderMobileVideoBadge = () =>
    isMobileViewport ? (
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="flex items-center gap-2 rounded-full bg-black/70 px-3 py-1 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-white/80">
          <Video size={14} />
          Ver video
        </div>
      </div>
    ) : null;

  const handleOpenMiniverses = useCallback((contextLabel = null, initialTabId = null) => {
    if (!user) {
      if (typeof document !== 'undefined') {
        document.documentElement.dataset.bienvenidaFade = 'true';
      }
      setBienvenidaReturnPath(`${location.pathname}${location.search}${location.hash}`);
      if (typeof window !== 'undefined') {
        window.setTimeout(() => {
          navigate('/primeracto', { replace: true });
        }, 450);
      }
      return;
    }
    const normalizedLabel = typeof contextLabel === 'string' ? contextLabel : null;
    const normalizedTabId =
      initialTabId === 'escaparate' || initialTabId === 'experiences' || initialTabId === 'waitlist'
        ? initialTabId
        : null;
    setMiniverseContext(normalizedLabel);
    setMiniverseInitialTabId(normalizedTabId);
    setIsMiniverseShelved(false);
    setIsMiniverseOpen(true);
  }, [location.hash, location.pathname, location.search, navigate, user]);

  const handleCloseMiniverses = useCallback(() => {
    setIsMiniverseShelved(false);
    setIsMiniverseOpen(false);
    setMiniverseContext(null);
    setMiniverseInitialTabId(null);
  }, []);

  const loadShowcaseContent = useCallback(async (showcaseId) => {
    const definition = showcaseDefinitions[showcaseId];
    if (!definition || definition.type === 'blog-series' || !definition.slug) {
      return;
    }

    setShowcaseContent((prev) => ({
      ...prev,
      [showcaseId]: { ...(prev[showcaseId] ?? {}), status: 'loading', error: null },
    }));

    try {
      const post = await fetchBlogPostBySlug(definition.slug);
      if (!post) {
        throw new Error('No encontramos el texto asociado a este miniverso.');
      }

      setShowcaseContent((prev) => ({
        ...prev,
        [showcaseId]: { status: 'success', post, error: null },
      }));
    } catch (error) {
      setShowcaseContent((prev) => ({
        ...prev,
        [showcaseId]: {
          status: 'error',
          post: null,
          error: error?.message ?? 'Ocurrió un error al cargar este escaparate.',
        },
      }));
    }
  }, []);

  const openMiniverseById = useCallback(
    (formatId) => {
      if (!formatId || !showcaseDefinitions[formatId]) return;
      setActiveShowcase(formatId);
      trackVitranaOpen(formatId, user);
      const definition = showcaseDefinitions[formatId];
      if (definition.slug && definition.type !== 'blog-series') {
        const entry = showcaseContent[formatId];
        if (!entry || entry.status === 'error') {
          loadShowcaseContent(formatId);
        }
      }
    },
    [loadShowcaseContent, showcaseContent]
  );

  const navigateToMobilePortalIfReady = useCallback(
    (formatId) => {
      if (!formatId) return false;
      const portalRoute = resolvePortalRoute({
        formatId,
        mobileOnly: true,
        isMobileViewport: isVitrinaCarouselViewport,
      });
      if (!portalRoute) {
        return false;
      }
      // Si la pregunta ya volvió, el portal abre el regreso al llegar, sin
      // pasar por «Sigue donde quedaste» (Carlos, 15 nov 2026: «ahorrarnos el
      // paso»). Es la misma seña con la que el portal abre el método a quien
      // viene de contestar en la tarjeta.
      // Quien viene de la Memoria («Explorar miniverso») ya vio el método: el
      // portal abre en la ficha, no otra vez en la Memoria.
      const vieneDeLaMemoria = vieneDeLaMemoriaRef.current === formatId;
      vieneDeLaMemoriaRef.current = null;
      const alMetodo = !vieneDeLaMemoria
        && (abrirMetodoAlLlegarRef.current === formatId || elRegresoYaVolvio(formatId));
      const aLaObra = irALaObraDestacadaRef.current === formatId;
      abrirMetodoAlLlegarRef.current = null;
      irALaObraDestacadaRef.current = null;
      const fuente = alMetodo ? 'primera-intuicion' : aLaObra ? 'obra-destacada' : 'transmedia-mobile-portal';
      navigate(portalRoute, {
        state: createPortalLaunchState(location, fuente, {
          showcaseId: formatId,
        }),
      });
      return true;
    },
    [isVitrinaCarouselViewport, location, navigate]
  );

  const {
    showcaseOpenTransition,
    clearShowcaseOpenTransitionTimers,
    resetShowcaseOpenTransition,
    runShowcaseOpenTransition,
  } = useShowcaseTransition({ openMiniverseById });

  const resolveShowcaseFromBienvenida = useCallback((payload) => {
    const rawAppId = extractRecommendedAppId(payload);
    return resolveShowcaseFromAppId(rawAppId, showcaseDefinitions);
  }, []);

  // En el carril parejo, quien vuelve del Primer acto con una forma en curso
  // la encuentra a ella al centro, no a la del gato (plan del 14 dic 2026: «en
  // el carrusel su forma se queda al centro»). Sin forma en curso, la del gato.
  const formaPropiaDelCarril = () => (CARRIL_PAREJO
    ? formats.find((f) => {
      const portal = SHOWCASE_TO_PORTAL[f.id];
      if (!portal) return false;
      const { l1Done, bitacoraDone } = readResonanceProgress(portal);
      return l1Done && !bitacoraDone;
    })?.id ?? null
    : null);
  const focusShowcaseCard = useCallback((showcaseId, isRecommended = false) => {
    if (!showcaseId) return;
    const propia = isRecommended ? formaPropiaDelCarril() : null;
    const targetIndex = formats.findIndex((item) => item.id === (propia ?? showcaseId));
    if (targetIndex < 0) return;

    let nextRecommendedId = null;
    if (isRecommended) {
      if (isAuthenticated) {
        nextRecommendedId = showcaseId;
      } else {
        // Un invitado tiene UNA sola vitrina abierta: la recomendada. Hasta el
        // 9 sep 2026 la regla era "la recomendada O una desbloqueada con GAT"
        // (showcaseBoosts) — residuo, según Carlos: el GAT no abre puertas de
        // acceso (D-15, el GAT no es parte del instrumento). Los boosts siguen
        // vivos para lo suyo, que es la energía por vitrina. Eran cinco puntos
        // de decisión: los dos de handleFormatClick y los dos botones de la
        // vitrina revelada (móvil y escritorio), más BitacoraLanding.jsx.
        //
        // La vitrina gratis de un invitado se fija en la PRIMERA recomendación
        // de la sesión y ya no se reemplaza después (chip de GAT del Header,
        // recomendación L3, etc.) — evita que un invitado termine con acceso a
        // una vitrina distinta a la prometida, y que la original quede
        // inaccesible sin aviso (ver handleFormatClick / hasUnlockedAccess).
        const locked = safeGetItem(ORACULO_RECOMMENDED_SHOWCASE_KEY);
        if (locked && showcaseDefinitions[locked]) {
          nextRecommendedId = locked;
        } else {
          safeSetItem(ORACULO_RECOMMENDED_SHOWCASE_KEY, showcaseId);
          nextRecommendedId = showcaseId;
        }
      }
    }
    setRecommendedShowcaseId(nextRecommendedId);
    setActiveShowcase(null);
    setIsMiniverseShelved(false);
    setMobileShowcaseIndex(targetIndex);

    if (formats.length > 3) {
      const desktopStart = (targetIndex - 1 + formats.length) % formats.length;
      setShowcaseCarouselIndex(desktopStart);
    }
  }, [isAuthenticated]);

  const stopScopedMediaPlayback = useCallback((preserveHeroAmbient = true) => {
    if (typeof document === 'undefined') {
      return;
    }

    const mediaNodes = Array.from(document.querySelectorAll('video, audio'));
    mediaNodes.forEach((mediaNode) => {
      if (!(mediaNode instanceof HTMLMediaElement)) {
        return;
      }
      if (preserveHeroAmbient && mediaNode.dataset?.ambientRole === 'hero') {
        return;
      }
      try {
        mediaNode.pause?.();
      } catch (error) {
        // noop
      }
    });

    const pipNode = document.pictureInPictureElement;
    if (pipNode instanceof HTMLVideoElement) {
      try {
        pipNode.pause?.();
      } catch (error) {
        // noop
      }
      if (typeof document.exitPictureInPicture === 'function') {
        document.exitPictureInPicture().catch(() => {});
      }
    }

    if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  const handleCloseShowcase = useCallback(() => {
    setFichaDesdeElVestibulo(false);
    stopScopedMediaPlayback(true);
    document.body.classList.remove('overflow-hidden');
    resetShowcaseOpenTransition();
    setActiveShowcase(null);
    setIsMiniverseShelved(false);
  }, [resetShowcaseOpenTransition, stopScopedMediaPlayback]);

  const handleSelectMiniverse = useCallback(
    (formatId) => {
      if (!formatId) return;
      // Corre para cualquier usuario, no solo el carrusel de invitados. Desde
      // el 9 dic 2026 la tableta vertical (768-1023 px) también va a la página
      // de la forma, como el teléfono (fichaEnSuPagina).
      if (fichaEnSuPagina && navigateToMobilePortalIfReady(formatId)) {
        setIsMiniverseShelved(false);
        return;
      }
      if (MINIVERSO_EDITORIAL_INTERCEPTION_ENABLED) {
        setIsMiniversoEditorialModalOpen(true);
        return;
      }
      if (showcaseDefinitions[formatId]) {
        openMiniverseById(formatId);
      }
      setIsMiniverseShelved(true);
    },
    [fichaEnSuPagina, navigateToMobilePortalIfReady, openMiniverseById, setIsMiniversoEditorialModalOpen]
  );

  useEffect(() => {
    if (!activeShowcase && isMiniverseShelved) {
      setIsMiniverseShelved(false);
    }
  }, [activeShowcase, isMiniverseShelved]);

  const handleFormatClick = useCallback(
    (formatId) => {
      if (showcaseOpenTransition.phase !== 'idle') {
        return;
      }
      // Mobile anonymous: bienvenida-completed users open portal directly if it's
      // the recommended vitrana OR one they already unlocked spending GAT — un
      // desbloqueo pagado no debe quedar huérfano detrás del login.
      // Everyone else sees the question overlay → login flow.
      // isVitrinaCarouselViewport (no isMobileViewport): tiene que coincidir con
      // el breakpoint del CSS que decide qué tarjeta está en pantalla (lg:hidden,
      // 1024px), o el toque actualiza un estado que la tarjeta visible no escucha.
      // Con pase, una forma ya contestada es suya aunque no sea la recomendada
      // (30 nov 2026, noche: El drama empezado desde el cuaderno decía «Entra
      // en escena» y mandaba al aviso de login en vez de abrir su ficha).
      const yaContestada = Boolean(SHOWCASE_TO_PORTAL[formatId]) && readResonanceProgress(SHOWCASE_TO_PORTAL[formatId]).l1Done;
      if (isVitrinaCarouselViewport && !isAuthenticated) {
        const hasBienvenida = safeGetItem('gatoencerrado:bienvenida-completed') === '1';
        // Sin Primer acto, la forma que la persona eligió y ya contestó (D-81).
        const hasUnlockedAccess = (hasBienvenida || SEGUNDO_ACTO_SIN_PRIMER_ACTO) && (formatId === recommendedShowcaseId || yaContestada);
        // Con acceso y una sola ficha para todos, sigue abajo: la ficha.
        if (!(hasUnlockedAccess && !fichaEnSuPagina)) {
          if (hasUnlockedAccess && navigateToMobilePortalIfReady(formatId)) return;
          registrarVitrinaBloqueada(formatId, { recomendada: recommendedShowcaseId, pantalla: 'movil' });
          setMobileVitranaRevealId((prev) => (prev === formatId ? null : formatId));
          return;
        }
      }
      // Desktop anonymous: same rule — recommended vitrana OR one already unlocked
      // with GAT. Everyone else sees the login CTA.
      if (!isVitrinaCarouselViewport && !isAuthenticated) {
        const hasBienvenida = safeGetItem('gatoencerrado:bienvenida-completed') === '1';
        const hasUnlockedAccess = (hasBienvenida || SEGUNDO_ACTO_SIN_PRIMER_ACTO) && (formatId === recommendedShowcaseId || yaContestada);
        if (!hasUnlockedAccess) {
          registrarVitrinaBloqueada(formatId, { recomendada: recommendedShowcaseId, pantalla: 'escritorio' });
          setDesktopVitranaRevealId((prev) => (prev === formatId ? null : formatId));
          return;
        }
      }
      // Esta rama corre para cualquier usuario (autenticado incluido). Hasta
      // el 9 dic 2026 un iPad en el rango 768-1023 px abría aquí la vitrina de
      // escritorio; desde entonces va a la página de la forma, como el
      // teléfono (fichaEnSuPagina).
      if (fichaEnSuPagina && navigateToMobilePortalIfReady(formatId)) {
        return;
      }
      if (focusLockShowcaseId) {
        releaseDesktopFocusLock();
      }
      if (MINIVERSO_EDITORIAL_INTERCEPTION_ENABLED) {
        setIsMiniversoEditorialModalOpen(true);
        return;
      }
      if (showcaseDefinitions[formatId]) {
        const definition = showcaseDefinitions[formatId];
        if (definition.slug && definition.type !== 'blog-series') {
          const entry = showcaseContent[formatId];
          if (!entry || entry.status === 'error') {
            loadShowcaseContent(formatId);
          }
        }
        runShowcaseOpenTransition(formatId);
        return;
      }
      handleOpenMiniverses();
    },
    [
      focusLockShowcaseId,
      handleOpenMiniverses,
      isAuthenticated,
      isVitrinaCarouselViewport,
      loadShowcaseContent,
      navigateToMobilePortalIfReady,
      recommendedShowcaseId,
      releaseDesktopFocusLock,
      runShowcaseOpenTransition,
      showcaseBoosts,
      showcaseContent,
      showcaseOpenTransition.phase,
    ]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleOpenMiniverseList = (event) => {
      const tabId = event?.detail?.tabId ?? null;
      const contextLabel = event?.detail?.contextLabel ?? 'Explora los miniversos';
      handleOpenMiniverses(contextLabel, tabId);
    };
    window.addEventListener('gatoencerrado:open-miniverse-list', handleOpenMiniverseList);
    return () =>
      window.removeEventListener('gatoencerrado:open-miniverse-list', handleOpenMiniverseList);
  }, [handleOpenMiniverses]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleSelectMiniverseFromHeroInline = (event) => {
      const formatId = event?.detail?.formatId ?? null;
      if (!formatId) return;
      safeRemoveItem(HERO_PENDING_MINIVERSE_SELECTION_KEY);
      handleSelectMiniverse(formatId);
    };
    window.addEventListener(
      'gatoencerrado:select-miniverse-format',
      handleSelectMiniverseFromHeroInline,
    );
    return () =>
      window.removeEventListener(
        'gatoencerrado:select-miniverse-format',
        handleSelectMiniverseFromHeroInline,
      );
  }, [handleSelectMiniverse]);

  // Listen for auto-open-resonance event (triggered from MiniverseModal video overlay CTA)
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handler = (e) => {
      pendingAutoResonanceRef.current = e.detail?.formatId ?? null;
    };
    window.addEventListener('gatoencerrado:auto-open-resonance', handler);
    return () => window.removeEventListener('gatoencerrado:auto-open-resonance', handler);
  }, []);

  // Resonancia Colectiva ya no se auto-abre al terminar el video narrativo en
  // desktop (equivalente de escritorio del fix de los 9 portales — decisión
  // 2026-08-07). Solo se marca "video visto" por miniverso; "Intuye tu
  // respuesta" decide con esa señal si ofrece el video como puente primero.
  useEffect(() => {
    if (!activeShowcase || !pendingAutoResonanceRef.current) return;
    if (activeShowcase !== pendingAutoResonanceRef.current) return;
    const formatId = pendingAutoResonanceRef.current;
    pendingAutoResonanceRef.current = null;
    const portal = SHOWCASE_TO_PORTAL[formatId];
    if (!portal) return;
    try {
      const key = `gatoencerrado:resonance:${portal}`;
      const existing = JSON.parse(localStorage.getItem(key) || '{}');
      localStorage.setItem(key, JSON.stringify({ ...existing, video_seen: true }));
    } catch {}
  }, [activeShowcase]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const pendingFormatId = String(
      safeGetItem(HERO_PENDING_MINIVERSE_SELECTION_KEY) ?? '',
    ).trim();
    if (!pendingFormatId) return undefined;
    safeRemoveItem(HERO_PENDING_MINIVERSE_SELECTION_KEY);
    const timeoutId = window.setTimeout(() => {
      handleSelectMiniverse(pendingFormatId);
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [handleSelectMiniverse]);

  // Al volver del Primer acto, lo de arriba todavía se está armando: la Tercera
  // llamada entra cuando el deslizamiento ya va en camino, y con la tarjeta del
  // recuerdo es unos 650 px más alta, en el teléfono, que el hueco que la
  // esperaba. Safari en el iPhone no corrige el destino y la persona quedaba
  // entre la tarjeta y el Segundo acto, sin ver la ruleta (Carlos, 8 dic 2026).
  // Durante cinco segundos, si la sección se corrió, se la vuelve a traer; en
  // cuanto la persona toca o desliza, se le deja.
  // `destino` (opcional) da el lugar al que se sostiene, buscado en cada vuelta
  // porque puede entrar tarde (la tarjeta del recuerdo, en la Tercera llamada).
  const sostenerLaLlegada = (section, destino = null) => {
    let soltada = false;
    const soltar = () => { soltada = true; };
    const gestos = ['touchstart', 'wheel', 'keydown'];
    gestos.forEach((g) => window.addEventListener(g, soltar, { passive: true }));
    let vueltas = 0;
    const reloj = window.setInterval(() => {
      vueltas += 1;
      if (soltada || vueltas > 25 || !section.isConnected) {
        window.clearInterval(reloj);
        gestos.forEach((g) => window.removeEventListener(g, soltar));
        return;
      }
      const lugar = destino?.() ?? null;
      if (lugar) {
        const r = lugar.getBoundingClientRect();
        const cabe = r.height <= window.innerHeight - 32;
        const desfase = cabe ? (r.top + r.height / 2) - window.innerHeight / 2 : r.top - 16;
        if (Math.abs(desfase) > 80) lugar.scrollIntoView({ behavior: 'smooth', block: cabe ? 'center' : 'start' });
        return;
      }
      if (Math.abs(section.getBoundingClientRect().top) > 80) {
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 200);
  };
  // Al volver del Primer acto, primero la tarjeta del recuerdo: lo que el Gato
  // le contó a Carlos y su agradecimiento; de ahí la persona baja sola al
  // Segundo acto, y la ruleta gira cuando llega a la vista (Carlos, 8 dic
  // 2026: «lo cordial es que el usuario vea lo que se produjo en esa sección…
  // primero se vea la ficha del agradecimiento y después, orgánicamente, el
  // segundo acto»). Sin recuerdo, como antes: a «Las nueve formas».
  const tarjetaDelRecuerdo = () => (leerRecuerdoDelPrimerActo()
    ? document.querySelector('#bienvenida-creador .tarjeta-recuerdo')
    : null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const pendingIntent = consumeBienvenidaTransmediaIntent();
    if (!pendingIntent) return;
    const rawAppId = extractRecommendedAppId(pendingIntent);
    const showcaseId = resolveShowcaseFromBienvenida(pendingIntent);
    console.info('[sitioobra-bridge] resolved appId -> showcaseId', {
      appId: rawAppId ?? null,
      showcaseId: showcaseId ?? null,
    });
    const section = document.getElementById('transmedia');
    if (section) {
      if (!section.hasAttribute('tabindex')) {
        section.setAttribute('tabindex', '-1');
      }
      section.focus({ preventScroll: true });
      const recuerdo = tarjetaDelRecuerdo();
      if (recuerdo) recuerdo.scrollIntoView({ behavior: 'smooth', block: 'center' });
      else section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      sostenerLaLlegada(section, leerRecuerdoDelPrimerActo() ? tarjetaDelRecuerdo : null);
    }
    if (!showcaseId) {
      console.info('[sitioobra-bridge] fallback generic', {
        appId: rawAppId ?? null,
      });
      setActiveShowcase(null);
      setIsMiniverseShelved(false);
      return;
    }
    setFocusLockShowcaseId(showcaseId);
    setFocusIncomingGAT(extractFocusIncomingGAT(pendingIntent));
    setFocusAppMetadata(null);
    focusShowcaseCard(showcaseId, true);
    // Viene de Exploración con su boleto: las tres esferas (ver arriba). Desde
    // que viven en el pozo del Primer acto, ya las jugó allá.
    if (!ESFERAS_EN_EL_POZO && pendingIntent.conBoleto === true && safeGetItem(TRES_ESFERAS_HECHAS_KEY) !== '1') {
      try { window.sessionStorage.setItem(LLEGA_CON_BOLETO_KEY, showcaseId); } catch { /* sin almacenamiento */ }
      // La música del Segundo acto espera desde ya, antes de que la sección la arranque.
      esperarLasTresEsferas();
      setLlegaConBoleto(showcaseId);
    }
  }, [focusShowcaseCard, resolveShowcaseFromBienvenida]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const focusRaw = getFocusParamFromLocation(location);
    if (!focusRaw) return undefined;
    // 'bienvenida': recomendación tras completar la bienvenida. 'gat-recommendation':
    // el atajo del tooltip de GATokens en el Header — ambas son recomendaciones
    // legítimas de a dónde regresar a gastar el saldo, así que otorgan el mismo
    // acceso de invitado que un showcase_boost real (ver handleFormatClick).
    const focusSource = getFocusSourceParamFromLocation(location);
    const isRecommendationFocus =
      (focusSource === 'bienvenida' || focusSource === 'gat-recommendation') &&
      safeGetItem('gatoencerrado:bienvenida-completed') === '1';

    let isCancelled = false;

    const fallbackFocusId =
      resolveShowcaseFromAppId(focusRaw, showcaseDefinitions) ||
      resolveShowcaseFromHash(focusRaw, showcaseDefinitions);

    const clearFocus = () => {
      setFocusLockShowcaseId(null);
      setFocusIncomingGAT(null);
      setFocusAppMetadata(null);
      setRecommendedShowcaseId(null);
    };

    const applyFocus = (showcaseId, metadata = null, options = {}) => {
      const { shouldScroll = true } = options;
      if (!showcaseId) return;
      const section = document.getElementById('transmedia');
      if (shouldScroll && section) {
        if (!section.hasAttribute('tabindex')) {
          section.setAttribute('tabindex', '-1');
        }
        section.focus({ preventScroll: true });
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      setFocusLockShowcaseId(showcaseId);
      setFocusIncomingGAT(null);
      setFocusAppMetadata(metadata);
      focusShowcaseCard(showcaseId, isRecommendationFocus);
      // En el carril: quien llega a una forma concreta no pasa por el botón.
      // En teléfono cae en la tarjeta completa, no en el título.
      setCarrilRevelado(true);
      window.setTimeout(() => {
        if (!window.matchMedia('(min-width: 1024px)').matches) {
          (carrilConTituloRef.current ? transmediaSectionRef.current : carrilMovilRef.current)
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 450);
    };

    // Fallback inmediato para evitar latencia perceptible en deep-link.
    if (fallbackFocusId) {
      applyFocus(fallbackFocusId, null);
    } else {
      clearFocus();
    }

    const resolveFocusFromRpc = async () => {
      const { metadata, error } = await fetchFocusAppMetadata(focusRaw);
      if (isCancelled) return;

      if (error) {
        console.warn('[Transmedia] No se pudo resolver metadata de focus:', error);
      }

      const rpcShowcaseId = metadata
        ? (showcaseDefinitions[metadata.showcaseId] ? metadata.showcaseId : null) ||
          resolveShowcaseFromAppId(metadata.appId, showcaseDefinitions) ||
          resolveShowcaseFromHash(metadata.appSlug, showcaseDefinitions)
        : null;

      if (rpcShowcaseId) {
        const shouldScroll = rpcShowcaseId !== fallbackFocusId;
        applyFocus(rpcShowcaseId, metadata, { shouldScroll });
        return;
      }

      if (!fallbackFocusId) {
        clearFocus();
      }
    };

    resolveFocusFromRpc();

    return () => {
      isCancelled = true;
    };
  }, [focusShowcaseCard, location, showcaseDefinitions]);

  // Un invitado que regresa sin `?focus=` en la URL (cerró la pestaña, volvió
  // después) no dispara ninguno de los dos efectos de arriba, así que
  // recommendedShowcaseId se queda en null y la vitrina que sí tiene
  // desbloqueada pierde la etiqueta "Te recomiendo este" — se pierde entre
  // las demás aunque el candado siga vivo en ORACULO_RECOMMENDED_SHOWCASE_KEY.
  // Rehidrata desde ahí. Solo aplica a invitados: para un usuario autenticado
  // la recomendación es un empujón de esa visita, no un candado permanente
  // (ver focusShowcaseCard). (Carlos, 2026-08-25)
  useEffect(() => {
    if (isAuthenticated) return;
    if (recommendedShowcaseId) return;
    if (safeGetItem('gatoencerrado:bienvenida-completed') !== '1') return;
    const locked = safeGetItem(ORACULO_RECOMMENDED_SHOWCASE_KEY);
    if (locked && showcaseDefinitions[locked]) {
      setRecommendedShowcaseId(locked);
      // Y que la galería abra sobre ella, en el teléfono y en la computadora,
      // como hace focusShowcaseCard en el regreso con `?focus=`: desde D-72 la
      // recomendada trae la pregunta encima y es lo primero que hay que ver.
      // En el carril parejo, la forma en curso de la persona va antes.
      const targetIndex = formats.findIndex((item) => item.id === (formaPropiaDelCarril() ?? locked));
      if (targetIndex >= 0) {
        setMobileShowcaseIndex(targetIndex);
        if (formats.length > 3) {
          setShowcaseCarouselIndex((targetIndex - 1 + formats.length) % formats.length);
        }
      }
    }
  }, [isAuthenticated, recommendedShowcaseId]);

  // Quien llega con pase (invitado con la Bienvenida completada) ve la vitrina
  // recomendada ya revelada: la pregunta madre encima de la imagen, la misma
  // que trae impresa en su boleto, con el velo que las vitrinas cerradas
  // muestran al tocarlas. Es la bisagra entre el acto uno y el segundo acto
  // (Carlos, 1 nov 2026, D-72). A una cuenta con sesión no se le revela: su
  // botón amarillo llevaría a iniciar sesión.
  const [hasBienvenidaPass, setHasBienvenidaPass] = useState(
    () => safeGetItem('gatoencerrado:bienvenida-completed') === '1'
  );
  useEffect(() => {
    setHasBienvenidaPass(safeGetItem('gatoencerrado:bienvenida-completed') === '1');
  }, [recommendedShowcaseId, isAuthenticated]);

  // Ref para evitar que el efecto reabra la vitrina cuando focusLockShowcaseId
  // cambia a null al cerrar (el hash sigue igual, solo cambió la var de estado).
  const lastHashEffectRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (getFocusParamFromLocation(location)) return;
    const hashAnchor = getHashAnchor(location.hash);
    const showcaseId = resolveShowcaseFromHash(hashAnchor, showcaseDefinitions);
    // HashAnchorScroller en App.jsx maneja el scroll a #transmedia;
    // aquí solo gestionamos estado interno (qué vitrina abrir).
    if (showcaseId === null) return;
    if (!showcaseId) return;
    // Solo actuar cuando el hash realmente cambió, no cuando focusLockShowcaseId
    // cambia a null al cerrar (lo que causaría reabrir la vitrina).
    if (lastHashEffectRef.current === location.hash) return;
    lastHashEffectRef.current = location.hash;
    if (focusLockShowcaseId) {
      releaseDesktopFocusLock();
    }
    openMiniverseById(showcaseId);
  }, [focusLockShowcaseId, location, openMiniverseById, releaseDesktopFocusLock]);

  const navigateToCuratorial = useCallback(
    (slug = null) => {
      if (activeShowcase) {
        handleCloseShowcase();
      }
      if (isMiniverseOpen || isMiniverseShelved) {
        handleCloseMiniverses();
      }

      window.setTimeout(() => {
        if (slug) {
          window.dispatchEvent(
            new CustomEvent('gatoencerrado:open-blog', {
              detail: { slug },
            })
          );
        }
        document.getElementById('dialogo-critico')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 140);
    },
    [
      activeShowcase,
      handleCloseMiniverses,
      handleCloseShowcase,
      isMiniverseOpen,
      isMiniverseShelved,
    ]
  );

  const handleOpenBlogEntry = useCallback((slug) => {
    if (!slug) return;
    if (!requireShowcaseAuth('Inicia sesión para leer este fragmento.', { action: 'read-fragment', extras: { slug } })) return;
    window.open(`/blog/${encodeURIComponent(slug)}`, '_blank', 'noopener,noreferrer');
  }, [requireShowcaseAuth]);

  const PORTAL_TO_SHOWCASE = {
    obra:        'miniversos',
    literatura:  'miniversoNovela',
    artesanias:  'lataza',
    grafico:     'miniversoGrafico',
    cine:        'copycats',
    sonoridades: 'miniversoSonoro',
    movimiento:  'miniversoMovimiento',
    juegos:      'apps',
    oraculo:     'oraculo',
  };

  const handleClaimL3Reward = useCallback(async () => {
    const portal = SHOWCASE_TO_PORTAL[activeShowcase];
    if (!portal) return;
    setShowL3RewardCoins(true);
    setTimeout(() => setShowL3RewardCoins(false), 1400);
    setShowL3RewardChip(true);
    setTimeout(() => setShowL3RewardChip(false), 2500);
    await trackTransmediaCreditEvent({
      eventKey: `resonance:l3-reward:${portal}`,
      amount: 175,
      oncePerIdentity: true,
      metadata: {
        portal,
        recommended: activePortalL3RecommendedPortal,
        recommended_format_id:
          PORTAL_TO_SHOWCASE[activePortalL3RecommendedPortal] ?? null,
        forma: activePortalL3RecommendedForma ?? null,
      },
    });
    if (activePortalL3RecommendedPortal) {
      const nextShowcase = PORTAL_TO_SHOWCASE[activePortalL3RecommendedPortal];
      if (nextShowcase) {
        // handleFormatClick (no setActiveShowcase crudo): esto puede recomendar
        // CUALQUIER formato, no solo el que un invitado tenía desbloqueado — sin
        // pasar por la verificación de acceso, un invitado podía saltar a
        // cualquier vitrina sin login (ver mismo fix en onNavigateToRecommendation).
        setTimeout(() => handleFormatClick(nextShowcase), 900);
      }
    }
  }, [
    activeShowcase,
    activePortalL3RecommendedForma,
    activePortalL3RecommendedPortal,
    handleFormatClick,
    trackTransmediaCreditEvent,
  ]);

  const {
    latestBlogPostByShowcase,
    publicContributions,
    publicContributionsLoading,
    publicContributionsError,
    readingTooltipForShowcase,
    readingTapArmedByShowcase,
    readingGlowDismissedByShowcase,
    getTopicForShowcase,
    getContributionCategoryForShowcase,
    fetchPublicComments,
    handleOpenLatestBlogForShowcase,
    handleReadingBadgeClick,
  } = useShowcaseData({ navigateToCuratorial, isMobileViewport });

  const {
    imagePreview,
    pdfPreview,
    pdfNumPages,
    setPdfNumPages,
    pdfLoadError,
    setPdfLoadError,
    pdfPageWidth,
    pdfContainerRef,
    pdfEndSentinelRef,
    handleOpenImagePreview,
    handleCloseImagePreview,
    handleOpenPdfPreview,
    handleClosePdfPreview,
    handlePdfLoadSuccess,
    isPdfPrecareVisible,
    isPdfAftercareVisible,
    handlePdfPrecareConfirm,
    handlePdfPrecareClose,
    handlePdfAftercareClose,
  } = usePdfPreview({ requireShowcaseAuth });

  const handlePdfAftercareConfirm = useCallback(() => {
    handleClosePdfPreview();
    const portalKey = pdfPreview?.portalKey;
    // Overlay stays visible — onL2QuestionReady closes it when question is ready
    if (portalKey === 'grafico') setIsGraficosResonanceOpen(true);
  }, [handleClosePdfPreview, pdfPreview, setIsGraficosResonanceOpen]);

  const handleCloseMiniversoEditorialModal = useCallback(() => {
    setIsMiniversoEditorialModalOpen(false);
  }, []);

  const handleEditorialCtaClick = useCallback(() => {
    setIsMiniversoEditorialModalOpen(false);
    setTimeout(() => {
      supportSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 150);
  }, []);

  const handleScrollToSupport = useCallback(() => {
    supportSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const {
    isNovelaSubmitting,
    showNovelaCoins,
    showSonoroCoins,
    isGraphicUnlocking,
    showGraphicCoins,
    tazaCameraReady,
    setTazaCameraReady,
    showTazaCoins,
    isTazaARActive,
    isMobileARFullscreen,
    isProjectionInterestSubmitting,
    isProjectionInterestSent,
    showProjectionEmailInput,
    setShowProjectionEmailInput,
    projectionEmailDraft,
    setProjectionEmailDraft,
    handleNovelaQuestionSend,
    handleSonoroEnter,
    handleOpenGraphicSwipe,
    handleActivateAR,
    handleCloseARExperience,
    handleProjectionInterest,
    handleProjectionEmailSubmit,
    handleARError,
    resetMiniversoUnlockState,
  } = useMiniversoUnlocks({
    trackTransmediaCreditEvent,
    sonoroSpent,
    graphicSpent,
    handleOpenPdfPreview,
    isAuthenticated,
    isSubscriber,
    toast,
    activeShowcase,
  });

  const handleResetCredits = useCallback(() => {
    setQuironSpent(false);
    setIsQuironFullVisible(false);
    setNovelaQuestions(0);
    setSonoroSpent(false);
    setGraphicSpent(false);
    setTazaActivations(0);
    resetMiniversoUnlockState();
    setShowcaseBoosts({});
    setShowcaseEnergy(baseEnergyByShowcase);
    setExplorerBadge(DEFAULT_BADGE_STATE);
    setShowBadgeCoins(false);
    setCelebratedShowcaseId(null);
    resetGuardrailNotice();
    resetSilvestreQuestions();
    if (typeof window !== 'undefined') {
      safeRemoveItem('gatoencerrado:quiron-spent');
      safeRemoveItem('gatoencerrado:novela-questions');
      safeRemoveItem('gatoencerrado:sonoro-spent');
      safeRemoveItem('gatoencerrado:graphic-spent');
      safeRemoveItem('gatoencerrado:taza-activations');
      safeRemoveItem('gatoencerrado:showcase-boosts');
      safeRemoveItem('gatoencerrado:showcase-energy');
      safeRemoveItem('gatoencerrado:gatokens-available');
      safeRemoveItem('gatoencerrado:gatokens-chip-pinned:v1');
      safeRemoveItem(EXPLORER_BADGE_STORAGE_KEY);
      safeRemoveItem('gx_anon_id');
      // Nueva economía — bienvenida + progreso resonance por portal
      try {
        window.localStorage.removeItem('bienvenida_anon_id');
        ['obra','cine','artesanias','literatura','grafico','sonoridades','movimiento','juegos','oraculo'].forEach(
          (p) => window.localStorage.removeItem(`gatoencerrado:resonance:${p}`)
        );
      } catch { /* ignore */ }
      // Flip cards — prefix scan directo en localStorage
      try {
        const flipKeys = Object.keys(window.localStorage).filter((k) =>
          k.startsWith('gatoencerrado:miniverso-verso:')
        );
        flipKeys.forEach((k) => window.localStorage.removeItem(k));
      } catch { /* ignore */ }
      window.dispatchEvent(
        new CustomEvent('gatoencerrado:miniverse-spent', {
          detail: { id: 'novela', spent: false, amount: 0, count: 0 },
        })
      );
      window.dispatchEvent(
        new CustomEvent('gatoencerrado:miniverse-spent', {
          detail: { id: 'cine', spent: false, amount: 0 },
        })
      );
      window.dispatchEvent(
        new CustomEvent('gatoencerrado:miniverse-spent', {
          detail: { id: 'sonoro', spent: false, amount: 0 },
        })
      );
      window.dispatchEvent(
        new CustomEvent('gatoencerrado:miniverse-spent', {
          detail: { id: 'grafico', spent: false, amount: 0 },
        })
      );
      window.dispatchEvent(
        new CustomEvent('gatoencerrado:miniverse-spent', {
          detail: { id: 'taza', spent: false, amount: 0, count: 0 },
        })
      );
    }
    void syncTransmediaCredits();
  }, [baseEnergyByShowcase, resetGuardrailNotice, resetMiniversoUnlockState, resetSilvestreQuestions, syncTransmediaCredits]);


  const handleOpenInteractiveExperience = useCallback(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.bienvenidaFade = 'true';
    }
    setBienvenidaReturnPath(`${location.pathname}${location.search}#apoya`);
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        navigate(`/primeracto?goal=${INTERACTIVE_EXPERIENCE_GOAL}`, { replace: true });
      }, 450);
    }
  }, [location.pathname, location.search, navigate]);

  const activeDefinition = activeShowcase ? showcaseDefinitions[activeShowcase] : null;
  const activeData = activeShowcase ? showcaseContent[activeShowcase] : null;

  const { buildMiniverseShareUrl, handleShareMiniverse, handleShareImpactModel } = useMiniversoShare({
    activeShowcase,
    activeDefinition,
    toast,
  });

  const { handleLaunchWebAR, handleOpenCameraForQR, handleNovelAppCTA } = useNovelaAppCTA({
    requireShowcaseAuth,
    trackTransmediaCreditEvent,
    setShowAutoficcionPreview,
    toast,
  });

  const {
    isOraculoOpen,
    isCauseSiteOpen,
    handleOpenOraculo,
    handleCloseOraculo,
    handleOpenCauseSite,
    handleCloseCauseSite,
  } = useExternalPanels({ requireShowcaseAuth, toast });

  // Con el artefacto de cualquier forma abierto, la música espera (Carlos, 3
  // dic 2026). El de El sonido la pausa desde su propia pieza
  // (MiniversoSonoroPreview), igual en escritorio y en el teléfono.
  useMusicaEnPausaMientras(Boolean(
    showLiteraturaApp || isNarrativeDramaOpen || isOraculoOpen || isQuironFullVisible || isTazaARActive || pdfPreview,
  ));

  const {
    activeObraModeId,
    setActiveObraModeId,
    elevatedSilvestreStarter,
    mobileObraSecondaryCtaState,
    setMobileObraSecondaryCtaState,
    mobileObraReplayPrompt,
    mobileAwaitingEmotionSwitch,
    setMobileAwaitingEmotionSwitch,
    obraConversationControlsRef,
    obraModesRef,
    obraDetonadoresRef,
    isObraVoiceBusy,
    tragicoStarters,
    tragicoStarterSet,
    sendSilvestrePromptToObra,
    handleUseSilvestreStarter,
    handleMobileObraSecondaryCta,
    handleOpenSilvestreChatCta,
    scrollToObraConversationControls,
    scrollToObraModes,
    scrollToObraDetonadores,
  } = useObraVoiceInteraction({
    isMobileViewport,
    activeDefinition,
    isListening,
    isSilvestreFetching,
    isSilvestreResponding,
    isSilvestrePlaying,
    pendingSilvestreAudioUrl,
    transcript,
    consumeObraVoiceGAT,
    incrementObraModeUsage,
    getSpentSilvestreSetForMode,
    markSilvestreQuestionSpent,
    handleSendSilvestrePreset,
    handleOpenSilvestreChat,
  });

  // ── La tarjeta recomendada gira y pide la primera intuición (Carlos, 13 nov
  // 2026). Antes «Entra en escena» abría la ficha y la pregunta madre se
  // contestaba adentro, con la sinopsis, la obra y el verso a la vista: iba
  // contra D-66 y D-67 («sin nada delante a la hora de contestar»). Ahora la
  // tarjeta gira en la galería, se contesta al dorso y, al enviar, se abre la
  // ficha con el método ya en su tablero. Vale para quien llega con pase (sin
  // cuenta) a su forma recomendada; quien ya contestó entra a la ficha como
  // siempre. El giro son dos medias vueltas (la tarjeta se pone de canto y el
  // dorso entra desde el canto): así no depende de ocultar el revés en 3D,
  // que en Safari falla.
  // 13 nov 2026 (Carlos): al enviar ya no se salta a la ficha —«se ve
  // totalmente disruptivo»—. El tablero del método sigue en la misma tarjeta
  // (TableroEnLaTarjeta.jsx) hasta el botón que abre el artefacto; ahí sí se
  // abre la ficha y, ya abierta, el artefacto. Cada forma abre el suyo con lo
  // mismo que su tablero completo recibe en `onOpenNarrative`.
  const ABRIR_ARTEFACTO_POR_VITRINA = {
    miniversos: () => setIsNarrativeDramaOpen(true),
    miniversoNovela: () => setShowLiteraturaApp(true),
    lataza: () => handleActivateAR(),
    miniversoGrafico: () => {
      const sw = showcaseDefinitions.miniversoGrafico?.swipeShowcases?.[0];
      if (sw) handleOpenGraphicSwipe(sw);
    },
    copycats: () => handleToggleQuironPrompt(),
    miniversoSonoro: () => handleSonoroEnter(),
    oraculo: () => handleOpenOraculo(),
  };
  const metodo = useMetodoEnLaFicha({
    showcase: activeShowcase,
    portal: SHOWCASE_TO_PORTAL[activeShowcase] ?? null,
    question: VITRANA_QUESTION_BY_SHOWCASE[activeShowcase] ?? null,
    isDevAuth,
    userId: user?.id ?? null,
    esEscritorio: !fichaEnSuPagina,
  });
  empezarElMetodoEnLaFichaRef.current = () => {
    const portal = SHOWCASE_TO_PORTAL[activeShowcase];
    if (!portal || fichaEnSuPagina) return false;
    if (readResonanceProgress(portal).l1Done) return false;
    return metodo.empezar();
  };
  // «Habitar la forma» desde la puerta: el artefacto, como desde la tarjeta.
  const habitarDesdeLaFicha = () => {
    const portal = SHOWCASE_TO_PORTAL[activeShowcase];
    if (!portal) return;
    marcarEscenaAbierta(portal);
    // Como en la tarjeta (Carlos, 9 dic 2026: «solo La escritura abre su app;
    // las otras ocho, El drama incluido, pasan "sin gesto"»; los artefactos
    // oficiales todavía no existen y lo de hoy es provisional): el recorrido
    // sigue sin el gesto y la ficha pasa a «El foco cambia».
    if (ARTEFACTO_EN_VENTANA.has(activeShowcase) && ABRIR_ARTEFACTO_POR_VITRINA[activeShowcase]) {
      ABRIR_ARTEFACTO_POR_VITRINA[activeShowcase]();
      return;
    }
    marcarEscenaSinGesto(portal);
    metodo.refrescar();
  };
  // Al avanzar el método, la ficha relee el registro; y mientras el método
  // está en la ficha, el video de la obra de origen queda en neutro.
  useEffect(() => { refreshActivePortalL1(); }, [metodo.paso]); // eslint-disable-line react-hooks/exhaustive-deps
  // La obra de origen: en neutro mientras el método va en la ficha y, de
  // vuelta del artefacto, el video del autor encima (cuadro 4).
  const [obraDeOrigenEl, setObraDeOrigenEl] = useState(null);
  // Los cómplices en la obra de origen, en escritorio (Carlos, 3 dic 2026,
  // maqueta «Quirón · perfiles en la ficha»): la misma caja que busca el
  // método y donde entra el video del autor, con su título para el perfil.
  const [obraParaComplices, setObraParaComplices] = useState(null);
  const conAutor = metodo.activo && (metodo.paso === 'foco' || metodo.paso === 'bambalinas');
  useEffect(() => {
    if (!activeShowcase || fichaEnSuPagina) { setObraParaComplices(null); return undefined; }
    let cuadro = 0;
    let intentos = 0;
    const buscar = () => {
      const raiz = showcaseRef.current;
      const ceja = raiz && [...raiz.querySelectorAll('p')]
        .find((e) => e.textContent.trim() === 'Obra de origen' && e.getBoundingClientRect().width > 0);
      let caja = ceja?.parentElement ?? null;
      while (caja && caja !== raiz && !(/rounded/.test(typeof caja.className === 'string' ? caja.className : '') && caja.querySelector('img, video'))) caja = caja.parentElement;
      if (ceja && caja && caja !== raiz) {
        const titulo = ceja.nextElementSibling?.textContent?.trim() || null;
        setObraParaComplices((previa) => (previa?.caja === caja && previa?.titulo === titulo ? previa : { caja, titulo }));
        return;
      }
      intentos += 1;
      if (intentos < 120) cuadro = window.requestAnimationFrame(buscar);
    };
    cuadro = window.requestAnimationFrame(buscar);
    return () => window.cancelAnimationFrame(cuadro);
  }, [activeShowcase, obraCardIndex, fichaEnSuPagina, metodo.activo]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const raiz = showcaseRef.current;
    if (!raiz) return undefined;
    // La caja de la obra de origen no es la misma en las nueve fichas (La
    // proyección, por ejemplo, la lleva en un carrusel): se sube desde la
    // ceja hasta la primera caja redondeada que tenga la foto o el video.
    const obras = [...raiz.querySelectorAll('p')]
      .filter((e) => e.textContent.trim() === 'Obra de origen')
      .map((e) => {
        let caja = e.parentElement;
        while (caja && caja !== raiz && !(/rounded/.test(caja.className ?? '') && caja.querySelector('img, video'))) caja = caja.parentElement;
        return caja && caja !== raiz ? caja : e.closest('[class*="rounded"]');
      })
      .filter(Boolean);
    // El video de la obra sigue corriendo, apagado y sin tocarse: un cuadro
    // detenido no siempre es estético (Carlos, 30 nov 2026).
    const apagado = metodo.activo || metodo.entrando;
    obras.forEach((o) => {
      o.removeAttribute('data-obra-neutra'); o.removeAttribute('data-obra-con-autor');
      if (conAutor) o.setAttribute('data-obra-con-autor', '');
      else if (apagado) o.setAttribute('data-obra-neutra', '');
    });
    setObraDeOrigenEl(conAutor ? obras[0] ?? null : null);
    return undefined;
  }, [metodo.activo, metodo.entrando, conAutor, activeShowcase]);
  const cerrarYVerLasOtrasFormas = () => {
    handleCloseShowcase();
    asomarLasVecinas(activeShowcase);
    navigate({ pathname: '/', hash: '#transmedia' });
  };
  // De la ficha al cuaderno, con la animación de entrada en reversa (Carlos, 2
  // dic 2026, noche): el emblema de la ficha viaja a su esfera en la
  // constelación (MemoriaSola) y la ficha se desarma debajo del vestíbulo; se
  // cierra cuando el vestíbulo ya la tapa.
  const [viajeDeVuelta, setViajeDeVuelta] = useState(null);
  const deLaFichaAlCuaderno = (id) => {
    const emblema = [...document.querySelectorAll('[data-ficha-del-miniverso] [data-emblema-de-la-ficha]')]
      .find((e) => e.getBoundingClientRect().width > 0);
    const caja = emblema?.getBoundingClientRect();
    const src = emblema?.querySelector('img')?.getAttribute('src') ?? null;
    // Solo si el emblema se ve: si la ficha está bajada, el cuaderno entra sin
    // el viaje (un emblema que llega desde fuera de la pantalla no se lee).
    const seVe = caja && caja.width > 0 && caja.top >= 0 && caja.bottom <= window.innerHeight;
    const vuelta = seVe && src ? { src, desde: { left: caja.left, top: caja.top, width: caja.width } } : null;
    // En pantallas angostas la ficha y el cuaderno no conviven (10 dic 2026:
    // «cuando hice clic en hilar mi memoria, se crasheó la app» en el
    // iPhone; medido, al tocar casi se duplicaba la memoria de las capas).
    // Los videos de la ficha se sueltan en el toque, la página se apaga
    // debajo del vestíbulo (medio segundo) y solo entonces entra el cuaderno;
    // la ficha se cierra ya apagada.
    if (isVitrinaCarouselViewport) {
      setViajeALaFicha(true);
      irALaMemoriaDesdeLaTarjeta(id, { vuelta, cuadernoTarde: CUADERNO_TRAS_LA_FICHA_MS });
      window.setTimeout(() => { handleCloseShowcase(); setViajeALaFicha(false); }, CUADERNO_TRAS_LA_FICHA_MS);
      return;
    }
    irALaMemoriaDesdeLaTarjeta(id, { vuelta });
    window.setTimeout(() => handleCloseShowcase(), vuelta ? 950 : 0);
  };
  const hilarDesdeLaFicha = () => deLaFichaAlCuaderno(activeShowcase);
  // «Volver al miniverso» (el bloque de la ficha como tablero): el bloque gira
  // y queda el verso fundacional; lo del método se apaga y vuelve la ficha de
  // siempre, con sus esferas en el recuadro (Carlos, 2 dic 2026, noche).
  const [volteandoAlMiniverso, setVolteandoAlMiniverso] = useState(false);
  const [fichaVolviendo, setFichaVolviendo] = useState(false);
  // El verso que gira a espaldas de la caja y el de la ficha de siempre son el
  // mismo: al volver, se desliza de donde giró a su lugar en vez de brincar
  // (10 dic 2026; en el teléfono la ficha de siempre es más corta y el verso
  // quedaba 158 px más abajo).
  const versoDondeGiroRef = useRef(null);
  const volverAlMiniversoDesdeLaCaja = () => {
    if (volteandoAlMiniverso) return;
    setVolteandoAlMiniverso(true);
    window.setTimeout(() => {
      const cara = [...document.querySelectorAll('[data-caja-en-el-recorrido]')].find((e) => e.getBoundingClientRect().width > 0);
      versoDondeGiroRef.current = cara ? cara.getBoundingClientRect().top : null;
      metodo.volverAlMiniverso();
      setVolteandoAlMiniverso(false);
      setFichaVolviendo(true);
      window.setTimeout(() => setFichaVolviendo(false), 800);
    }, 900);
  };
  useLayoutEffect(() => {
    const antes = versoDondeGiroRef.current;
    // El paso cambia un render después: hasta entonces el verso que se ve es
    // el del revés de la caja.
    if (antes === null || metodo.activo) return;
    versoDondeGiroRef.current = null;
    const verso = [...document.querySelectorAll('[data-verso-de-la-ficha]')].find((e) => e.getBoundingClientRect().width > 0);
    if (!verso) return;
    const diferencia = verso.getBoundingClientRect().top - antes;
    if (Math.abs(diferencia) < 2) return;
    verso.style.transition = 'none';
    verso.style.transform = `translateY(${-diferencia}px)`;
    void verso.offsetHeight;
    verso.style.transition = 'transform 0.6s cubic-bezier(0.45, 0, 0.2, 1)';
    verso.style.transform = '';
    const limpiar = () => { verso.style.transition = ''; };
    verso.addEventListener('transitionend', limpiar, { once: true });
  }, [metodo.activo, fichaVolviendo]);

  const piezaDelFoco = (pieza) => (
    <ResonanceModal
      key={`${activeShowcase}-${pieza}-${metodo.paso}`}
      soloEnElFoco
      pieza={pieza}
      open
      portal={SHOWCASE_TO_PORTAL[activeShowcase]}
      onClose={() => {}}
      onIrALaMemoria={hilarDesdeLaFicha}
      onVerLasOtrasFormas={cerrarYVerLasOtrasFormas}
      onVolverAlMiniverso={volverAlMiniversoDesdeLaCaja}
      onRequireLogin={() => setShowMobilePortalLogin(true)}
    />
  );
  const [tarjetaGirandoId, setTarjetaGirandoId] = useState(null);
  const [tarjetaGiradaId, setTarjetaGiradaId] = useState(null);
  useEffect(() => {
    if (!llegadaCompleta || !tarjetaGiradaId) return undefined;
    // Si la tarjeta encogida todavía se deja escribir, gira en su lugar.
    if (escalaDeLlegadaRef.current >= ESCALA_PARA_ESCRIBIR) return undefined;
    setLlegadaCompleta(false);
    // La página se acomoda cuando la galería ya tomó su tamaño (la medida corre
    // en el cuadro siguiente): con título si cabe con él, o la tarjeta sola
    // bajo el [#].
    acomodarTrasCrecerRef.current = true;
    return undefined;
  }, [llegadaCompleta, tarjetaGiradaId]);
  // Cuando la galería cambia de escala (se asienta al llegar, o crece al
  // girar una tarjeta en un teléfono chico), el carril cambia de ancho: se
  // queda en la tarjeta donde está la persona —la que giró o la que tenía al
  // centro—, no en la primera (Carlos, 7 dic 2026, en su iPhone SE: «se me
  // fue hasta la primera forma, que es la del drama»).
  const escalaAnteriorRef = useRef(1);
  useEffect(() => {
    if (escalaAnteriorRef.current === escalaPuesta) return undefined;
    escalaAnteriorRef.current = escalaPuesta;
    // Si la persona no ha movido el carrusel, la forma del centro es la de
    // la llegada (la recomendada, cuando la hay).
    // tarjetaVisible cuenta las tarjetas del juego (el mazo es una); con una
    // escena por cerrar, la de la llegada es el mazo.
    const id = tarjetaGiradaId
      ?? (tarjetaVisible > 0
        ? juegoDelCarril[tarjetaVisible % juegoDelCarril.length]?.id
        : (mazoActivoRef.current ? MAZO_DEL_CARRIL : formats[mobileShowcaseIndex % formats.length]?.id));
    if (!id) return undefined;
    const cuadro = window.requestAnimationFrame(() => centrarEnElCarril(carrilMovilRef.current, id, 'nuevo'));
    return () => window.cancelAnimationFrame(cuadro);
  }, [escalaPuesta]); // eslint-disable-line react-hooks/exhaustive-deps
  // En la ventana baja, lo mismo: si al dorso no le alcanza la tarjeta, al
  // girar la galería toma la pantalla bajo el título (lo que antes hacía el
  // botón) y la descripción se retira.
  useEffect(() => {
    if (!ventanaBaja || !tarjetaGiradaId) return undefined;
    if (!creceAlGirarRef.current) return undefined;
    bajarAlCarrilRef.current = true;
    setModoCarril('boton');
    setCarrilRevelado(true);
    return undefined;
  }, [ventanaBaja, tarjetaGiradaId]);
  // Y si la escala cambia (la ventana cambió de tamaño), la forma del centro
  // se vuelve a centrar.
  const escalaBajaAnteriorRef = useRef(1);
  useEffect(() => {
    if (escalaBajaAnteriorRef.current === escalaEnVentanaBaja) return undefined;
    escalaBajaAnteriorRef.current = escalaEnVentanaBaja;
    const id = tarjetaGiradaId ?? (mazoActivoRef.current ? MAZO_DEL_CARRIL : null) ?? formaPropiaDelCarril() ?? recommendedShowcaseId ?? formats[(showcaseCarouselIndex + 1) % formats.length]?.id;
    if (!id) return undefined;
    const cuadro = window.requestAnimationFrame(() => {
      centrarEnElCarril(carrilRef.current, id, 'nuevo');
      centrarEnElCarril(carrilMovilRef.current, id, 'nuevo');
    });
    return () => window.cancelAnimationFrame(cuadro);
  }, [escalaEnVentanaBaja]); // eslint-disable-line react-hooks/exhaustive-deps
  const acomodarTrasCrecerRef = useRef(false);
  useEffect(() => {
    if (llegadaCompleta || !acomodarTrasCrecerRef.current) return undefined;
    acomodarTrasCrecerRef.current = false;
    const espera = window.setTimeout(() => {
      if (carrilConTituloRef.current) transmediaSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else carrilMovilRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 420);
    return () => window.clearTimeout(espera);
  }, [llegadaCompleta]);
  const [artefactoPendienteId, setArtefactoPendienteId] = useState(null);
  // La forma cuyo artefacto se abrió desde la tarjeta, en su propia ventana.
  const [artefactoDesdeLaTarjetaId, setArtefactoDesdeLaTarjetaId] = useState(null);
  // De vuelta del artefacto: la tarjeta relee el registro y queda de dorso.
  const volverALaTarjeta = (formatId) => {
    setArtefactoDesdeLaTarjetaId(null);
    setRegistroDeLaTarjetaTick((n) => n + 1);
    setTarjetaGiradaId(formatId);
  };
  // «Mientras tanto»: la ficha de la forma, por primera vez.
  const revelarLaFicha = (formatId) => {
    marcarFichaRevelada(SHOWCASE_TO_PORTAL[formatId]);
    setTarjetaGiradaId(null);
    // «Continuar» abre la ficha desde arriba; ya no baja sola hasta la obra
    // destacada (Carlos, 15 nov 2026, noche).
    handleFormatClick(formatId);
  };
  // «La obra sigue en ti» y «Llevarme el recuerdo» ya no despliegan nada en la
  // tarjeta: revelan la ficha y la abren por el revés, en la Memoria, donde se
  // pide el aviso y se baja el recuerdo (Carlos, 15 nov 2026: «en lugar de que
  // se despliegue ahí la acción, que el botón vaya a la pantalla donde se hace
  // eso […] dos de esos botones llevarían a la memoria. Uno de ellos llevaría
  // a la ficha»).
  // Desde el 24 nov 2026 la Memoria se abre sola (MemoriaSola), sin la ficha
  // debajo: antes se abría la ficha y encima el método, y la ficha se veía
  // primero (Carlos). «Explorar miniverso» cierra la Memoria y abre la ficha.
  const [memoriaSolaId, setMemoriaSolaId] = useState(null);
  const vieneDeLaMemoriaRef = useRef(null);
  // deGolpe: desde la cinta del hero (fase cero, ya entre estrellas) el
  // vestíbulo no se funde: corta de estrellas a estrellas y en él aparece el
  // gato en la cabina (Carlos, 27 nov 2026).
  const [vestibuloDeGolpe, setVestibuloDeGolpe] = useState(false);
  // «Empezar otra forma», al fondo del pozo (Carlos, 29 nov 2026), baja a
  // la galería con las nueve a la vista: el botón promete otra forma y con
  // una sola tarjeta no la entrega. La regla del 26 nov (solo su tarjeta al
  // volver del cuaderno) sigue para la flecha de regreso. La marca se quita
  // al abrir el vestíbulo otra vez, no al cerrarlo: el cierre llega dos veces
  // (onClose y onBeforeNavigate).
  const conTodasLasTarjetasRef = useRef(false);
  const [cuadernoTarde, setCuadernoTarde] = useState(0);
  const [cuadernoSinPantallita, setCuadernoSinPantallita] = useState(false);
  const irALaMemoriaDesdeLaTarjeta = (formatId, { deGolpe = false, vuelta = null, cuadernoTarde: tarde = 0, sinPantallita = false } = {}) => {
    // Desde el frente de la tarjeta, «Hilar mi memoria» también abre las
    // vecinas cuando la forma ya está en «Mientras tanto» (Carlos, 8 dic 2026;
    // ver ResonanceModal: antes solo las abría «Ver las otras formas»).
    const portalDeLaForma = SHOWCASE_TO_PORTAL[formatId];
    if (portalDeLaForma) {
      const { l1Done, bitacoraDone, record } = readResonanceProgress(portalDeLaForma);
      const mientrasTanto = record.bitacora_consented || readGlobalConsent() || Boolean(record.souvenir_delivered_at);
      if (l1Done && !bitacoraDone && mientrasTanto && !record.vecinas_abiertas) {
        patchResonanceRecord(portalDeLaForma, { vecinas_abiertas: true });
        window.dispatchEvent(new CustomEvent('gatoencerrado:registro-de-la-forma'));
      }
    }
    conTodasLasTarjetasRef.current = false;
    setViajeDeVuelta(vuelta);
    setCuadernoTarde(tarde);
    setCuadernoSinPantallita(sinPantallita);
    marcarFichaRevelada(SHOWCASE_TO_PORTAL[formatId]);
    setTarjetaGiradaId(null);
    setVestibuloDeGolpe(deGolpe);
    setMemoriaSolaId(formatId);
  };
  const empezarOtraFormaDesdeElPozo = () => {
    conTodasLasTarjetasRef.current = true;
    // Sin pasar por el botón de entrada del carril (el día del regreso la
    // sección arranca en modo botón): directo a las vitrinas.
    setCarrilRevelado(true);
  };
  const cerrarLaMemoriaSola = () => {
    // Se vuelve con las nueve (8 dic 2026); la suya al centro: la forma en
    // curso o, sin ella, la de la Memoria.
    setSoloSuTarjetaId(null);
    try { window.sessionStorage.removeItem(SOLO_SU_TARJETA_KEY); } catch { /* sin almacenamiento */ }
    const suya = formaEnCursoId ?? memoriaSolaId;
    const lugar = formats.findIndex((f) => f.id === suya);
    if (lugar >= 0) {
      setMobileShowcaseIndex(lugar);
      setShowcaseCarouselIndex((lugar - 1 + formats.length) % formats.length);
    }
    setVestibuloDeGolpe(false);
    setViajeDeVuelta(null);
    setCuadernoTarde(0);
    setCuadernoSinPantallita(false);
    setMemoriaSolaId(null);
    setRegistroDeLaTarjetaTick((n) => n + 1);
  };
  // Abrir el miniverso desde el cuaderno del vestíbulo: en escritorio (y
  // tableta horizontal), la ficha se abre de una vez, debajo del vestíbulo,
  // que hace la transición encima y se retira. En teléfono y tableta vertical,
  // el miniverso sigue abriéndose en su página.
  const abrirLaFichaDesdeElVestibulo = (formatId) => {
    if (!formatId || fichaEnSuPagina || !showcaseDefinitions[formatId]) return false;
    const definition = showcaseDefinitions[formatId];
    if (definition.slug && definition.type !== 'blog-series') {
      const entry = showcaseContent[formatId];
      if (!entry || entry.status === 'error') loadShowcaseContent(formatId);
    }
    setFichaDesdeElVestibulo(true);
    // Mientras dura el viaje (2.5 s hasta que el vestíbulo se retira), el
    // video de la obra de origen no se carga en pantallas angostas: en la app
    // instalada del iPhone ese pico se sumaba al cuaderno (9 dic 2026).
    if (isVitrinaCarouselViewport) {
      setViajeALaFicha(true);
      window.setTimeout(() => setViajeALaFicha(false), 2700);
    }
    openMiniverseById(formatId);
    return true;
  };
  // El cuaderno de donde salió la ficha: su flecha regresa ahí.
  const cuadernoDeLaFichaRef = useRef(null);
  const abrirMiniversoDesdeElVestibulo = (showcaseId) => {
    const id = showcaseId ?? memoriaSolaId;
    const cuaderno = memoriaSolaId;
    if (abrirLaFichaDesdeElVestibulo(id)) { cuadernoDeLaFichaRef.current = cuaderno; return true; }
    if (!showcaseId) { deLaMemoriaALaFicha(); return false; }
    // Otra forma, en teléfono: el cuaderno navega a su página.
    cerrarLaMemoriaSola();
    return false;
  };
  // La flecha de una ficha abierta desde el cuaderno regresa al cuaderno, no
  // a las vitrinas (Carlos, 2 dic 2026: «pensaría uno que me regresaría al
  // cuaderno, pero me regresó a las galerías»). El cuaderno aparece de golpe,
  // encima, para que no se asome la galería en el cambio.
  const cerrarLaFichaConLaFlecha = () => {
    const cuaderno = fichaDesdeElVestibulo ? cuadernoDeLaFichaRef.current : null;
    cuadernoDeLaFichaRef.current = null;
    handleCloseShowcase();
    // En el teléfono el cuaderno llega sin la pantallita: se apagó al entrar
    // a la ficha y así se queda (Carlos, 10 dic 2026: volver a verla
    // desplegada «se siente como un bucle»; «Sin barrita»).
    if (cuaderno) irALaMemoriaDesdeLaTarjeta(cuaderno, { deGolpe: true, sinPantallita: true });
  };
  // El «atrás» del teléfono cierra la ficha como la flecha (9 dic 2026, una
  // sola ficha: antes la ficha del teléfono era una página y «atrás» la
  // cerraba solo). Mientras está abierta hay una entrada propia en el
  // historial; al cerrarla por la flecha se retira, para que el siguiente
  // «atrás» haga lo de siempre. La misma receta que la escena de La escritura
  // (LiteraturaAppOverlay).
  const cerrarConAtrasRef = useRef(null);
  cerrarConAtrasRef.current = cerrarLaFichaConLaFlecha;
  const fichaAbierta = Boolean(activeShowcase);
  useEffect(() => {
    if (!fichaAbierta || !isVitrinaCarouselViewport || typeof window === 'undefined') return undefined;
    // Lo que la ficha tapa deja de dibujarse (index.css, [data-ficha-abierta]):
    // en la app instalada del iPhone, con la galería, el cuaderno y la ficha
    // vivos a la vez, la app se cerraba (Carlos, 9 dic 2026: «se crashó la
    // PWA… si estoy en Safari no pasa nada, se ve un poco choppy»).
    document.documentElement.setAttribute('data-ficha-abierta', '');
    let propia = false;
    try {
      const previo = window.history.state && typeof window.history.state === 'object' ? window.history.state : {};
      window.history.pushState({ ...previo, idx: (Number(previo.idx) || 0) + 1, [FICHA_EN_EL_HISTORIAL]: true }, '', window.location.href);
      propia = true;
    } catch { /* sin historial manipulable: la flecha sigue cerrando */ }
    const alVolver = (event) => {
      if (RETIROS_DE_LA_FICHA.has(event)) return;
      // Si se sigue en la entrada de la ficha, el «atrás» venía de una capa
      // de encima (la escena de La escritura pone la suya y la retira al
      // cerrarse; copia la marca de la ficha): la ficha se queda.
      if (window.history.state?.[FICHA_EN_EL_HISTORIAL]) return;
      propia = false;
      cerrarConAtrasRef.current?.();
    };
    window.addEventListener('popstate', alVolver);
    return () => {
      document.documentElement.removeAttribute('data-ficha-abierta');
      window.removeEventListener('popstate', alVolver);
      if (propia && window.history.state?.[FICHA_EN_EL_HISTORIAL]) {
        try {
          window.addEventListener('popstate', (event) => RETIROS_DE_LA_FICHA.add(event), { once: true });
          window.history.back();
        } catch { /* ignore */ }
      }
    };
  }, [fichaAbierta, isVitrinaCarouselViewport]);
  // El botón del recuadro de la ficha abre el cuaderno del vestíbulo en los
  // tres momentos que lo tienen: «Entre bambalinas» (26 nov 2026), «Termina la
  // escena» y «Tu memoria» (1 dic 2026), como la tarjeta. Los dos últimos
  // abrían la cabina dividida de antes; el pozo a pantalla completa la tapaba
  // hasta que «Empezar otra forma» empezó a abrir el cuaderno de debajo
  // (Carlos, 1 dic 2026: «Yo pensé que ya no existía esta arquitectura»).
  abrirElCuadernoDesdeLaFichaRef.current = () => {
    if (!activeShowcase || fichaEnSuPagina) return false;
    const portalDeLaFicha = SHOWCASE_TO_PORTAL[activeShowcase];
    if (!portalDeLaFicha || !['espera', 'regreso', 'memoria'].includes(momentoDeLaForma(portalDeLaFicha))) return false;
    deLaFichaAlCuaderno(activeShowcase);
    return true;
  };
  const deLaMemoriaALaFicha = () => {
    const formatId = memoriaSolaId;
    cerrarLaMemoriaSola();
    if (!formatId) return;
    vieneDeLaMemoriaRef.current = formatId;
    window.setTimeout(() => {
      handleFormatClick(formatId);
      vieneDeLaMemoriaRef.current = null;
    }, 60);
  };
  // Vuelve a leer el registro del método cuando la tarjeta acaba de escribirlo.
  const [registroDeLaTarjetaTick, setRegistroDeLaTarjetaTick] = useState(0);
  // La ficha avisa cuando la persona deja su número o se lleva el
  // recordatorio: la galería vuelve a leer qué vitrinas esperan (30 nov
  // 2026). Con su propio contador, no con el de la tarjeta: ese es la key del
  // dorso y lo volvía a montar entero (Carlos: «se recarga la ficha, se
  // desacomoda y ya no alcanzo a ver la sutileza de que cambia la ceja»).
  const [registroDeLaForma, setRegistroDeLaForma] = useState(0);
  useEffect(() => {
    const handler = () => setRegistroDeLaForma((n) => n + 1);
    window.addEventListener('gatoencerrado:registro-de-la-forma', handler);
    return () => window.removeEventListener('gatoencerrado:registro-de-la-forma', handler);
  }, []);
  // Desde la tarde del 13 nov 2026 (Carlos): quien llega del primer acto ya
  // trae la pregunta en su pase, así que la tarjeta no se la repite sobre la
  // imagen. Llega limpia, gira sola una vez y queda de dorso mientras no se
  // haya contestado. «Volver» la deja limpia el resto de la visita, con su
  // botón para girarla otra vez.
  const DORSO_CERRADO_KEY = 'gatoencerrado:dorso-cerrado-session';
  const [dorsoCerrado, setDorsoCerrado] = useState(() => {
    try { return window.sessionStorage.getItem(DORSO_CERRADO_KEY) === '1'; } catch { return false; }
  });
  const giroSoloHechoRef = useRef(false);
  const cerrarElDorso = () => {
    setTarjetaGiradaId(null);
    setDorsoCerrado(true);
    try { window.sessionStorage.setItem(DORSO_CERRADO_KEY, '1'); } catch {}
  };
  // «Hacer una pausa» (Carlos, 8 dic 2026): la tarjeta vuelve a su frente,
  // donde espera «Hilar mi memoria» con la constelación, y las vecinas se
  // encienden como con «Ver las otras formas», para explorar el resto.
  const hacerUnaPausa = (formatId) => {
    cerrarElDorso();
    setRegistroDeLaTarjetaTick((n) => n + 1);
    asomarLasVecinas(formatId);
  };
  // «Ver las otras formas» (Carlos, 30 nov 2026): la tarjeta activa no se
  // voltea, «porque es la que está activa» y «ya ni se acuerde cuál era su
  // carta». El carril se asoma un poco a un lado y al otro y vuelve al centro,
  // para que se vean las orillas de las vecinas, sin sugerir cuál escoger.
  const asomarLasVecinas = (desdeId = null) => {
    // La ola de encendido sale de la carta activa hacia las vecinas, como en
    // el gran revelado; el reflejo arranca cuando termina (30 nov 2026).
    if (desdeId) {
      setOlaDeCuriosidad(desdeId);
      window.setTimeout(() => setOlaDeCuriosidad(null), 2600);
    }
    // El vaivén solo en teléfono vertical: en escritorio y en horizontal las
    // vecinas ya están a la vista y el movimiento «hace sentir que hubo un
    // error» (Carlos, 30 nov 2026).
    if (window.matchMedia('(min-width: 768px), (orientation: landscape)').matches) return;
    const pista = [...document.querySelectorAll('.carril-de-vitrinas')].find((e) => e.getBoundingClientRect().width > 0);
    if (!pista || pista.scrollWidth <= pista.clientWidth + 8) return;
    const origen = pista.scrollLeft;
    const vaiven = Math.min(56, Math.max(0, pista.scrollWidth - pista.clientWidth - origen), origen || 56);
    const tramos = [
      { hasta: origen + vaiven, dura: 260 },
      { hasta: origen - vaiven, dura: 520 },
      { hasta: origen, dura: 320 },
    ];
    const suave = (t) => (t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2);
    const imanes = pista.style.scrollSnapType;
    pista.style.scrollSnapType = 'none';
    let i = 0;
    let desde = origen;
    let inicio = null;
    const paso = (ahora) => {
      if (inicio === null) inicio = ahora;
      const { hasta, dura } = tramos[i];
      const t = Math.min(1, (ahora - inicio) / dura);
      pista.scrollLeft = desde + (hasta - desde) * suave(t);
      if (t < 1) { window.requestAnimationFrame(paso); return; }
      desde = hasta; inicio = null; i += 1;
      if (i < tramos.length) window.requestAnimationFrame(paso);
      else pista.style.scrollSnapType = imanes;
    };
    window.requestAnimationFrame(paso);
  };
  // Del 13 al 14 nov 2026 esto fue solo de escritorio, a la espera de ver en
  // el simulador cómo queda el dorso con el teclado abierto.
  // Desde el 14 nov 2026 (Carlos) la promesa del giro también vale para quien
  // tiene sesión: «tenemos que proteger la experiencia y que hacer clic en la
  // vitrina no abra la ficha, sino que cumpla la promesa del flip». Sin sesión
  // sigue siendo una sola forma, la recomendada con pase; con sesión, las
  // nueve: cualquier tarjeta cuya pregunta no se ha contestado gira antes de
  // enseñar la ficha.
  // En teléfono el recorrido en la tarjeta está encendido desde el 14 nov 2026
  // (Carlos: «en móviles seguimos con la arquitectura vieja, donde hacer clic
  // en la vitrina abre la ficha»). Se apaga con VITE_DORSO_MOVIL=0 al compilar
  // o, en desarrollo, desde el panel de ensayo; apagado, el teléfono abre el
  // portal como antes. Falta verlo con el teclado abierto en un teléfono real.
  const dorsoEnTelefono =
    import.meta.env.VITE_DORSO_MOVIL !== '0' &&
    !(import.meta.env.DEV && safeGetItem('gatoencerrado:dev-dorso-movil') === '0');
  // El carril en dos tiempos (Carlos, 25–26 nov 2026; maqueta «Carril en dos
  // tiempos»). Tiempo 1: solo la recomendada tiene color; las otras ocho están
  // en blanco y negro, con el verso nítido en gris. El hover (escritorio) asoma
  // su pregunta y emborrona el verso; en teléfono la pregunta ya está. Tocar
  // una apagada no la voltea ni le da color: como una bola 8, la pregunta se
  // hunde y sube el aviso; después nace «Cambiar de forma…», de bisagra
  // en la costura entre la foto y el verso. Todo sigue en gris hasta tocarlo.
  // La carta del gato se queda volteada hasta entonces. Ese botón es el gran
  // revelado: el gato suelta su recomendación, su carta vuelve al frente y las
  // nueve se encienden en ola desde la elegida, iguales (tiempo 2); los
  // frentes quedan limpios —la pregunta ya solo vive en el dorso— y cualquier
  // tarjeta gira para contestarse ahí, también sin cuenta. Al contestar una
  // sin cuenta, las demás quedan en espera (sin cuenta, una sola forma).
  // (Carlos, 26 nov 2026.)
  const CURIOSIDAD_KEY = 'gatoencerrado:curiosidad-gano';
  // Retirados el 8 dic 2026 (Carlos: «ese copy de no siempre nos quedamos
  // con lo primero… ya no servía. Tenemos uno nuevo»): con Primer acto, el
  // aviso y el botón son los mismos que sin él (AVISO_SIN_PRIMER_ACTO y
  // BOTON_SIN_PRIMER_ACTO, abajo). Eran «No siempre nos quedamos con lo
  // primero, ¿cierto? Mirar es libre. Elegir es quedarse.» y «Cambiar de
  // forma…». La marca curiosidad-gano se sigue guardando para el registro.
  // Sin Primer acto y sin cuenta (D-81, Carlos, 6 dic 2026: «Abrimos el segundo
  // acto»; «que pueda escribir en la que elija»): las nueve empiezan apagadas,
  // con el mismo hover, y el aviso y el botón cambian, porque aquí no hay «lo
  // primero» ni forma que cambiar. Textos de Carlos (6 dic 2026, noche).
  // Su elección se guarda aparte de la de quien trae recomendación: si después
  // hace el Primer acto, la forma recomendada vuelve a ser la única con color.
  // Con el sorteo (Carlos, 8 dic 2026), quien llega sin Primer acto ya tiene
  // una forma encendida, la que le tocó; tocar otra es cambiarla, y el aviso y
  // el botón son siempre estos. Textos de Carlos (8 dic 2026, noche). «Antes
  // de empezar» es literal: se puede cambiar mientras no haya enviado nada; al
  // enviar, las demás quedan en espera. El botón dice «pregunta» a propósito
  // (Carlos): lo que se escoge es la pregunta madre que acaba de asomar, la
  // bisagra de D-72; el aviso nombra la forma. Antes (8 dic, tarde):
  // «Puedes cambiar cuando quieras. Elegir es habitar.» y «Elegir esta forma»;
  // (6 dic, noche): «No hace falta empezar por el principio. Mirar es libre.
  // Participar también.» y «Elegir mi forma…».
  const AVISO_SIN_PRIMER_ACTO = '¿Te llama esta forma? Elegir es habitar.';
  const BOTON_SIN_PRIMER_ACTO = 'Improvisa una respuesta…';
  // La recomendada, tocada en el carril parejo, tiene su propio aviso (Carlos,
  // 15 dic 2026: «tenemos que poner un copy distintivo porque no funciona que
  // sea igual que los demás […] el usuario puede darse cuenta que sí estamos
  // con él o con ella en su toma de decisiones»). Texto A, por confirmar.
  const AVISO_DE_LA_RECOMENDADA = 'La reconociste. Es la forma de tu Primer acto.';
  const ELIGIO_SIN_PRIMER_ACTO_KEY = 'gatoencerrado:eligio-sin-primer-acto';
  const sinPrimerActo = SEGUNDO_ACTO_SIN_PRIMER_ACTO && !isAuthenticated && !hasBienvenidaPass;
  // Sin cuenta, el recorrido de una forma a la vez vale con Primer acto y,
  // con D-81, también sin él.
  const recorreSinCuenta = hasBienvenidaPass || SEGUNDO_ACTO_SIN_PRIMER_ACTO;
  // El botón enciende solo la forma escogida (Carlos, 7 dic 2026: «Cámbialo
  // en los dos casos»). Antes encendía las nueve en ola; pero el botón dice
  // «Habitar la pregunta…» y «Cambiar de forma…», en singular, y el revelado de
  // todos los colores tiene su momento propio, más tarde: «Ver las otras
  // formas», con su ola y su vaivén (30 nov 2026). «Hay que valorar si
  // queremos que ese momento llegue más tarde o quemar ese cartucho desde la
  // primera forma que selecciona» (Carlos). Las otras siguen apagadas, con su
  // pregunta a la vista; la persona puede escoger otra mientras no haya
  // enviado nada, y al enviar las demás quedan en espera, como siempre.
  // Las dos marcas de antes se siguen guardando: las lee el registro de lo
  // que la persona traía antes de escribir (lib/antesDeEscribir.js).
  const FORMA_ELEGIDA_KEY = 'gatoencerrado:forma-elegida';
  const [formaElegidaId, setFormaElegidaId] = useState(() => {
    const guardada = safeGetItem(FORMA_ELEGIDA_KEY);
    return formats.some((f) => f.id === guardada) ? guardada : null;
  });
  const [avisoDeCuriosidadId, setAvisoDeCuriosidadId] = useState(null);
  // El doble momento de «Hilar mi memoria» (Carlos, 8 dic 2026: «hacer un
  // momento de 8-ball donde se explique qué vamos a abrir antes de hilar
  // memoria»; «el doble momento, no lo olvides»). La tarjeta enseña el
  // cuaderno de orilla a orilla, sin su pie; el primer toque trae, con la bola
  // 8, lo que se abre, y luego el botón, a la altura de la esfera grande, como
  // en el cuaderno. En el teléfono el botón llega un segundo después; en
  // escritorio, con el clic. Otro toque en la tarjeta lo vuelve a guardar.
  const [avisoDelCuadernoId, setAvisoDelCuadernoId] = useState(null);
  const AVISO_DEL_CUADERNO = 'Se abre #Miniversos: la constelación donde se hilan las formas que habitas. Ahí espera tu pregunta.';
  const claseDelCuaderno = (formatId) => (memoriaListaEnLaTarjeta(formatId)
    ? `vitrina-con-cuaderno${avisoDelCuadernoId === formatId ? ' vitrina-cuaderno-con-aviso' : ''}`
    : '');
  // Al deslizar la galería, el aviso se guarda.
  useEffect(() => { setAvisoDelCuadernoId(null); }, [mobileShowcaseIndex, showcaseCarouselIndex]);
  // En un teléfono chico (el SE), el primer toque en la tarjeta del cuaderno
  // la agranda como el giro agranda las demás (Carlos, 9 dic 2026: «El
  // mecanismo funcionaba con el giro, pero en estas no hay giro. Entonces
  // pensaba que el primer clic las haga grandes como el resto»).
  useEffect(() => {
    if (!llegadaCompleta || !avisoDelCuadernoId) return undefined;
    if (escalaDeLlegadaRef.current >= ESCALA_PARA_ESCRIBIR) return undefined;
    setLlegadaCompleta(false);
    acomodarTrasCrecerRef.current = true;
    return undefined;
  }, [llegadaCompleta, avisoDelCuadernoId]); // eslint-disable-line react-hooks/exhaustive-deps
  // «En escena» (Carlos, 9 dic 2026: «que el usuario pueda entender que
  // empezar a contestar de una forma es entrar en escena»): la forma empezada
  // que todavía no llega a Entre bambalinas. El mismo chip que el del
  // cuaderno, abajo a la derecha de la foto, con el punto que late.
  const formaEnEscena = (formatId) => {
    const portal = SHOWCASE_TO_PORTAL[formatId];
    if (!portal) return false;
    const p = readResonanceProgress(portal);
    return p.l1Done && !p.l3Done && !p.bitacoraDone;
  };
  const chipEnEscena = (formatId) => (formaEnEscena(formatId) && !memoriaListaEnLaTarjeta(formatId) ? (
    <span className="chip-del-momento chip-del-momento--en-escena chip-del-momento--en-la-foto" aria-hidden="true">
      <span className="chip-del-momento__punto" />
      En escena
    </span>
  ) : null);
  const [olaDeCuriosidad, setOlaDeCuriosidad] = useState(null);
  // Sin Primer acto, la forma que le tocó o que escogió va al centro de la
  // galería cada vez que llega (Carlos, 8 dic 2026: el sorteo).
  useEffect(() => {
    if (!sinPrimerActo || !formaElegidaId) return;
    const lugar = formats.findIndex((f) => f.id === formaElegidaId);
    if (lugar < 0) return;
    setMobileShowcaseIndex(lugar);
    setShowcaseCarouselIndex((lugar - 1 + formats.length) % formats.length);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const formaContestadaId = useMemo(
    () => formats.find((f) => SHOWCASE_TO_PORTAL[f.id] && readResonanceProgress(SHOWCASE_TO_PORTAL[f.id]).l1Done)?.id ?? null,
    [registroDeLaTarjetaTick, isAuthenticated, activeShowcase] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const dosTiempos = enCarril && (Boolean(recommendedShowcaseId) || sinPrimerActo) && !formaContestadaId;
  // En el carril parejo la recomendada es una más de las nueve.
  const vitrinaApagada = (formatId) => dosTiempos && (CARRIL_PAREJO || formatId !== recommendedShowcaseId) && formatId !== formaElegidaId;
  // Las vitrinas «En espera» se abren cuando la persona, ya en «Mientras
  // tanto…», toca «Ver las otras formas» (Carlos, 30 nov 2026, tarde: «que se
  // revelen y que estén habilitadas cuando y solo si el usuario hace clic en
  // Ver las otras formas»; antes, esa mañana, se abrían al encenderse «Hilar
  // mi memoria», y se distraía del cambio de copy). Si empieza otra forma, las
  // demás vuelven a esperar hasta que esa llegue al mismo punto («cuando esté
  // activa una forma, las demás tienen que volver a bloquearse», 29 nov).
  const formaEnCursoId = useMemo(
    () => formats.find((f) => {
      const portal = SHOWCASE_TO_PORTAL[f.id];
      if (!portal) return false;
      const { l1Done, bitacoraDone, record } = readResonanceProgress(portal);
      return l1Done && !bitacoraDone && !record.vecinas_abiertas;
    })?.id ?? null,
    [registroDeLaTarjetaTick, registroDeLaForma, isAuthenticated, activeShowcase] // eslint-disable-line react-hooks/exhaustive-deps
  );
  // La forma concluida nunca «espera»: dice que ya forma parte de la obra
  // aunque otra esté en curso (30 nov 2026, noche, revisión en teléfono).
  // La forma ya empezada tampoco (Carlos, 9 dic 2026: «mira cómo se puso el
  // bloqueo en la tarjeta que ya estaba entre bambalinas. Eso es un
  // descuido»): con otra forma en curso, la que ya hizo su pausa conserva su
  // cuaderno, su dorso y su regreso. Solo esperan las que no se han empezado.
  const formaYaEmpezada = (formatId) => {
    const portal = SHOWCASE_TO_PORTAL[formatId];
    if (!portal) return false;
    const { l1Done, bitacoraDone } = readResonanceProgress(portal);
    return l1Done && !bitacoraDone;
  };
  const vitrinaEnEspera = (formatId) =>
    enCarril && !isAuthenticated && recorreSinCuenta && Boolean(formaEnCursoId) && formatId !== formaEnCursoId && !formaCumplida(formatId) && !formaYaEmpezada(formatId);
  // La carta sola al volver del cuaderno (26 nov 2026) solo mientras las
  // vecinas están cerradas; abiertas, se vuelve con las nueve (Carlos, 30 nov
  // 2026: «Sí, hazlo así»). La marca guardada en la visita se quita en cuanto
  // las vecinas se abren, también al recargar.
  const vecinasCerradas = !isAuthenticated && recorreSinCuenta && Boolean(formaEnCursoId);
  useLayoutEffect(() => {
    if (!soloSuTarjetaId) return;
    if (!vecinasCerradas) {
      setSoloSuTarjetaId(null);
      try { window.sessionStorage.removeItem(SOLO_SU_TARJETA_KEY); } catch { /* sin almacenamiento */ }
      return;
    }
    // La que queda sola es siempre la forma en curso (30 nov 2026, noche):
    // la marca podía quedarse en la de la Memoria cuando otra forma empezaba
    // desde la ficha abierta por el cuaderno, y la galería se quedaba con una
    // sola tarjeta bloqueada «En espera», sin salida ni con recarga.
    if (soloSuTarjetaId !== formaEnCursoId) quedarSoloSuTarjeta(formaEnCursoId);
  }, [soloSuTarjetaId, vecinasCerradas, formaEnCursoId]); // eslint-disable-line react-hooks/exhaustive-deps
  const elegirLaForma = (formatId) => {
    // El gato suelta su recomendación: su carta vuelve al frente y ya no gira sola.
    giroSoloHechoRef.current = true;
    // En el carril parejo, escoger la recomendada no es «cambiar de forma»
    // (curiosidad-gano, que el registro lee como cambio_de_forma).
    if (sinPrimerActo) safeSetItem(ELIGIO_SIN_PRIMER_ACTO_KEY, '1');
    else if (!(CARRIL_PAREJO && formatId === recommendedShowcaseId)) safeSetItem(CURIOSIDAD_KEY, '1');
    setFormaElegidaId(formatId);
    safeSetItem(FORMA_ELEGIDA_KEY, formatId);
    setAvisoDeCuriosidadId(null);
    // «Habitar la pregunta…» voltea la tarjeta directo (Carlos, 12 dic 2026:
    // «quítalo y que voltee directo»): el botón ya es el compromiso con esa
    // forma, y el siguiente paso es escribir. Reemplaza lo del 7 dic, cuando la
    // escogida se quedaba de frente con su botón «Improvisa una respuesta»
    // («que se quede de frente y espere el clic… que esté muy claro el orden
    // donde seleccionar requiere algo»). Si había otra girada, se cierra (lo
    // escrito sin enviar se conserva). El giro espera a que la forma quede
    // escogida: de eso depende que la tarjeta tenga dorso.
    if (tarjetaGiradaId && tarjetaGiradaId !== formatId) setTarjetaGiradaId(null);
    setTarjetaConLoginId(null);
    voltearAlEscogerRef.current = formatId;
  };
  const voltearAlEscogerRef = useRef(null);
  useEffect(() => {
    const formatId = voltearAlEscogerRef.current;
    if (!formatId || formatId !== formaElegidaId) return;
    voltearAlEscogerRef.current = null;
    if (laTarjetaTieneDorso(formatId)) girarLaTarjeta(formatId);
  }, [formaElegidaId]); // eslint-disable-line react-hooks/exhaustive-deps
  // La ola sale de la tarjeta elegida hacia los dos lados del carril.
  const retrasoDeLaOla = (formatId) => {
    if (!olaDeCuriosidad) return '0s';
    const desde = formats.findIndex((f) => f.id === olaDeCuriosidad);
    const hasta = formats.findIndex((f) => f.id === formatId);
    const d = Math.abs(desde - hasta);
    return `${(0.15 + Math.min(d, formats.length - d) * 0.13).toFixed(2)}s`;
  };
  const laTarjetaLlevaElRecorrido = (formatId) => {
    if (isVitrinaCarouselViewport && !dorsoEnTelefono) return false;
    if (!VITRANA_QUESTION_BY_SHOWCASE[formatId] || !SHOWCASE_TO_PORTAL[formatId]) return false;
    if (isAuthenticated) return true;
    if (!recorreSinCuenta) return false;
    // Sin cuenta, con o sin Primer acto (D-81), una forma a la vez: la que está en curso. Cuando esa llega
    // a la caja de los tres días con el número o el recordatorio, las vecinas
    // se abren y cualquiera se contesta como la recomendada, sin cuenta
    // (Carlos, 30 nov 2026: «no se pida login en la tarjeta, sino que
    // permita contestarla»; la cuenta se pedirá después, en el cuaderno).
    // La que ya hizo su pausa sigue con su recorrido en la tarjeta (9 dic 2026).
    if (formaEnCursoId) return formatId === formaEnCursoId || formaYaEmpezada(formatId);
    // Desde el 15 dic 2026 (D-10: la segunda forma vuelve a pedir la cuenta),
    // otra forma se abre sin cuenta solo cuando la anterior terminó su regreso;
    // si no, la tarjeta gira al reverso con el login (laTarjetaPideCuenta).
    if (formaContestadaId) return !pideCuentaParaEmpezar(SHOWCASE_TO_PORTAL[formatId]);
    // Antes de contestar: la recomendada y, si la curiosidad ganó, las nueve.
    return formatId === recommendedShowcaseId || (dosTiempos && formatId === formaElegidaId);
  };
  // Otra forma sin cuenta, con una anterior sin terminar su regreso (D-10, nota
  // del 15 dic 2026): el toque gira la tarjeta al reverso con el login, en el
  // teléfono y en escritorio, con el aviso que nombra la forma en curso.
  const laTarjetaPideCuenta = (formatId) =>
    !isAuthenticated
    && recorreSinCuenta
    && Boolean(VITRANA_QUESTION_BY_SHOWCASE[formatId] && SHOWCASE_TO_PORTAL[formatId])
    && pideCuentaParaEmpezar(SHOWCASE_TO_PORTAL[formatId]);
  const pideIntuicionEnLaTarjeta = (formatId) =>
    laTarjetaLlevaElRecorrido(formatId) &&
    !readResonanceProgress(SHOWCASE_TO_PORTAL[formatId]).l1Done;
  // Ya contestó y la ficha todavía no se le revela: la tarjeta lleva el
  // tablero. Desde el 14 nov 2026 (Carlos) el recorrido no se va a la ficha al
  // abrir el artefacto: el artefacto se abre en su propia ventana, al salir se
  // vuelve a la tarjeta —En el foco, con el video del autor— y «Mientras
  // tanto» revela la ficha por primera vez. De ahí en adelante la tarjeta abre
  // la ficha. Por ahora solo La escritura hace el recorrido así; las demás
  // formas abren la ficha al entrar al artefacto, como antes.
  const ARTEFACTO_EN_VENTANA = new Set(['miniversoNovela']);
  const tableroEnLaTarjeta = (formatId) => {
    if (!laTarjetaLlevaElRecorrido(formatId)) return false;
    // Desde el 15 nov 2026 las nueve formas llevan su recorrido en la tarjeta,
    // en escritorio y en teléfono (Carlos: «necesito que me garantices que todo
    // va a quedar parejito»). Lo único que cambia de una a otra es el hueco del
    // artefacto.
    const progreso = readResonanceProgress(SHOWCASE_TO_PORTAL[formatId]);
    // La forma que va por la ficha como tablero (empezada desde el cuaderno)
    // no lleva el tablero en la tarjeta: la tarjeta abre la ficha (30 nov
    // 2026, noche; Carlos: «si veo el botón, me tiene que abrir la ficha»).
    if (progreso.record.metodo_en_la_ficha) return false;
    if (!progreso.l1Done || progreso.record.ficha_revelada || progreso.bitacoraDone) return false;
    // Si la pregunta ya volvió, el regreso se vive en la ficha, como siempre.
    const regreso = progreso.record.bitacora_available_at;
    if (regreso && new Date(regreso).getTime() <= Date.now()) return false;
    if (progreso.record.recorrido_en_tarjeta) return true;
    return (
      !progreso.record.l2_narrative_opened &&
      !progreso.record.l2_conv_done &&
      !progreso.experienceDone &&
      !progreso.l3Done
    );
  };
  // En la espera, con el número dejado o el recordatorio bajado, el frente de
  // la tarjeta dice «Hilar mi memoria» y abre la constelación; el dorso, con
  // el video del autor, sigue a un toque en la imagen (Carlos, 30 nov 2026:
  // «B»: una tarjeta volteada a la vez, como desde el 15 nov).
  // Con pase, toda forma que ya tiene recorrido enseña su botón al frente sin
  // tocarla, como la recomendada (Carlos, 30 nov 2026: su segunda forma no
  // tenía botón y el toque se iba directo al cuaderno).
  // Con cuenta también (Carlos, 1 dic 2026: «si el usuario ya hizo login y
  // entra por su cuenta, no se sabe en qué forma está»): la cuenta no cambia
  // el Segundo acto, y la bisagra dice dónde va la persona.
  const formaConRecorrido = (formatId) => {
    const portal = SHOWCASE_TO_PORTAL[formatId];
    // Sin cuenta, también sin Primer acto: la forma que eligió es suya (D-81).
    return Boolean(portal) && (hasBienvenidaPass || sinPrimerActo) && readResonanceProgress(portal).l1Done;
  };
  // La bisagra con cuenta (Carlos, 1 dic 2026): la forma en camino lleva el
  // botón de su momento, como sin cuenta; la terminada, no. Sin cuenta, como
  // siempre.
  const bisagraDeLaForma = (formatId) => !isAuthenticated || (formaConRecorrido(formatId) && !formaCumplida(formatId));
  // La forma terminada (regreso y Memoria contestados) ya no promete nada al
  // frente: dice que ya forma parte de la obra y no lleva botón (opción A,
  // Carlos, 28 nov 2026; La Réplica es el tercer acto, no se vuelve aquí).
  const formaCumplida = (formatId) => {
    const portal = SHOWCASE_TO_PORTAL[formatId];
    return Boolean(portal) && readResonanceProgress(portal).bitacoraDone;
  };
  const memoriaListaEnLaTarjeta = (formatId) => {
    const portal = SHOWCASE_TO_PORTAL[formatId];
    if (!portal || momentoDeLaForma(portal) !== 'espera') return false;
    const r = readResonanceProgress(portal).record;
    return Boolean(r.bitacora_consented || r.souvenir_delivered_at || readGlobalConsent());
  };
  const rotuloDeLaVitrina = (formatId) => {
    if (pideIntuicionEnLaTarjeta(formatId)) return VITRINA_IMPROVISA_LABEL;
    // «La obra sigue en ti» pasa del recuadro del cuaderno a la tarjeta, en
    // vez de «Hilar mi memoria» (Carlos, 9 dic 2026, con DevTools): responde a
    // «Hacer una pausa»; el aviso de arriba ya dice que se abre la Memoria.
    if (memoriaListaEnLaTarjeta(formatId)) return 'La obra sigue en ti';
    if (tableroEnLaTarjeta(formatId)) return VITRINA_SIGUE_LABEL;
    return ROTULO_DEL_MOMENTO[momentoDeLaForma(SHOWCASE_TO_PORTAL[formatId])] ?? VITRINA_TU_FORMA_LABEL;
  };
  const laTarjetaTieneDorso = (formatId) => pideIntuicionEnLaTarjeta(formatId) || tableroEnLaTarjeta(formatId);
  // El botón del Segundo acto en teléfono es dinámico (Carlos, 27 nov 2026):
  // con una forma ya en camino lleva el nombre de su momento —el mismo de la
  // tarjeta— y abre directo lo que promete, sin pasar por el carril. Sin forma
  // en camino sigue «Forma parte del tuyo», que baja a las nueve.
  // La forma terminada ya no es dueña del puente (30 nov 2026): no hay nada
  // que hacer con ella en el segundo acto; el puente vuelve a ser el gran
  // revelado del carril.
  const formaDelBotonDelCarril = () => {
    // Con una forma en curso, el puente es suyo (30 nov 2026, noche): si lo
    // tomaba la que está «Entre bambalinas», el botón decía «Hilar mi
    // memoria» y no hacía nada, porque esa tarjeta espera a que la otra
    // termine.
    if (formaEnCursoId) return formaEnCursoId;
    for (const momento of ['regreso', 'espera']) {
      const forma = formats.find((f) => momentoDeLaForma(SHOWCASE_TO_PORTAL[f.id]) === momento);
      if (forma) return forma.id;
    }
    if (recommendedShowcaseId && tableroEnLaTarjeta(recommendedShowcaseId)) return recommendedShowcaseId;
    return null;
  };
  // Las tres esferas en juego: la primera vez que llega con su boleto, sin otra
  // forma en curso (el botón dice «Forma parte del tuyo») y con la del boleto
  // como recomendada. Después de escoger siguen a la vista hasta que la persona
  // toca el botón; si la franja se va y vuelve, regresa la esfera de hoy.
  const tresEsferasEnJuego = Boolean(
    llegaConBoleto && !tresEsferasYaHechas && !tresEsferasCerradasRef.current &&
    !formaDelBotonDelCarril() && recommendedShowcaseId === llegaConBoleto &&
    PORTAL_EMBLEM_URL[SHOWCASE_TO_PORTAL[llegaConBoleto]]
  );
  // El sorteo en juego: sin Primer acto, sin forma sorteada ni escogida al
  // llegar, sin forma contestada ni en curso. Como las tres esferas, sigue a la
  // vista después de resolverse, hasta el botón.
  const sorteoEnJuego = Boolean(
    !SORTEO_EN_ESPERA && sinPrimerActo && enCarril && !sinSorteoPendiente && !tresEsferasCerradasRef.current &&
    !formaContestadaId && !formaEnCursoId && !formaDelBotonDelCarril() && formaPorSortear
  );
  tresEsferasEnJuegoRef.current = tresEsferasEnJuego || sorteoEnJuego;
  // Lo que salió queda como la forma de la persona (encendida, con su emblema
  // y su botón, sin girar sola), y va al centro de la galería. No cuenta como
  // escogida: «Habitar la pregunta…» es lo que marca que escogió (eligio-sin-
  // primer-acto), y lo que salió se guarda aparte para el registro de D-81.
  const alResolverElSorteo = ({ escogida }) => {
    setTresEsferasResueltas(true);
    safeSetItem(FORMA_SORTEADA_KEY, escogida);
    safeSetItem(FORMA_ELEGIDA_KEY, escogida);
    setFormaElegidaId(escogida);
    const lugar = formats.findIndex((f) => f.id === escogida);
    if (lugar >= 0) {
      setMobileShowcaseIndex(lugar);
      setShowcaseCarouselIndex((lugar - 1 + formats.length) % formats.length);
    }
  };
  // La música del Segundo acto espera mientras las tres esferas están en juego
  // (Carlos, 3 dic 2026: «después de hacer clic en el CTA») y la suelta el
  // botón, en el mismo toque. Espera desde que se lee el aviso del boleto
  // (sessionStorage), aunque el estado aún no llegue, para que la sección no la
  // arranque antes; se suelta sola solo si ya se sabe que el juego no aparece.
  // Sin limpieza al desmontar: en desarrollo React desmonta y vuelve a montar,
  // y la soltaría antes de tiempo.
  useEffect(() => {
    let llegaAhora = llegaConBoleto;
    if (!llegaAhora) {
      try { llegaAhora = window.sessionStorage.getItem(LLEGA_CON_BOLETO_KEY); } catch { llegaAhora = null; }
    }
    const pendiente = Boolean(llegaAhora) && !tresEsferasYaHechas && !tresEsferasCerradasRef.current && !carrilRevelado;
    const yaSeSabe = Boolean(llegaConBoleto) && Boolean(recommendedShowcaseId);
    if ((pendiente && (!yaSeSabe || tresEsferasEnJuego)) || (sorteoEnJuego && !carrilRevelado)) esperarLasTresEsferas();
    else soltarMusicaTrasLasTresEsferas();
  }, [llegaConBoleto, recommendedShowcaseId, tresEsferasEnJuego, sorteoEnJuego, carrilRevelado]); // eslint-disable-line react-hooks/exhaustive-deps
  // Destapar la pregunta en la ficha también es primer contacto (Carlos, 15
  // dic 2026: «o cuando se hace clic para leer su pregunta»).
  const alDestaparLaPregunta = () => {
    setHeartBounceKey((k) => k + 1);
    soltarMusicaAlPrimerContacto();
  };
  const girarLaTarjeta = (formatId, { sola = false } = {}) => {
    if (tarjetaGirandoId || tarjetaGiradaId === formatId) return;
    // La tarjeta sin aviso enseña la pregunta madre al voltear: ese toque es
    // el primer contacto y suelta la música (Carlos, 15 dic 2026). El dorso
    // con el tablero ya no la enseña, y el giro que la recomendada hace sola
    // no es un toque.
    if (!sola && !tableroEnLaTarjeta(formatId)) soltarMusicaAlPrimerContacto();
    // Con otra tarjeta girada, el toque ya no se ignora: la abierta se cierra
    // y gira la nueva (Carlos, 15 nov 2026: «que gire la nueva y cierre la
    // girada»). Lo escrito sin enviar en la que se cierra se conserva (ver
    // DorsoPrimeraIntuicion).
    if (tarjetaGiradaId) setTarjetaGiradaId(null);
    // Al volver a la recomendada, la otra que estuviera encendida se apaga.
    setAvisoDeCuriosidadId(null);
    setTarjetaConLoginId(null);
    setDesktopVitranaRevealId(null);
    setMobileVitranaRevealId(null);
    setTarjetaGirandoId(formatId);
    window.setTimeout(() => {
      setTarjetaGiradaId(formatId);
      setTarjetaGirandoId(null);
    }, 340);
  };
  // El login en el dorso de una tarjeta bloqueada, en escritorio (Carlos,
  // 14 nov 2026: «en lugar de que aparezca el overlay, se hiciera un flip en la
  // tarjeta bloqueada y ahí apareciera una versión de login también con su
  // tigre»). Al entrar, la misma tarjeta pasa a su pregunta: la promesa del
  // giro se cumple también para quien inicia sesión desde otra forma.
  const GIRAR_AL_VOLVER_KEY = 'gatoencerrado:girar-al-volver';
  const [tarjetaConLoginId, setTarjetaConLoginId] = useState(null);
  const girarAlLogin = (formatId) => {
    if (tarjetaGirandoId || tarjetaConLoginId === formatId) return;
    setTarjetaGiradaId(null);
    setTarjetaGirandoId(formatId);
    window.setTimeout(() => {
      setTarjetaConLoginId(formatId);
      setTarjetaGirandoId(null);
    }, 340);
  };
  // Otra vitrina encendida, o ninguna: el dorso de login se cierra.
  useEffect(() => {
    // En el carril el reverso de login se abre con el toque, sin vitrina
    // revelada (15 dic 2026): ahí solo lo cierra otra vitrina encendida.
    if (!tarjetaConLoginId) return;
    if (enCarril ? (desktopVitranaRevealId && desktopVitranaRevealId !== tarjetaConLoginId) : desktopVitranaRevealId !== tarjetaConLoginId) setTarjetaConLoginId(null);
  }, [desktopVitranaRevealId, tarjetaConLoginId, enCarril]);
  // La ficha de otra forma, sin cuenta y con una anterior sin terminar su
  // regreso (D-10, nota del 15 dic 2026; maqueta «La segunda forma», versión 4):
  // el recuadro dice el aviso y pide la cuenta ahí mismo, y el bloque de la
  // forma cede su lugar al tigre. Mirar la ficha sigue libre.
  const portalDeLaFicha = activeShowcase && VITRANA_QUESTION_BY_SHOWCASE[activeShowcase] ? SHOWCASE_TO_PORTAL[activeShowcase] : null;
  const formaQueFrenaLaFicha = useMemo(
    () => (!isAuthenticated && portalDeLaFicha && pideCuentaParaEmpezar(portalDeLaFicha) ? formaSinTerminar(portalDeLaFicha) : null),
    [isAuthenticated, portalDeLaFicha, activePortalL1Done, registroDeLaTarjetaTick, registroDeLaForma], // eslint-disable-line react-hooks/exhaustive-deps
  );
  // La ficha se lee entera; el tigre y el formulario llegan solo cuando la
  // persona escoge «Iniciar sesión» (Carlos, 15 dic 2026: «Yo quiero que el
  // usuario pueda leer qué es el miniverso, tener la información allí y que
  // se despliegue el salvaguardas una vez que escoja iniciar sesión. De lo
  // contrario, hay que dejarlo libre de leer todo»). Otra ficha empieza leída.
  const [fichaEnLogin, setFichaEnLogin] = useState(false);
  useEffect(() => { setFichaEnLogin(false); }, [activeShowcase]);
  const tigreEnLaFicha = Boolean(formaQueFrenaLaFicha) && fichaEnLogin;
  const recuadroDeLaCuenta = formaQueFrenaLaFicha ? (
    <RecuadroDeLaCuenta
      key={`cuenta-${activeShowcase}`}
      formaEnCurso={formaQueFrenaLaFicha.form}
      abierto={fichaEnLogin}
      onAbrir={() => setFichaEnLogin(true)}
      // Con Google o Apple la página se va y vuelve: regresa a la tarjeta de
      // esta forma, que ya con cuenta gira a su pregunta.
      onAntesDeSalir={() => {
        try { window.sessionStorage.setItem(GIRAR_AL_VOLVER_KEY, activeShowcase); } catch { /* sin almacenamiento */ }
      }}
    />
  ) : null;
  // Entró con el código del correo, sin salir de la página: la tarjeta deja el
  // login y enseña su pregunta.
  useEffect(() => {
    if (!isAuthenticated || !tarjetaConLoginId) return;
    const formatId = tarjetaConLoginId;
    setTarjetaConLoginId(null);
    setDesktopVitranaRevealId(null);
    if (laTarjetaTieneDorso(formatId)) setTarjetaGiradaId(formatId);
  }, [isAuthenticated, tarjetaConLoginId]); // eslint-disable-line react-hooks/exhaustive-deps
  // Entró con Google o Apple: la página se fue y volvió. Si dejó dicho a qué
  // tarjeta iba, se le lleva a ella y se gira.
  useEffect(() => {
    if (!isAuthenticated) return;
    let pendiente = null;
    try {
      pendiente = window.sessionStorage.getItem(GIRAR_AL_VOLVER_KEY);
      if (pendiente) window.sessionStorage.removeItem(GIRAR_AL_VOLVER_KEY);
    } catch { /* sin almacenamiento */ }
    if (pendiente && showcaseDefinitions[pendiente]) saltarALaTarjeta(pendiente);
  }, [isAuthenticated]); // eslint-disable-line react-hooks/exhaustive-deps
  // Quien vuelve a los tres días o más: la tarjeta abre la ficha con el
  // regreso ya en escena (Carlos, 15 nov 2026: «lo mejor sería que la vitrina
  // ya abriera la ficha mostrando ese momento. O sea, ahorrarnos el paso»).
  // Antes había que abrir la ficha y luego tocar «Sigue donde quedaste».
  const ABRIR_METODO_POR_PORTAL = {
    obra: setIsDramaResonanceOpen,
    literatura: setIsLiteraturaResonanceOpen,
    artesanias: setIsArtesaniasResonanceOpen,
    grafico: setIsGraficosResonanceOpen,
    cine: setIsCineResonanceOpen,
    sonoridades: setIsSonoroResonanceOpen,
    movimiento: setIsMovimientoResonanceOpen,
    juegos: setIsJuegosResonanceOpen,
    oraculo: setIsOraculoResonanceOpen,
  };
  const [regresoPendienteId, setRegresoPendienteId] = useState(null);
  useEffect(() => {
    if (!regresoPendienteId) return undefined;
    if (activeShowcase === regresoPendienteId && showcaseOpenTransition.phase === 'idle') {
      ABRIR_METODO_POR_PORTAL[SHOWCASE_TO_PORTAL[regresoPendienteId]]?.(true);
      setRegresoPendienteId(null);
      return undefined;
    }
    // Si la ficha no llegó a abrirse (tarjeta bloqueada, teléfono), se olvida.
    const olvido = window.setTimeout(() => setRegresoPendienteId(null), 5000);
    return () => window.clearTimeout(olvido);
  }, [regresoPendienteId, activeShowcase, showcaseOpenTransition.phase]); // eslint-disable-line react-hooks/exhaustive-deps
  const entrarPorLaTarjeta = (formatId, { directo = false } = {}) => {
    // En espera: no se abre.
    if (vitrinaEnEspera(formatId)) return;
    // Tiempo 1: el toque en una apagada enciende el aviso; otro toque lo apaga.
    if (vitrinaApagada(formatId)) {
      if (avisoDeCuriosidadId === formatId) {
        setAvisoDeCuriosidadId(null);
        return;
      }
      setAvisoDeCuriosidadId(formatId);
      // El aviso revela la pregunta madre: primer contacto, la música entra.
      soltarMusicaAlPrimerContacto();
      if (!isAuthenticated) {
        registrarVitrinaBloqueada(formatId, {
          recomendada: recommendedShowcaseId,
          pantalla: isVitrinaCarouselViewport ? 'movil' : 'escritorio',
        });
      }
      return;
    }
    // El día del regreso, «Termina la escena» lleva al vestíbulo sideral y
    // ahí aparece el gato en la cabina (Carlos, 26 nov 2026).
    if (elRegresoYaVolvio(formatId)) {
      irALaMemoriaDesdeLaTarjeta(formatId);
      return;
    }
    // «Hilar mi memoria» al frente (30 nov 2026): a la constelación. Desde el
    // 8 dic, en dos tiempos: el toque en la tarjeta trae el aviso; el botón entra.
    if (memoriaListaEnLaTarjeta(formatId)) {
      if (!directo) {
        setAvisoDelCuadernoId((previo) => (previo === formatId ? null : formatId));
        return;
      }
      setAvisoDelCuadernoId(null);
      irALaMemoriaDesdeLaTarjeta(formatId);
      return;
    }
    // La escena cumplida abre su cuaderno, no la ficha (Carlos, 2 dic 2026:
    // «que el usuario sepa que después de completar una escena hacerle clic
    // va a abrir el cuaderno y no la ficha»). Primero en el teléfono; esa
    // noche, también en escritorio: la ficha se revela solo a través de la
    // constelación, y por eso existe la animación de la esfera.
    if (formaCumplida(formatId)) {
      irALaMemoriaDesdeLaTarjeta(formatId);
      return;
    }
    // Lo mismo «Entre bambalinas» cuando la tarjeta ya no tiene revés: antes
    // abría la ficha. El bloque de la espera del cuaderno pide el número o
    // da el recordatorio.
    if (!laTarjetaTieneDorso(formatId) && momentoDeLaForma(SHOWCASE_TO_PORTAL[formatId]) === 'espera') {
      irALaMemoriaDesdeLaTarjeta(formatId);
      return;
    }
    // Otra forma que pide la cuenta: gira al reverso con el login.
    if (laTarjetaPideCuenta(formatId)) {
      girarAlLogin(formatId);
      return;
    }
    if (!laTarjetaTieneDorso(formatId)) {
      handleFormatClick(formatId);
      return;
    }
    girarLaTarjeta(formatId);
  };
  // El mazo en la galería, o la tarjeta que en este momento se vuelve cabina.
  // El toque en el mazo con una escena por cerrar abre lo que ya existía: el
  // gato en la cabina en grande, las preguntas, el pozo y la réplica.
  const piezaDelMazo = (f, copia) => {
    const tarjetaForma = copia === 1 ? f.id : undefined;
    if (f.__seVuelveCabina) return <TarjetaQueSeVuelveCabina imagen={f.image} tarjetaForma={tarjetaForma} />;
    const primeraPorCerrar = cartasDelMazo.find((c) => !c.cerrada)?.id ?? null;
    // Con una sola forma por cerrar, el hover enciende su pregunta en la
    // pantallita del mueble (Carlos, 10 dic 2026: «ponla de vuelta para una
    // sola forma»): la que contestó, tal como se mostró (D-67), o la vigente.
    const unaSolaPorCerrar = cartasDelMazo.filter((c) => !c.cerrada).length === 1;
    const preguntaDeLaUnica = unaSolaPorCerrar && primeraPorCerrar
      ? (readResonanceProgress(SHOWCASE_TO_PORTAL[primeraPorCerrar]).record.l1_question || VITRANA_QUESTION_BY_SHOWCASE[primeraPorCerrar] || null)
      : null;
    return (
      <MazoDeEscenas
        cartas={cartasDelMazo}
        activa={mazoActivo}
        pregunta={preguntaDeLaUnica}
        lado={ladoEnElMazo}
        tarjetaForma={tarjetaForma}
        onAparece={() => {
          centrarEnElCarril(carrilRef.current, MAZO_DEL_CARRIL, 'nuevo');
          centrarEnElCarril(carrilMovilRef.current, MAZO_DEL_CARRIL, 'nuevo');
        }}
        onAbrir={() => { if (primeraPorCerrar) irALaMemoriaDesdeLaTarjeta(primeraPorCerrar); }}
        onInsistir={() => {
          // A quien insiste en el mazo cerrado: un empujón y la página baja
          // sola al tercer acto (Carlos, 10 dic 2026).
          window.setTimeout(() => {
            document.getElementById('provoca')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 420);
        }}
      />
    );
  };
  // Ir a otra forma desde el libreto, o desde la recomendación del método, ya
  // no abre su ficha: lleva a su tarjeta en la galería y la gira, para empezar
  // de nuevo por la pregunta (Carlos, 14 nov 2026: «saltar hasta el segundo
  // acto y activar la animación del flip y empezar de nuevo»). Si esa forma ya
  // tiene la ficha revelada, se abre la ficha como siempre.
  const [saltoALaTarjetaId, setSaltoALaTarjetaId] = useState(null);
  useEffect(() => {
    if (enCarril && saltoALaTarjetaId) setCarrilRevelado(true);
  }, [enCarril, saltoALaTarjetaId]);
  const saltarALaTarjeta = (formatId) => {
    if (!laTarjetaTieneDorso(formatId)) {
      handleFormatClick(formatId);
      return;
    }
    handleCloseShowcase();
    setTarjetaGiradaId(null);
    const lugar = formats.findIndex((f) => f.id === formatId);
    if (lugar >= 0) setShowcaseCarouselIndex((lugar - 1 + formats.length) % formats.length);
    setSaltoALaTarjetaId(formatId);
  };
  useEffect(() => {
    if (!saltoALaTarjetaId || activeShowcase) return undefined;
    let giro = null;
    const llegada = window.setTimeout(() => {
      const tarjeta = [...document.querySelectorAll(`[data-tarjeta-forma="${saltoALaTarjetaId}"]`)]
        .find((el) => el.getBoundingClientRect().height > 0);
      tarjeta?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      giro = window.setTimeout(() => {
        girarLaTarjeta(saltoALaTarjetaId);
        setSaltoALaTarjetaId(null);
      }, 750);
    }, 400);
    return () => {
      window.clearTimeout(llegada);
      if (giro) window.clearTimeout(giro);
    };
  }, [saltoALaTarjetaId, activeShowcase]); // eslint-disable-line react-hooks/exhaustive-deps
  // Las tarjetas lejos de la vista no llevan sus desenfoques (Carlos, 2 dic
  // 2026: la app instalada «truena» al bajar de la cinta a la tarjeta; en el
  // teléfono, las nueve tarjetas montaban a la vez unas 45 capas de
  // desenfoque). Se miden contra el carril que las desliza, con medio ancho
  // de margen a cada lado: la que se ve y sus vecinas traen su vidrio. Las
  // que se montan con el carril fuera de la pantalla (el salto desde la
  // cinta) nacen sin él, y lo recuperan antes de verse.
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined' || typeof MutationObserver === 'undefined') return undefined;
    const raiz = transmediaSectionRef.current ?? document.body;
    // globalThis: en este archivo «Map» es el ícono de lucide-react.
    const vigias = new globalThis.Map();
    const yaVistas = new WeakSet();
    const marcar = (entradas) => {
      entradas.forEach((e) => {
        if (e.isIntersecting) e.target.removeAttribute('data-lejos');
        else e.target.setAttribute('data-lejos', '');
      });
    };
    let cuadro = 0;
    const revisar = () => {
      cuadro = 0;
      const pistas = new Set(raiz.querySelectorAll('.carril-de-vitrinas'));
      vigias.forEach((io, pista) => {
        if (!pistas.has(pista)) { io.disconnect(); vigias.delete(pista); }
      });
      pistas.forEach((pista) => {
        let io = vigias.get(pista);
        if (!io) {
          io = new IntersectionObserver(marcar, { root: pista, rootMargin: '0px 50%' });
          vigias.set(pista, io);
        }
        const r = pista.getBoundingClientRect();
        const fueraDeLaPantalla = r.bottom < 0 || r.top > window.innerHeight;
        pista.querySelectorAll('.vitrina-pozo-glass').forEach((t) => {
          if (!yaVistas.has(t)) {
            yaVistas.add(t);
            if (fueraDeLaPantalla) t.setAttribute('data-lejos', '');
          }
          io.observe(t);
        });
      });
    };
    revisar();
    const mo = new MutationObserver(() => { if (!cuadro) cuadro = window.requestAnimationFrame(revisar); });
    mo.observe(raiz, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      if (cuadro) window.cancelAnimationFrame(cuadro);
      vigias.forEach((io) => io.disconnect());
    };
  }, []);
  // El umbral del regreso (Carlos, 21 nov 2026; lib/umbralDelRegreso.js):
  // quien pulsa el gato en la portada con algo pendiente llega aquí, a su
  // momento, por los caminos que la tarjeta ya tiene. Si la tarjeta lleva el
  // recorrido, se baja a ella y gira; si la pregunta volvió, la ficha abre el
  // regreso; si falta la réplica, la ficha abre por el revés, en la Memoria;
  // si ya pasó al acto final sin escribir, se baja a La Réplica.
  const [umbralDestino, setUmbralDestino] = useState(null);
  const umbralCaminosRef = useRef(null);
  umbralCaminosRef.current = { laTarjetaTieneDorso, saltarALaTarjeta, elRegresoYaVolvio, formaCumplida, handleFormatClick, irALaMemoriaDesdeLaTarjeta, enElTelefono: isVitrinaCarouselViewport };
  useEffect(() => {
    const tomar = () => {
      const destino = tomarElMomento();
      if (destino?.formatId && showcaseDefinitions[destino.formatId]) setUmbralDestino(destino);
    };
    tomar();
    window.addEventListener(UMBRAL_EVENTO, tomar);
    return () => window.removeEventListener(UMBRAL_EVENTO, tomar);
  }, []);
  useEffect(() => {
    if (!umbralDestino) return undefined;
    // El día del regreso, sin escalas: del gato de la cinta al vestíbulo
    // sideral y la cabina, como el enlace del aviso. Sin encender el hero a la
    // vista ni abrir la ficha (Carlos, 27 nov 2026: «la batalla campal que
    // existe antes de poder ver lo que se necesita ver»).
    if (umbralCaminosRef.current.elRegresoYaVolvio(umbralDestino.formatId)) {
      const { formatId } = umbralDestino;
      setUmbralDestino(null);
      umbralCaminosRef.current.irALaMemoriaDesdeLaTarjeta(formatId, { deGolpe: true });
      return undefined;
    }
    // Deja que el [#] termine su viaje al índice antes de moverse.
    const espera = window.setTimeout(() => {
      const { formatId, momento, destino } = umbralDestino;
      const caminos = umbralCaminosRef.current;
      setUmbralDestino(null);
      // En el teléfono, sin saltos desde la portada (Carlos, 2 dic 2026:
      // «quitar por lo menos en el teléfono estos saltos cuánticos desde el
      // hero»; la app instalada tronaba en este salto). El gato solo enciende
      // la escena: la tarjeta en curso espera al frente del carril, sin mover
      // la página, y la recomendada gira sola al llegar a la vista, como
      // siempre. El regreso sí abre su cuaderno (arriba): no recorre la página.
      if (caminos.enElTelefono) {
        const lugar = formats.findIndex((f) => f.id === formatId);
        if (lugar >= 0) setMobileShowcaseIndex(lugar);
        return;
      }
      if (destino === 'acto-final') {
        document.getElementById('provoca')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      // «La obra también te escucha» (la forma cumplida, sin réplica) abre su
      // cuaderno, no la ficha, igual que su vitrina (Carlos, 2 dic 2026,
      // noche). Ahí «Pasar al acto final» lleva a La Réplica.
      if (caminos.formaCumplida(formatId)) {
        caminos.irALaMemoriaDesdeLaTarjeta(formatId);
        return;
      }
      if (caminos.laTarjetaTieneDorso(formatId)) {
        caminos.saltarALaTarjeta(formatId);
        return;
      }
      if (momento === 'te-escucha') abrirMetodoAlLlegarRef.current = formatId;
      if (momento === 'te-escucha' || caminos.elRegresoYaVolvio(formatId)) setRegresoPendienteId(formatId);
      caminos.handleFormatClick(formatId);
    }, 950);
    return () => window.clearTimeout(espera);
  }, [umbralDestino]);
  // El giro que la tarjeta hace sola al llegar: espera a que la recomendada
  // esté a la vista, deja verla limpia un instante y la voltea una vez.
  // Entre bambalinas no gira sola: ya no hay nada que pedirle, y la tarjeta
  // llega de frente con su «Hilar mi memoria» (Carlos, 8 dic 2026: «que
  // lleguen las nueve»). El dorso sigue a un toque en la imagen.
  const pideLaRecomendada = !CARRIL_PAREJO && Boolean(recommendedShowcaseId)
    && laTarjetaTieneDorso(recommendedShowcaseId)
    && momentoDeLaForma(SHOWCASE_TO_PORTAL[recommendedShowcaseId]) !== 'espera';
  useEffect(() => {
    if (!pideLaRecomendada || dorsoCerrado || giroSoloHechoRef.current) return undefined;
    if (tarjetaGiradaId || tarjetaGirandoId || activeShowcase) return undefined;
    if (desktopVitranaRevealId || mobileVitranaRevealId) return undefined;
    let espera = null;
    const vigia = window.setInterval(() => {
      const aLaVista = [...document.querySelectorAll('[data-tarjeta-recomendada]')].some((el) => {
        const r = el.getBoundingClientRect();
        if (!r.height || !r.width) return false;
        const visible = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
        return visible / r.height >= 0.6;
      });
      if (!aLaVista || espera) return;
      // En la llegada completa de un teléfono chico la tarjeta no gira sola:
      // al girar, la galería crece y la descripción se va, y eso lo decide la
      // persona con su toque.
      if (llegadaCompletaRef.current && escalaDeLlegadaRef.current < ESCALA_PARA_ESCRIBIR) return;
      if (creceAlGirarRef.current) return;
      window.clearInterval(vigia);
      espera = window.setTimeout(() => {
        giroSoloHechoRef.current = true;
        girarLaTarjeta(recommendedShowcaseId, { sola: true });
      }, 900);
    }, 400);
    return () => {
      window.clearInterval(vigia);
      if (espera) window.clearTimeout(espera);
    };
  }, [pideLaRecomendada, dorsoCerrado, tarjetaGiradaId, tarjetaGirandoId, activeShowcase, desktopVitranaRevealId, mobileVitranaRevealId, recommendedShowcaseId]); // eslint-disable-line react-hooks/exhaustive-deps
  // Las vitrinas no compiten: si se enciende otra, el dorso se cierra.
  useEffect(() => {
    if ((desktopVitranaRevealId || mobileVitranaRevealId) && tarjetaGiradaId) setTarjetaGiradaId(null);
  }, [desktopVitranaRevealId, mobileVitranaRevealId, tarjetaGiradaId]);
  const enviarDesdeLaTarjeta = async (formatId, { nombre, respuesta, avisoCompletoALaVista = false }) => {
    await enviarPrimeraIntuicion({
      portal: SHOWCASE_TO_PORTAL[formatId],
      question: VITRANA_QUESTION_BY_SHOWCASE[formatId],
      nombre,
      respuesta,
      userId: user?.id ?? null,
      isDevAuth,
      superficie: 'tarjeta',
      avisoCompletoALaVista,
    });
    // En el teléfono la forma vive en su portal: se va allá, y el portal abre
    // el método al llegar (portalLaunchSource 'primera-intuicion').
    const portalRoute = resolvePortalRoute({
      formatId,
      mobileOnly: true,
      isMobileViewport: isVitrinaCarouselViewport,
    });
    // (Las formas cuyo artefacto ya se abre en su propia ventana se quedan en la
    // tarjeta también en teléfono: tablero, artefacto, En el foco y, con
    // «Mientras tanto», el portal.)
    // (15 nov 2026: ya ninguna se va al portal al contestar; las nueve se
    // quedan en la tarjeta.)
    void portalRoute;
    // La tarjeta se queda de dorso: ahora lleva el tablero.
    setRegistroDeLaTarjetaTick((n) => n + 1);
  };
  // «Habitar la forma» desde la tarjeta: aquí sí se cambia de nivel.
  const habitarDesdeLaTarjeta = (formatId) => {
    // El artefacto en su propia ventana, sin la ficha: la tarjeta se queda de
    // dorso debajo y ahí se vuelve al salir.
    if (ARTEFACTO_EN_VENTANA.has(formatId)) {
      marcarEscenaAbierta(SHOWCASE_TO_PORTAL[formatId]);
      marcarRecorridoEnLaTarjeta(SHOWCASE_TO_PORTAL[formatId]);
      setArtefactoDesdeLaTarjetaId(formatId);
      ABRIR_ARTEFACTO_POR_VITRINA[formatId]?.();
      return;
    }
    // Las demás formas: su artefacto —el gesto— todavía no existe. El recorrido
    // sigue sin él, por el mismo camino: la escena se da por pasada, marcada
    // «sin gesto», y la tarjeta enseña En el foco. Antes, aquí se abría la
    // ficha con lo que cada forma tuviera (el cómic, el corto, la RA, el
    // oráculo, la voz del drama) y el método se quedaba detenido en la segunda
    // escena; eso sigue estando en la ficha, a la que se llega después.
    marcarEscenaSinGesto(SHOWCASE_TO_PORTAL[formatId]);
    setRegistroDeLaTarjetaTick((n) => n + 1);
  };
  useEffect(() => {
    if (!artefactoPendienteId) return;
    if (activeShowcase !== artefactoPendienteId || showcaseOpenTransition.phase !== 'idle') return;
    ABRIR_ARTEFACTO_POR_VITRINA[artefactoPendienteId]?.();
    setArtefactoPendienteId(null);
  }, [artefactoPendienteId, activeShowcase, showcaseOpenTransition.phase]); // eslint-disable-line react-hooks/exhaustive-deps
  // Lo que los dos tiempos le ponen a cada tarjeta (index.css, «El carril en
  // dos tiempos»): la foto en blanco y negro encima de la de color, el vidrio
  // con la pregunta y el aviso, la bisagra, el velo del verso y la espera.
  // Textos del aviso y del botón: de Carlos (26 nov 2026); «En espera», de la
  // maqueta aprobada.
  // Las vecinas abiertas (30 nov 2026): con pase, ya contestó una forma y
  // ninguna está en curso. Las nueve a todo color, con su reflejo, parejas
  // (sin el destaque de la recomendada ni el atenuado de .carril-vecina);
  // la foto gris se funde con el retraso de la ola, como en el gran revelado
  // (Carlos: «junto con el color de todas se revela el efecto del reflejo, y
  // ahorita hay una desincronización»).
  const vecinasAbiertas = enCarril && !isAuthenticated && recorreSinCuenta && Boolean(formaContestadaId) && !formaEnCursoId;
  const curiosidadDeLaTarjeta = (format) => {
    const enEspera = vitrinaEnEspera(format.id);
    if (!dosTiempos && !enEspera && !vecinasAbiertas) return null;
    const apagada = vitrinaApagada(format.id);
    const conAviso = apagada && avisoDeCuriosidadId === format.id;
    // Un solo aviso y un solo botón, con o sin Primer acto (8 dic 2026).
    // Con una forma escogida, ella y la recomendada van con el frente limpio.
    const curiosa = (dosTiempos && Boolean(formaElegidaId) && (format.id === formaElegidaId || (!CARRIL_PAREJO && format.id === recommendedShowcaseId))) || vecinasAbiertas;
    const encendiendose = Boolean(olaDeCuriosidad) && olaDeCuriosidad !== format.id;
    return {
      clase: [
        'vitrina-dos-tiempos',
        // Sin Primer acto, en el teléfono, la pregunta llega con el toque (ver index.css).
        sinPrimerActo || CARRIL_PAREJO ? 'vitrina-al-toque' : '',
        apagada ? 'vitrina-apagada' : '',
        // Sin Primer acto, las nueve a todo color (ver index.css).
        apagada && (sinPrimerActo || CARRIL_PAREJO) ? 'vitrina-a-color' : '',
        conAviso ? 'vitrina-con-aviso' : '',
        enEspera ? 'vitrina-en-espera' : '',
        curiosa ? 'vitrina-curiosa' : '',
        encendiendose ? 'vitrina-encendiendose' : '',
        olaDeCuriosidad ? 'vitrina-sin-reflejo' : '',
      ].filter(Boolean).join(' '),
      estilo: { '--ola-retraso': retrasoDeLaOla(format.id) },
      sinDestaque: curiosa || enEspera,
      foto: (
        <>
          {format.image ? (
            <img
              src={format.image}
              alt=""
              aria-hidden="true"
              className="vitrina-curiosidad__gris showcase-parallax-media absolute inset-0 h-full w-full object-cover"
              loading="lazy"
              decoding="async"
            />
          ) : null}
          {dosTiempos ? (
            <div className="vitrina-curiosidad__capa" aria-hidden={conAviso ? undefined : 'true'}>
              <p className="vitrina-curiosidad__pregunta">
                <span className="vitrina-seed-question" style={{ fontSize: 'clamp(1.15rem, 3.5vw, 1.65rem)' }}>
                  {VITRANA_QUESTION_BY_SHOWCASE[format.id]}
                </span>
              </p>
              <p className="vitrina-curiosidad__aviso">{CARRIL_PAREJO && format.id === recommendedShowcaseId ? AVISO_DE_LA_RECOMENDADA : AVISO_SIN_PRIMER_ACTO}</p>
            </div>
          ) : null}
        </>
      ),
      bisagra: enEspera ? (
        <div className="vitrina-bisagra">
          <span className="vitrina-espera__chip">
            <Lock size={13} strokeWidth={2} aria-hidden="true" /> En espera de escena
          </span>
        </div>
      ) : dosTiempos ? (
        <div className="vitrina-bisagra">
          <span
            role="button"
            tabIndex={conAviso ? 0 : -1}
            aria-hidden={conAviso ? undefined : 'true'}
            className="vitrina-bisagra__boton"
            onClick={(e) => {
              e.stopPropagation();
              if (conAviso) elegirLaForma(format.id);
            }}
            onKeyDown={(e) => {
              if (!conAviso || (e.key !== 'Enter' && e.key !== ' ')) return;
              e.preventDefault();
              e.stopPropagation();
              elegirLaForma(format.id);
            }}
          >
            {BOTON_SIN_PRIMER_ACTO}
          </span>
        </div>
      ) : null,
      velo: <div aria-hidden="true" className="vitrina-curiosidad__velo" />,
    };
  };
  // En el carril, el botón de la recomendada («Improvisa una respuesta») va de
  // bisagra, con su estilo de siempre (Carlos, 26 nov 2026).
  // Desde el 30 nov 2026 también en las vecinas abiertas, que se contestan
  // como la recomendada (laTarjetaLlevaElRecorrido).
  // La forma escogida con el botón del aviso también lleva su botón de
  // siempre, y la única encendida (la escogida o la recomendada) lleva encima
  // el emblema de su forma en esfera, el mismo de la constelación (Carlos, 7
  // dic 2026, con maqueta: «ya no se alcanza a ver el CTA improvisa una
  // respuesta… el icono va a reforzar la familiarización con las formas»). El
  // emblema acompañaba al botón «Forma parte del tuyo», que en las ventanas
  // bajas ya no sale.
  const esLaEscogida = (formatId) => dosTiempos && Boolean(formaElegidaId) && formatId === formaElegidaId && !vitrinaEnEspera(formatId);
  const botonDeSiempreEnLaBisagra = (format, revelada) =>
    enCarril && (revelada || esLaEscogida(format.id)) && laTarjetaLlevaElRecorrido(format.id) && bisagraDeLaForma(format.id) && !formaCumplida(format.id) ? (
      <div className="vitrina-bisagra">
        {/* Sin el emblema en esfera sobre el botón (Carlos, 15 dic 2026: «ya no
            necesitamos poner el emblema»; en el iPhone salía como un círculo
            negro). Se queda en el código, apagado: EMBLEMA_EN_LA_BISAGRA. */}
        {EMBLEMA_EN_LA_BISAGRA && dosTiempos && PORTAL_EMBLEM_URL[SHOWCASE_TO_PORTAL[format.id]] ? (
          <span className="vitrina-bisagra__emblema" aria-hidden="true">
            <img src={PORTAL_EMBLEM_URL[SHOWCASE_TO_PORTAL[format.id]]} alt="" decoding="async" />
          </span>
        ) : null}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            entrarPorLaTarjeta(format.id, { directo: true });
          }}
          className="vitrina-bisagra__fija group inline-flex items-center gap-2 bisagra-canonica px-4 py-2 text-sm"
        >
          {rotuloDeLaVitrina(format.id)}
          <ArrowRight size={16} className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
        </button>
      </div>
    ) : null;
  // El cuaderno al frente también tiene su regreso (Carlos, 9 dic 2026: «aquí
  // falta poner el botón de regreso en la esquina superior derecha… el usuario
  // no hizo clic en hacer una pausa, simplemente volteó la tarjeta»). Vuelve
  // al dorso, donde espera «Hacer una pausa». Las vecinas siguen en espera
  // mientras tanto: así se nota lo que significa la pausa.
  const regresoDelCuaderno = (format, alTocar) =>
    laTarjetaTieneDorso(format.id) ? (
      <BotonDeRetorno
        etiqueta="Voltear la tarjeta"
        className="vitrina-cuaderno__retorno"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          alTocar?.();
          setAvisoDelCuadernoId(null);
          girarLaTarjeta(format.id);
        }}
      />
    ) : null;
  // El frente se queda debajo, invisible, solo para dar la medida: así el
  // dorso mide exactamente lo mismo, en teléfono y en escritorio.
  const renderDorsoDeLaTarjeta = (format, frente, className = '') => (
    <div key={`${format.id}-dorso`} className={`relative flex flex-col ${className}`}>
      <div aria-hidden="true" className="invisible pointer-events-none flex flex-1 flex-col [&>*]:flex-1">
        {frente}
      </div>
      <motion.div
        initial={{ rotateY: -90 }}
        animate={{ rotateY: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        style={{ transformPerspective: 1400 }}
        className="absolute inset-0"
      >
        <AnimatePresence mode="wait" initial={false}>
          {tableroEnLaTarjeta(format.id) ? (
            <motion.div
              key="tablero"
              className="h-full"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <TableroEnLaTarjeta
                key={registroDeLaTarjetaTick}
                portal={SHOWCASE_TO_PORTAL[format.id]}
                formaTitle={format.title}
                gradiente={MINIVERSO_TILE_GRADIENTS[format.id] ?? MINIVERSO_TILE_GRADIENTS.default}
                isDevAuth={isDevAuth}
                onHabitar={() => habitarDesdeLaTarjeta(format.id)}
                sinArtefacto={!ARTEFACTO_EN_VENTANA.has(format.id)}
                onMientrasTanto={() => revelarLaFicha(format.id)}
                onIrALaMemoria={() => irALaMemoriaDesdeLaTarjeta(format.id)}
                onVerLasOtrasFormas={() => asomarLasVecinas(format.id)}
                onHacerUnaPausa={() => hacerUnaPausa(format.id)}
                onRequireLogin={() => setShowMobilePortalLogin(true)}
              />
            </motion.div>
          ) : (
            <motion.div
              key="pregunta"
              className="h-full"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              <DorsoPrimeraIntuicion
                question={VITRANA_QUESTION_BY_SHOWCASE[format.id]}
                formaTitle={format.title}
                gradiente={MINIVERSO_TILE_GRADIENTS[format.id] ?? MINIVERSO_TILE_GRADIENTS.default}
                onEnviar={(datos) => enviarDesdeLaTarjeta(format.id, datos)}
              />
            </motion.div>
          )}
        </AnimatePresence>
        <BotonDeRetorno onClick={cerrarElDorso} />
      </motion.div>
    </div>
  );

  const renderDorsoDeLogin = (format, frente, className = '') => (
    <div key={`${format.id}-login`} className={`relative flex flex-col ${className}`}>
      <div aria-hidden="true" className="invisible pointer-events-none flex flex-1 flex-col [&>*]:flex-1">
        {frente}
      </div>
      <motion.div
        initial={{ rotateY: -90 }}
        animate={{ rotateY: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        style={{ transformPerspective: 1400 }}
        className="absolute inset-0"
      >
        <DorsoLogin
          formaTitle={format.title}
          {...(laTarjetaPideCuenta(format.id) ? {
            titulo: <>Otra forma,<br />con tu cuenta</>,
            frase: AVISO_DE_OTRA_FORMA.frase(formaSinTerminar(SHOWCASE_TO_PORTAL[format.id])?.form),
          } : {})}
          onAntesDeSalir={() => {
            try { window.sessionStorage.setItem(GIRAR_AL_VOLVER_KEY, format.id); } catch { /* sin almacenamiento */ }
          }}
        />
        <BotonDeRetorno onClick={() => setTarjetaConLoginId(null)} />
      </motion.div>
    </div>
  );

  const focusMetadataImageUrl = sanitizeExternalHttpUrl(focusAppMetadata?.imageUrl ?? null);
  const isCinematicShowcaseOpen = Boolean(activeDefinition);
  const isShowcaseOpenTransitionActive = showcaseOpenTransition.phase !== 'idle';
  const showcaseTransitionTargetId = showcaseOpenTransition.targetId;
  const safeAvailableGATokens = Number.isFinite(availableGATokens)
    ? Math.max(Math.trunc(Number(availableGATokens)), 0)
    : 0;
  const showcaseTokenLedger = useMemo(
    () =>
      formats.map((format) => {
        const reward = Number(baseEnergyByShowcase[format.id] ?? 0);
        const required = Number(SHOWCASE_REQUIRED_GAT[format.id] ?? 0);
        const claimed = Boolean(showcaseBoosts?.[format.id]);
        const canActivate = required <= 0 || safeAvailableGATokens >= required;
        return {
          id: format.id,
          title: format.title,
          reward,
          required,
          claimed,
          canActivate,
          statusLabel: required <= 0 ? 'Sin consumo directo' : canActivate ? 'Disponible' : 'Agotada',
        };
      }),
    [baseEnergyByShowcase, safeAvailableGATokens, showcaseBoosts]
  );
  const showcaseTokenLedgerById = useMemo(() => {
    const index = {};
    showcaseTokenLedger.forEach((entry) => {
      index[entry.id] = entry;
    });
    return index;
  }, [showcaseTokenLedger]);

  const { gatBalanceToast } = useGatBalanceToast(safeAvailableGATokens, hasSyncedOnce);

  useEffect(() => {
    if (hasHandledDeepLinkRef.current) return;
    const params = new URLSearchParams(location.search);
    const miniverse = params.get('miniverso');
    if (!miniverse || !showcaseDefinitions[miniverse]) return;
    hasHandledDeepLinkRef.current = true;

    if (typeof document !== 'undefined') {
      const anchor = document.querySelector('#transmedia');
      if (anchor) {
        const target = anchor.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: target, behavior: 'smooth' });
        window.setTimeout(() => openMiniverseById(miniverse), 350);
        return;
      }
    }
    openMiniverseById(miniverse);
  }, [location.search, openMiniverseById]);


  useBodyScrollLock({ isCinematicShowcaseOpen, isMiniverseShelved, handleCloseShowcase });

  const { transmediaSectionRef } = useTransmediaSectionAudio({ isSilvestrePlaying });

  const {
    currentVideo: sonoroFeaturedVideo,
    videoQueue: sonoroFeaturedVideoQueue,
    nextVideo: sonoroFeaturedNextVideo,
  } = useSonoroPreview({ fallbackVideoUrl: showcaseDefinitions?.miniversoSonoro?.videoUrl });

  // Desde el cuaderno, el nombre se revuelve cuando la esfera ya llegó a su
  // esquina: 0,35 s en encontrarla y 0,95 s de viaje (MemoriaSola).
  const dejarElPulsoALaVista = () => {
    setPulsoDeLaFicha(activeShowcase);
    // Que se vea entero: si quedó abajo, la ficha baja lo justo.
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
      const pulso = [...document.querySelectorAll('[data-ficha-del-miniverso] [data-pulse-reaction]')]
        .find((el) => el.getBoundingClientRect().height > 0);
      pulso?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }));
  };
  useEffect(() => { setPulsoDeLaFicha(null); }, [activeShowcase]);

  const previousActiveShowcaseRef = useRef(null);
  const activeParagraphs = useMemo(() => {
    if (!activeData?.post?.content) {
      return [];
    }
    return activeData.post.content.split(/\n{2,}/).map((chunk) => chunk.trim()).filter(Boolean);
  }, [activeData]);

  // Reset collaborator when activeDefinition changes (ora state reset is handled by useObraVoiceInteraction)
  useEffect(() => {
    setOpenCollaboratorId(null);
  }, [activeDefinition]);

  useEffect(() => {
    const previous = previousActiveShowcaseRef.current;
    if (previous && previous !== activeShowcase) {
      stopScopedMediaPlayback(true);
    }
    previousActiveShowcaseRef.current = activeShowcase;
  }, [activeShowcase, stopScopedMediaPlayback]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.gatoShowcaseOpen = activeShowcase ? 'true' : 'false';
    }
    window.dispatchEvent(
      new CustomEvent('gatoencerrado:showcase-visibility', {
        detail: {
          open: Boolean(activeShowcase),
          showcaseId: activeShowcase ?? null,
        },
      }),
    );
    return undefined;
  }, [activeShowcase]);

  useEffect(
    () => () => {
      stopScopedMediaPlayback(true);
      if (typeof document !== 'undefined') {
        delete document.documentElement.dataset.gatoShowcaseOpen;
      }
      if (typeof window === 'undefined') return;
      window.dispatchEvent(
        new CustomEvent('gatoencerrado:showcase-visibility', {
          detail: { open: false, showcaseId: null },
        }),
      );
    },
    [stopScopedMediaPlayback],
  );

  const renderCollaboratorsSection = useCallback(
    (collaborators, prefix = 'collab', bare = false, desktopEditorial = false) => {
      // En escritorio los cómplices pasaron a la tarjeta de la obra de origen
      // (ComplicesEnLaObra, 3 dic 2026); desde el 9 dic 2026 también en el
      // teléfono (una sola ficha). Este bloque queda para la página propia.
      if (!fichaEnSuPagina) return null;
      if (!Array.isArray(collaborators) || !collaborators.length) return null;
      const normalized = collaborators.map((collab, idx) => ({
        ...collab,
        _avatarId: collab.id ?? `${prefix}-${idx}`,
        _image: collab.image || '/images/placeholder-colaboradores.jpg',
      }));
      const selected = normalized.find((collab) => collab._avatarId === openCollaboratorId);
      const avatarsToShow = normalized.filter((collab) => collab._avatarId !== selected?._avatarId);
      const inner = (
        <>
          <div className="flex flex-col items-center gap-3" data-complices-de-la-ficha>
            <motion.div layout className="flex items-center gap-3 flex-wrap justify-center">
              {avatarsToShow.map((collab) => {
                const isActive = selected?._avatarId === collab._avatarId;
                return (
                  <motion.button
                    key={collab._avatarId}
                    type="button"
                    layout
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.96 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    onClick={() => { setOpenCollaboratorId(collab._avatarId); setIsArtesaniasDeviceInfoOpen(false); setIsDramaDeviceInfoOpen(false); setIsCineDeviceInfoOpen(false); setIsGraficosDeviceInfoOpen(false); setIsLiteraturaDeviceInfoOpen(false); setIsSonoridadesDeviceInfoOpen(false); }}
                    className={`${desktopEditorial ? 'h-16 w-16' : 'h-10 w-10'} rounded-full border ${
                      isActive ? 'border-purple-300/80 ring-2 ring-purple-400/50' : 'border-white/15'
                    } bg-white/5 overflow-hidden transition hover:border-purple-300/60 shadow-lg shadow-black/30`}
                    title={collab.name}
                  >
                    <img
                      src={collab._image}
                      alt={`Retrato de ${collab.name}`}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </motion.button>
                );
              })}
            </motion.div>
            {!desktopEditorial || !selected ? (
              <p className="text-xs uppercase tracking-[0.35em] text-purple-300 text-center">
                Cómplices
              </p>
            ) : null}
          </div>
          {selected ? (
            <div className="relative border border-white/10 rounded-2xl bg-black/20 p-4 flex flex-col md:h-[17rem] md:flex-row gap-4 items-center md:items-start text-center md:text-left">
              <img
                src={selected._image}
                alt={`Retrato de ${selected.name}`}
                className={`${desktopEditorial ? 'h-20 w-20' : 'h-24 w-24 md:h-18 md:w-18'} rounded-full object-cover border border-white/10 flex-shrink-0 shadow-lg shadow-black/30`}
                loading="lazy"
              />
              <div className="space-y-2 flex-1 min-w-0 text-center md:text-left md:h-full md:overflow-y-auto md:pr-1">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-2 md:gap-3">
                  <div className="space-y-1">
                    <p className="text-slate-100 font-semibold">{selected.name}</p>
                    {selected.role ? (
                      <p className="text-[11px] uppercase tracking-[0.3em] text-purple-300">
                        {selected.role}
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenCollaboratorId(null)}
                    className={desktopEditorial
                      ? 'absolute right-4 top-3 flex h-8 w-8 items-center justify-center text-xl leading-none text-slate-400 transition hover:text-white'
                      : 'text-xs uppercase tracking-[0.3em] text-slate-400 hover:text-white transition self-center md:self-start'}
                    aria-label="Cerrar ficha de colaborador"
                  >
                    {desktopEditorial ? '×' : 'Cerrar ✕'}
                  </button>
                </div>
                {selected.bio ? (
                  <p className="text-sm text-slate-200/90 leading-relaxed">{selected.bio}</p>
                ) : null}
              </div>
            </div>
          ) : null}
        </>
      );
      if (bare) return <div className={desktopEditorial ? 'space-y-4 py-1' : 'space-y-3'}>{inner}</div>;
      return (
        <div className="rounded-2xl border border-white/10 bg-black/30 px-5 py-5 space-y-4 md:space-y-3">
          {inner}
        </div>
      );
    },
    [openCollaboratorId, isVitrinaCarouselViewport]
  );

  useEffect(() => {
    if (activeShowcase !== 'copycats') {
      setOpenCollaboratorId(null);
    }
  }, [activeShowcase]);

  useEffect(() => {
    if (activeShowcase !== 'oraculo') {
      handleCloseOraculo();
    }
  }, [activeShowcase, handleCloseOraculo]);

  useEffect(() => {
    if (activeShowcase !== 'lataza') {
      handleCloseARExperience();
    }
  }, [activeShowcase, handleCloseARExperience]);

  useEffect(() => {
    if (!isMiniversoEditorialModalOpen) {
      return undefined;
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        handleCloseMiniversoEditorialModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMiniversoEditorialModalOpen, handleCloseMiniversoEditorialModal]);

  useEffect(() => {
    return () => {
      document.body.classList.remove('overflow-hidden');
    };
  }, []);

  const handleMovementAction = useCallback((action) => {
    if (!action) {
      return;
    }
    setMovementPendingAction(action);
  }, []);
  const handleCloseMovementActionOverlay = useCallback(() => {
    setMovementPendingAction(null);
  }, []);

  const handleOpenExperienceSite = useCallback(() => {
    if (typeof window === 'undefined') return;
    window.open('https://gatoencerrado.ai', '_blank', 'noopener,noreferrer');
  }, []);

  // El formulario viejo de propuestas se borró (Carlos, 12 nov 2026: «es de otra
  // arquitectura»). Quien quiere responder con un texto suyo o sumarse a una
  // convocatoria baja a la Salida; si viene a proponer un texto, la Salida lo sabe
  // y le muestra su ficha.
  const handleIrALaSalida = useCallback(
    (paraProponerDesde = null) => {
      handleCloseShowcase();
      if (paraProponerDesde) marcarLlegadaParaProponer(paraProponerDesde);
      window.setTimeout(abrirContacto, 120);
    },
    [handleCloseShowcase]
  );

  const renderCommunityBlock = useCallback(
    (
      showcaseId,
      {
        heading = 'Formas de habitar',
        ctaLabel = 'Improvisa una respuesta',
        emptyMessage = 'Aún no hay comentarios de la comunidad.',
        reactionProps = null,
        className = 'rounded-3xl border border-white/10 bg-black/30 p-6 space-y-5',
        commentsViewportClassName = 'max-h-[330px]',
        hideReaction = false,
      } = {}
    ) => {
      if (!showcaseId) return null;
      // const comments = publicContributions[showcaseId] ?? [];
      // const isLoading = publicContributionsLoading[showcaseId];
      // const error = publicContributionsError[showcaseId];

      return (
        <div className={className}>
          <p className="text-xs uppercase tracking-[0.35em] text-slate-400/70 mb-1">{heading}</p>
          <div className="form-surface px-6 py-8">
            {VITRANA_QUESTION_BY_SHOWCASE[showcaseId] ? (
              <p className="text-slate-800 text-base leading-relaxed italic text-center font-light">
                {VITRANA_QUESTION_BY_SHOWCASE[showcaseId]}
              </p>
            ) : (
              <p className="text-slate-400/60 text-sm text-center py-2">···</p>
            )}
          </div>
          {/* Listado de comentarios — temporalmente desactivado; pendiente de ubicar en Backstage
          <div className={`${commentsViewportClassName} form-surface relative overflow-y-auto px-3 py-3 pr-2`}>
            {isLoading ? (
              <p className="px-1 py-2 text-sm text-slate-600/85">Cargando comentarios…</p>
            ) : error ? (
              <p className="px-1 py-2 text-sm text-rose-700/85">{error}</p>
            ) : comments.length ? (
              <div className="space-y-2.5">
                {comments.map((comment) => (
                  <div
                    key={`${showcaseId}-${comment.id}`}
                    className="rounded-xl border border-indigo-200/70 bg-white/72 p-3 shadow-[0_6px_18px_rgba(80,120,255,0.08)]"
                  >
                    <p className="mb-1.5 text-[0.96rem] font-light leading-relaxed text-slate-800">
                      {comment.proposal}
                    </p>
                    <p className="text-[10px] uppercase tracking-[0.28em] text-slate-500/85">
                      {comment.name || 'Anónimo'}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="px-1 py-2 text-sm text-slate-600/85">{emptyMessage}</p>
            )}
          </div>
          <p className="mt-2 px-1 text-[10px] uppercase tracking-[0.24em] text-slate-500/85">
            Desliza para leer más voces
          </p>
          */}
          <div className="pt-4 mt-1 border-t border-white/10">
            <div className="mx-auto w-full max-w-md">
              <Button
                variant="outline"
                className="w-full rounded-full border border-purple-500/70 text-purple-100 shadow-[0_15px_45px_rgba(67,56,202,0.45)] hover:bg-purple-500/20 tracking-[0.25em] text-xs uppercase"
                onClick={() => handleIrALaSalida(showcaseId)}
              >
                {ctaLabel}
              </Button>
            </div>
          </div>
          {!hideReaction && reactionProps && activeShowcase === showcaseId ? (
            <ShowcaseReactionInline {...reactionProps} />
          ) : null}
        </div>
      );
    },
    [
      activeShowcase,
      getContributionCategoryForShowcase,
      getTopicForShowcase,
      handleReadingBadgeClick,
      handleIrALaSalida,
      isMobileViewport,
      latestBlogPostByShowcase,
      readingGlowDismissedByShowcase,
      readingTooltipForShowcase,
      publicContributions,
      publicContributionsError,
      publicContributionsLoading,
    ]
  );

  useEffect(() => {
    if (!activeShowcase) return;
    if (publicContributions[activeShowcase]) return;
    fetchPublicComments(activeShowcase);
  }, [activeShowcase, fetchPublicComments, publicContributions]);

const rendernotaAutoral = () => {
  // La ficha como tablero (30 nov 2026): donde estaba el verso, lo que falta.
  // En «Entre bambalinas», el bloque tiene el verso a sus espaldas: «Volver al
  // miniverso» lo gira (2 dic 2026, noche).
  if (metodo.activo && metodo.paso === 'bambalinas') {
    // La caja toma el color del verso que tiene a sus espaldas (10 dic 2026).
    const idDelVerso = activeDefinition?.id ?? activeShowcase;
    const coloresDelVerso = MINIVERSO_TILE_COLORS[idDelVerso] ?? MINIVERSO_TILE_COLORS.default;
    const degradadoDelVerso = MINIVERSO_TILE_GRADIENTS[idDelVerso] ?? MINIVERSO_TILE_GRADIENTS.default;
    return (
      <div className="ficha-volteo" data-volteando={volteandoAlMiniverso ? '' : undefined}>
        <div className="ficha-volteo__giro">
          <div
            className="ficha-volteo__cara"
            data-caja-en-el-recorrido
            style={{ '--verso-degradado': degradadoDelVerso, '--verso-borde': coloresDelVerso.border }}
          >
            {piezaDelFoco('caja')}
          </div>
          <div className="ficha-volteo__cara ficha-volteo__cara--atras" aria-hidden="true">{renderVersoFundacional()}</div>
        </div>
      </div>
    );
  }
  if (metodo.activo) return <LoQueFalta metodo={metodo} portal={SHOWCASE_TO_PORTAL[activeShowcase]} />;
  return renderVersoFundacional();
};
const renderVersoFundacional = () => {
  if (!activeDefinition?.notaAutoral) return null;

  const activeId = activeDefinition.id ?? activeShowcase;
  const tileColors = MINIVERSO_TILE_COLORS[activeId] ?? MINIVERSO_TILE_COLORS.default;
  const tileGradient = MINIVERSO_TILE_GRADIENTS[activeId] ?? MINIVERSO_TILE_GRADIENTS.default;
  const isTragedia = activeDefinition.type === 'tragedia';
  const effect = MINIVERSO_VERSE_EFFECTS[activeId] ?? MINIVERSO_VERSE_EFFECTS.default;

  return (
    <div className="relative flex flex-col gap-3" data-verso-de-la-ficha>
      <p className="text-xs uppercase tracking-[0.35em] text-slate-400/70">Verso fundacional</p>
      <MiniVersoCard
        title={activeDefinition.cartaTitle || 'Nota autoral'}
        verse={activeDefinition.notaAutoral}
        palette={{
          gradient: tileGradient,
          border: tileColors.border,
          text: tileColors.text,
          accent: tileColors.accent,
          background: tileColors.background,
        }}
        effect={effect}
        isTragedia={isTragedia}
      />
    </div>
  );
};

// Los chips de la forma van en la obra destacada, donde estaba «Incluye
// artefacto interactivo» (Carlos, 19 nov 2026: «hay que borrar el chip que
// dice incluye artefacto interactivo tanto de móviles como de escritorio. Y en
// su lugar dejar los chips»). Ya no van en el bloque «Al entrar en escena…».
const renderChipsDeLaForma = () => (activeDefinition?.chips ?? []).map((chip) => (
  <span
    key={chip}
    className={activeDefinition.chipClassName ?? 'rounded-full border border-white/20 bg-white/5 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-slate-100'}
    data-chip-de-la-forma
  >
    {chip}
  </span>
));

const renderDeviceInfoDesktop = (title = 'AL ENTRAR EN ESCENA…', accordionControl = null) => {
  if (!activeDefinition?.iaProfile) return null;
  // En la ficha el bloque se lee después de haber entrado en escena: con el
  // gesto registrado va en pasado y con su título (Carlos, 15 nov 2026).
  const enPasado = fichaEnPasado(SHOWCASE_TO_PORTAL[activeShowcase]);
  return (
    <div className="hidden lg:block" data-acordeon-de-la-ficha>
      <IAInsightCard
        {...activeDefinition.iaProfile}
        title={enPasado?.title ?? title}
        {...(enPasado ? { notes: enPasado.notes } : {})}
        compact
        isOpen={accordionControl?.isOpen}
        onToggle={accordionControl?.onToggle}
      />
    </div>
  );
};

// El librito, en la esquina de la obra destacada también en escritorio
// (Carlos, 15 nov 2026: «hay que poner el librito en el lugar que debe de
// estar en los escritorios también»). Antes iba junto al título de la ficha.
// Queda pendiente que cuente más de la obra: por qué es una forma.
const renderLibritoDeLaObra = () => (
  <div
    className="absolute right-4 top-4 z-20"
    data-librito-en-la-obra
    onClick={(e) => e.stopPropagation()}
  >
    <RelatedReadingTooltipButton
      slug={latestBlogPostByShowcase[activeShowcase]?.slug}
      authorLabel={latestBlogPostByShowcase[activeShowcase]?.author?.trim() || 'autor invitado'}
      thumbnailUrl={
        sanitizeExternalHttpUrl(latestBlogPostByShowcase[activeShowcase]?.featured_image_url) ||
        sanitizeExternalHttpUrl(latestBlogPostByShowcase[activeShowcase]?.cover_image) ||
        sanitizeExternalHttpUrl(latestBlogPostByShowcase[activeShowcase]?.image_url) ||
        sanitizeExternalHttpUrl(latestBlogPostByShowcase[activeShowcase]?.author_avatar_url) ||
        null
      }
      ariaLabel="El Camerino"
      tone="cyan"
      miniversoLabel={activeDefinition.label}
      onBeforeNavigate={handleCloseShowcase}
    />
  </div>
);

const renderDramaFeaturedWork = () => (
  <motion.div
    layout
    transition={{ duration: 0.35, ease: 'easeInOut' }}
    className="relative overflow-hidden rounded-2xl border border-white/10 bg-black/30"
  >
    {renderLibritoDeLaObra()}
    {/* Como el video de las otras obras de origen: espera al fin del viaje
        desde el cuaderno en pantallas angostas (10 dic 2026). */}
    {viajeALaFicha ? null : (
    <video
      ref={reproducirAlMontar}
      className="absolute inset-0 h-full w-full object-cover"
      src={OBRA_TRAILER_URL}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
    />
    )}
    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/10 via-black/30 to-black/90" />
    <div className="relative z-10 flex h-full min-h-[28rem] flex-col p-6">
      <div>
        <p className="mb-1 text-xs uppercase tracking-[0.35em] text-slate-300/75 [text-shadow:0_1px_10px_rgba(0,0,0,0.9)]">
          Obra de origen
        </p>
        <h4 className="font-display text-2xl text-slate-100 [text-shadow:0_1px_10px_rgba(0,0,0,0.9)]">
          Es un gato encerrado
        </h4>
      </div>
      <div aria-hidden="true" className="h-[11rem] sm:h-[13rem]" />
      <div className="mt-auto space-y-4">
        <p className="text-sm leading-relaxed text-slate-300/85">
          A través de una terapia no convencional, un paciente y su doctora exploran el poder de los sueños lúcidos
          para confrontar el miedo, la desconexión y la rabia reprimida.
        </p>
        <div className="flex flex-wrap gap-2">
          {renderChipsDeLaForma()}
        </div>
      </div>
    </div>
  </motion.div>
);


  const renderPostDetails = (emptyMessage = 'Pronto liberaremos la carta completa de este miniverso.') => {
    if (!activeDefinition?.slug) {
      return null;
    }

    if (activeData?.status === 'loading') {
      return <p className="text-slate-400 text-sm">Cargando la carta que acompaña a este miniverso…</p>;
    }

    if (activeData?.status === 'error') {
      return <p className="text-red-300 text-sm">{activeData.error}</p>;
    }

    if (activeData?.status === 'success' && activeData.post) {
      return (
        <>
          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-400 mb-4">
            {activeData.post.author ? (
              <span className="inline-flex items-center gap-2">
                <Feather size={16} />
                {activeData.post.author}
                {activeData.post.author_role ? (
                  <span className="text-slate-500">/ {activeData.post.author_role}</span>
                ) : null}
              </span>
            ) : null}
            {activeData.post.published_at ? (
              <span>
                {new Date(activeData.post.published_at).toLocaleDateString('es-ES', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </span>
            ) : null}
          </div>
          <h4 className="font-display text-2xl text-slate-100 mb-6">{activeData.post.title}</h4>
          <div className="space-y-5 text-slate-200 leading-relaxed font-light">
            {activeParagraphs.length === 0 ? (
              <p>Muy pronto abriremos el expediente completo de este miniverso. Gracias por tu curiosidad.</p>
            ) : (
              activeParagraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)
            )}
          </div>
        </>
      );
    }

    return <p className="text-slate-400 text-sm">{emptyMessage}</p>;
  };

  const renderShowcaseContent = () => {
    if (!activeDefinition) {
      return (
        <p className="text-slate-400 text-sm">
          Selecciona un miniverso para explorar su carta y materiales.
        </p>
      );
    }

  if (activeDefinition.type === 'object-webar') {
    const objectWebArVideoId = `${activeShowcase ?? 'object-webar'}-video`;
    const isTazaUnlimited = true;
    const remainingTazaGatokens = isTazaUnlimited ? Number.POSITIVE_INFINITY : Math.max(90 - tazaActivations * 30, 0);

      return (
        <div className="space-y-8">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div className="h-full space-y-6">
              {activeShowcase === 'lataza' && isTazaARActive && !isMobileARFullscreen ? (
    <div>
      {useLegacyTazaViewer ? (
        <div className="relative w-full min-h-[75vh] rounded-3xl overflow-hidden border border-white/10 bg-black/50">
          <iframe
            title="Visor AR Taza (estable)"
            src="/webar/taza/"
            className="absolute inset-0 w-full h-full"
            allow="camera; microphone; fullscreen; xr-spatial-tracking"
          />
        </div>
      ) : (
        <Suspense fallback={<div className="w-full min-h-[75vh] sm:min-h-[80vh] rounded-3xl border border-white/10 bg-black/50" />}>
          <ARExperience
            targetSrc="/webar/taza/taza.mind"
            phrases={activeDefinition.phrases}
            showScanGuide
            guideImageSrc="/webar/taza/taza-marker.jpg"
            guideLabel="Alinea la ilustración de la taza con el contorno. No necesita ser exacto."
            onExit={handleCloseARExperience}
            initialCameraReady
            onError={handleARError}
          />
        </Suspense>
      )}
    </div>
  ) : (
    (() => {
      const OBRA_CARD_COUNT = 2;
      const goToObraCard = (index) => {
        obraCardDirRef.current = index > obraCardIndex ? 1 : -1;
        setObraCardIndex(index);
      };
      const obraCardVariants = {
        enter: (dir) => ({ x: dir > 0 ? 64 : -64, opacity: 0 }),
        center: { x: 0, opacity: 1 },
        exit: (dir) => ({ x: dir > 0 ? -64 : 64, opacity: 0 }),
      };
      return (
        <div className="flex h-full flex-col gap-3">
          {/* Navegación */}
          <div className="flex items-center justify-between px-1">
            <p className="text-[10px] uppercase tracking-[0.35em] text-slate-500">
              Obras · {obraCardIndex + 1} / {OBRA_CARD_COUNT}
            </p>
            <div className="flex items-center gap-2">
              {Array.from({ length: OBRA_CARD_COUNT }).map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => goToObraCard(i)}
                  className={`h-1.5 rounded-full transition-all duration-200 ${i === obraCardIndex ? 'w-5 bg-amber-400/80' : 'w-1.5 bg-white/20 hover:bg-white/40'}`}
                  aria-label={`Obra ${i + 1}`}
                />
              ))}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => goToObraCard((obraCardIndex - 1 + OBRA_CARD_COUNT) % OBRA_CARD_COUNT)}
                className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-300 hover:bg-white/10 transition-colors"
                aria-label="Anterior"
              >←</button>
              <button
                type="button"
                onClick={() => goToObraCard((obraCardIndex + 1) % OBRA_CARD_COUNT)}
                className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-slate-300 hover:bg-white/10 transition-colors"
                aria-label="Siguiente"
              >→</button>
            </div>
          </div>

          {/* Ventana de cards */}
          <div className="min-h-0 flex-1 overflow-hidden">
            <AnimatePresence custom={obraCardDirRef.current} mode="wait">
              {obraCardIndex === 0 ? (
                <motion.div
                  key="card-gato"
                  layout
                  custom={obraCardDirRef.current}
                  variants={obraCardVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ default: { duration: 0.22, ease: 'easeInOut' }, layout: { duration: 0.35, ease: 'easeInOut' } }}
                  className="relative h-full overflow-hidden rounded-3xl border border-white/10 bg-slate-950"
                >
                  {renderLibritoDeLaObra()}
                  <img
                    src={MARIANA_GALLERY[0].url}
                    alt={MARIANA_GALLERY[0].caption}
                    className="absolute inset-0 h-full w-full object-cover"
                    loading="lazy"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/15 via-black/45 to-slate-950" />
                  <div className="relative z-10 flex h-full min-h-[28rem] flex-col p-6">
                    <div>
                      <p className="mb-1 text-xs uppercase tracking-[0.35em] text-slate-300/75 [text-shadow:0_1px_10px_rgba(0,0,0,0.9)]">Obra de origen</p>
                      <h4 className="font-display text-2xl text-white [text-shadow:0_1px_10px_rgba(0,0,0,0.9)]">Pulsa el gato</h4>
                    </div>
                    <div aria-hidden="true" className="h-[11rem] sm:h-[13rem]" />
                    <div className="mt-auto space-y-4">
                      <p className="text-sm text-slate-300/85 leading-relaxed">
                        Hay símbolos que sobreviven porque nunca terminan de significar una sola cosa. El # ha sido medida, número,tecla y código; en México también fue gato mucho antes de convertirse en una forma de conectar conversaciones por todo el mundo.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {renderChipsDeLaForma()}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="card-taza"
                  layout
                  custom={obraCardDirRef.current}
                  variants={obraCardVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ default: { duration: 0.22, ease: 'easeInOut' }, layout: { duration: 0.35, ease: 'easeInOut' } }}
                  className="relative h-full overflow-hidden rounded-3xl border border-white/10 bg-slate-950"
                >
                  {renderLibritoDeLaObra()}
                  {/\.mp4($|\?)/i.test(activeDefinition.image) ? (
                    <video
                      className="absolute inset-0 h-full w-full object-cover"
                      src={activeDefinition.image}
                      autoPlay
                      playsInline
                      muted
                      loop
                      controls={canUseInlinePlayback(objectWebArVideoId)}
                      poster={activeDefinition.imagePoster}
                    />
                  ) : (
                    <img
                      src={activeDefinition.image}
                      alt="Ilustración de La Taza"
                      className="absolute inset-0 h-full w-full object-cover"
                      loading="lazy"
                      decoding="async"
                    />
                  )}
                  {/* Fondo del video/imagen es blanco (no metraje oscuro como Obra/Cine) —
                      el degradado necesita ser más opaco para que el texto siga legible. */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/15 via-black/45 to-slate-950" />
                  <div className="relative z-10 flex h-full min-h-[28rem] flex-col p-6">
                    <div>
                      <p className="mb-1 text-xs uppercase tracking-[0.35em] text-slate-300/75 [text-shadow:0_1px_10px_rgba(0,0,0,0.9)]">Obra de origen</p>
                      <h4 className="font-display text-2xl text-white [text-shadow:0_1px_10px_rgba(0,0,0,0.9)]">La Taza</h4>
                    </div>
                    <div aria-hidden="true" className="h-[11rem] sm:h-[13rem]" />
                    <div className="mt-auto space-y-4">
                      {activeDefinition.note ? (
                        <p className="text-sm text-slate-300/85 uppercase tracking-[0.3em]">{activeDefinition.note}</p>
                      ) : null}
                      {activeDefinition.instructions ? (
                        <ul className="text-sm text-slate-300/90 space-y-1.5">
                          {activeDefinition.instructions.map((step, index) => (
                            <li key={index} className="flex items-start gap-2">
                              <span className="text-purple-300 mt-0.5">●</span>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      {activeShowcase === 'lataza' && LEGACY_TAZA_VIEWER_ENABLED ? (
                        <div className="flex flex-col gap-2">
                          <label className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-slate-400">
                            <input type="checkbox" className="accent-purple-400" checked={useLegacyTazaViewer} onChange={(e) => setUseLegacyTazaViewer(e.target.checked)} />
                            Usar visor estable (A‑Frame)
                          </label>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      );
    })()
  )}

            {activeDefinition.sentiments ? (
              <div className="rounded-2xl border border-white/10 p-6 bg-black/30">
                <p className="text-xs uppercase tracking-[0.4em] text-slate-400/70 mb-4">Sentimientos vinculados</p>
                <ul className="space-y-3 text-slate-300/80 text-sm leading-relaxed">
                  {activeDefinition.sentiments.map((item, index) => (
                    <li key={index}>• {item}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>

          <div className="flex flex-col gap-5">
            {rendernotaAutoral()}
            {renderCollaboratorsSection(
              activeDefinition.collaboratorsByCard
                ? activeDefinition.collaboratorsByCard[obraCardIndex]
                : activeDefinition.collaborators,
              activeShowcase ?? 'hdr',
              !isVitrinaCarouselViewport,
              !isVitrinaCarouselViewport
            )}
          </div>
        </div>
        </div>
      );
    }

    if (activeDefinition.type === 'audio-dream') {
    return (
      <div className="space-y-8">
        <div className="space-y-8">
          {/*
            Desactivado a propósito (2026-08-16): artefacto interactivo
            (MiniversoSonoroPreview) escondido en Desktop mientras se aplica
            el mismo tratamiento de "Obra destacada" + Cómplices que ya
            tienen el resto de los miniversos. Código intacto por si se
            retoma más adelante.

          <div className="rounded-3xl border border-white/10 bg-black/30 p-0 lg:p-6">
            <MiniversoSonoroPreview
              videoUrl={activeDefinition.videoUrl}
              videoTitle={activeDefinition.label}
              videoArtist="Residencia #GatoEncerrado"
              audioOptions={activeDefinition.musicOptions}
              poemOptions={activeDefinition.poems}
              showHeader
              showCTA
              onEnterExperience={handleSonoroEnter}
              isSpent={sonoroSpent}
              coinBlast={showSonoroCoins}
              costLabel="130 gatokens"
            />
          </div>
          */}

          <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div className="h-full space-y-6">
              <motion.div
                layout
                transition={{ duration: 0.35, ease: 'easeInOut' }}
                className="relative min-h-[30rem] h-full overflow-hidden rounded-3xl border border-white/10"
              >
                {renderLibritoDeLaObra()}
                <video
                  key={sonoroFeaturedVideo?.id || sonoroFeaturedVideo?.url_video || activeDefinition.videoUrl}
                  ref={(el) => { if (el) { el.play().catch(() => {}); } }}
                  className="absolute inset-0 h-full w-full object-cover"
                  style={{ opacity: 0.55, filter: 'brightness(0.45) saturate(0.8) contrast(1.35) blur(4px)' }}
                  src={sonoroFeaturedVideo?.url_video || activeDefinition.videoUrl}
                  autoPlay
                  muted
                  playsInline
                  preload="metadata"
                  onEnded={(event) => {
                    if (sonoroFeaturedVideoQueue.length > 1) {
                      sonoroFeaturedNextVideo();
                      return;
                    }
                    const el = event.currentTarget;
                    el.currentTime = 0;
                    el.play().catch(() => {});
                  }}
                />
                <div className="dream-overlay dream-neblina" aria-hidden="true" />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/10 via-black/30 to-black/90" />
                <div className="absolute top-0 left-0 right-0 p-5">
                  <p className="mb-1 text-xs uppercase tracking-[0.35em] text-slate-300/75">Obra de origen</p>
                  <h5 className="font-display text-xl text-slate-100">Cámara de resonancia</h5>
                </div>
                <div className="absolute bottom-0 inset-x-0 p-5">
                  <p className="text-sm text-slate-200/90 leading-relaxed">Este miniverso mezcla imágenes errantes, pistas sonoras y palabras móviles para que crees tu propia atmósfera.</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {renderChipsDeLaForma()}
                  </div>
                </div>
              </motion.div>
              {/*
                Desactivado a propósito (2026-08-16): bloques "Cómo explorar"
                y de cierre ("Sueño en tres capas") escondidos en Desktop
                junto con el artefacto interactivo. Código intacto por si se
                retoma más adelante.

              <div className="rounded-3xl border border-white/10 bg-black/30 p-6 space-y-4">
                <p className="text-xs uppercase tracking-[0.35em] text-slate-400/70">Cómo explorar</p>
                <ol className="list-decimal list-inside space-y-3 text-slate-200 text-sm leading-relaxed md:text-base">
                  {activeDefinition.exploration?.map((step, index) => (
                    <li key={`sonoro-step-${index}`}>{step}</li>
                  ))}
                </ol>
              </div>
              {activeDefinition.closing?.length ? (
                <div className="rounded-3xl border border-white/10 bg-black/20 p-6 space-y-3 text-sm text-slate-300">
                  {activeDefinition.closing.map((line, index) => (
                    <p key={`sonoro-closing-${index}`}>{line}</p>
                  ))}
                </div>
              ) : null}
              */}
            </div>

            <div className="flex flex-col gap-5">
              {rendernotaAutoral()}
              {renderCollaboratorsSection(
                activeDefinition.collaborators,
                activeShowcase ?? 'hdr',
                !isVitrinaCarouselViewport,
                !isVitrinaCarouselViewport
              )}
              {activePortalExperienceDone && (
                <button
                  type="button"
                  onClick={handleSonoroEnter}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/10 px-6 py-3 text-sm font-semibold text-amber-200 tracking-wide transition hover:bg-amber-500/20"
                >
                  ✦ Entrar a la experiencia sonora
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
    }

    if (activeDefinition.type === 'oracle') {
      return (
        <>
          <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div className="h-full space-y-6">
              <motion.div
                layout
                transition={{ duration: 0.35, ease: 'easeInOut' }}
                className="relative min-h-[30rem] h-full overflow-hidden rounded-3xl border border-violet-200/20"
              >
                {renderLibritoDeLaObra()}
                {activeDefinition.videoUrl ? (
                  <video
                    ref={(el) => { if (el) { el.play().catch(() => {}); } }}
                    className="absolute inset-0 h-full w-full object-cover"
                    src={activeDefinition.videoUrl}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-violet-950/80 via-black/80 to-black" />
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/10 via-black/30 to-black/90" />
                <div className="absolute top-0 left-0 right-0 p-5">
                  <p className="mb-1 text-xs uppercase tracking-[0.35em] text-slate-300/75">Obra de origen</p>
                  <h5 className="font-display text-xl text-slate-100">Meta-Obra</h5>
                </div>
                <div className="absolute bottom-0 inset-x-0 p-5">
                  <p className="text-sm text-slate-200/90 leading-relaxed">El teatro necesita público para ser cierto. Aquí no hay nadie mirando más que tú: aprendes a observar al observador.</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {renderChipsDeLaForma()}
                  </div>
                  {!activeDefinition.videoUrl ? (
                    <p className="mt-2 text-xs uppercase tracking-[0.3em] text-violet-200/60">Video pendiente</p>
                  ) : null}
                </div>
              </motion.div>
              {/*
                Desactivado a propósito (2026-08-16): "Semillas de
                conocimiento" (lista + botón #3D) queda fuera del tríptico
                canónico (intro → obra destacada → columna) — se reemplaza
                por el placeholder "Meta-Obra". Código intacto por si se
                retoma más adelante.

              <div className="rounded-3xl border border-white/10 bg-black/30 p-6 space-y-3">
                <p className="text-xs uppercase tracking-[0.35em] text-slate-400/70">Semillas de conocimiento</p>
                <ul className="space-y-2 text-sm text-slate-300/85 leading-relaxed">
                  {activeDefinition.seedNotes?.map((seed, index) => (
                    <li key={`oraculo-seed-${index}`} className="flex items-start gap-2">
                      <Sparkles size={14} className="mt-1 text-amber-200" />
                      <span>{seed}</span>
                    </li>
                  ))}
                </ul>
                <Suspense fallback={<div style={{ height: 200 }} />}>
                  <HashtagButton3D
                    onClick={handleOpenOraculo}
                    height="200px"
                    style={{ width: '190px', margin: '0 auto' }}
                  />
                </Suspense>
              </div>
              */}
            </div>

            <div className="flex flex-col gap-5">
              {rendernotaAutoral()}
              {activePortalExperienceDone && (
                <button
                  type="button"
                  onClick={handleOpenOraculo}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/10 px-6 py-3 text-sm font-semibold text-amber-200 tracking-wide transition hover:bg-amber-500/20"
                >
                  ✦ {activeDefinition.ctaLabel}
                </button>
              )}
            </div>
          </div>
        </>
      );
    }

    if (activeDefinition.type === 'tragedia') {
      const onClose = handleCloseShowcase;
      const activeModeSpentSet = getSpentSilvestreSetForMode(activeObraModeId);
      const visibleStarters = tragicoStarters.filter(
        (starter) => !isSilvestreQuestionFullySpent(starter)
      );
      const questionProgressMap = visibleStarters.reduce((acc, starter) => {
        acc[starter] = getSilvestreQuestionProgress(starter).count;
        return acc;
      }, {});
      const activeObraMode =
        OBRA_VOICE_MODES.find((mode) => mode.id === activeObraModeId) ?? OBRA_VOICE_MODES[0];
      const activeObraTint = activeObraMode?.tint ?? OBRA_VOICE_MODES[0].tint;
      const hasReplayPrompt = Boolean(normalizeSilvestrePrompt(mobileObraReplayPrompt));
      const mobileSecondaryCtaCopy =
        mobileObraSecondaryCtaState === MOBILE_OBRA_SECONDARY_CTA_STATES.TRY_OTHER_EMOTION
          ? 'Escúchala con otra emoción'
          : mobileObraSecondaryCtaState === MOBILE_OBRA_SECONDARY_CTA_STATES.LAUNCH_PHRASE
            ? 'Lanza la misma frase'
            : 'Escoger del laboratorio';
      const mobileSecondaryCtaEmphasis =
        mobileObraSecondaryCtaState === MOBILE_OBRA_SECONDARY_CTA_STATES.TRY_OTHER_EMOTION
          ? 'glow'
          : mobileObraSecondaryCtaState === MOBILE_OBRA_SECONDARY_CTA_STATES.LAUNCH_PHRASE
            ? 'action'
            : 'soft';
      const mobileSecondaryCtaDisabled =
        isObraVoiceBusy ||
        (mobileObraSecondaryCtaState === MOBILE_OBRA_SECONDARY_CTA_STATES.LAUNCH_PHRASE &&
          !hasReplayPrompt);

      const reactionDetails = {
        showcaseId: 'miniversos',
        description: 'De las nueve formas, ¿esta es una de tus favoritas?',
        buttonLabel: '¡Déjanos un pulso!',
        className: 'mt-4',
      };
      const emotionUsageEntries = OBRA_VOICE_MODES
        .map((mode) => ({
          ...mode,
          count: Number(obraModeUsage?.[mode.id] ?? 0),
        }))
        .sort((a, b) => b.count - a.count);
      const emotionModesById = OBRA_VOICE_MODES.reduce((acc, mode) => {
        acc[mode.id] = mode;
        return acc;
      }, {});
      const emotionLegendEntries = emotionUsageEntries
        .filter((mode) => mode.count > 0)
        .slice(0, 3);
      const collectiveEmotionBaseline = {
        'confusion-lucida': 19,
        'sospecha-doctora': 14,
        'necesidad-orden': 16,
        'humor-negro': 12,
        'cansancio-mental': 18,
        'atraccion-incomoda': 13,
        vertigo: 10,
      };
      const collectiveEmotionRows = OBRA_VOICE_MODES.map((mode) => {
        const localCount = Number(obraModeUsage?.[mode.id] ?? 0);
        const baseline = Number(collectiveEmotionBaseline?.[mode.id] ?? 10);
        const collective = baseline + Math.min(localCount * 2, 14);
        return {
          ...mode,
          collective,
        };
      }).sort((a, b) => b.collective - a.collective);
      const collectiveEmotionNodes = collectiveEmotionRows.slice(0, 4);
      const collectiveNodeLayout = [
        { x: 17, y: 27 },
        { x: 82, y: 22 },
        { x: 73, y: 76 },
        { x: 24, y: 80 },
      ];
      const collectiveSyntheticSessions = collectiveEmotionRows.reduce(
        (sum, row) => sum + Number(row.collective || 0),
        0
      ) + 26;
      const collectivePhraseMetric = {
        phrase: '¿La Doctora sí entiende a Silvestre… o solo parece que sí?',
        reused: 63,
        original: 37,
      };
      const collectiveTopEmotion = collectiveEmotionRows[0] ?? null;

      return (
        <div className="space-y-6">
          {/* Desktop: obra destacada y columna editorial lateral. Desde el 10
              dic 2026 también en el teléfono, en una columna: con una sola
              ficha para todos, aquí se escondían la obra de origen, el video
              del autor y la caja de «Entre bambalinas», y El drama se
              quedaba en «El foco cambia». */}
          <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            {/* Columna izquierda: card inmersiva estilo cine */}
            {renderDramaFeaturedWork()}
            {/* Columna derecha: verso fundacional + AL ENTRAR EN ESCENA… + Cómplices + CTA */}
            <div className="flex flex-col gap-5">
              {rendernotaAutoral()}
              {renderCollaboratorsSection(activeDefinition.collaborators, activeShowcase ?? 'hdr', true, true)}
              {activePortalExperienceDone && (
                <button
                  type="button"
                  onClick={() => setIsNarrativeDramaOpen(true)}
                  className="w-full rounded-2xl border border-amber-400/40 bg-amber-500/10 px-6 py-4 text-sm font-semibold tracking-wide text-amber-200 shadow-[0_8px_32px_rgba(251,191,36,0.15)] transition hover:bg-amber-500/20 hover:shadow-[0_8px_40px_rgba(251,191,36,0.25)]"
                >
                  Abrir experiencia narrativa
                </button>
              )}
            </div>
          </div>

          <AnimatePresence>
            {isNarrativeDramaOpen && (
              <motion.div
                className="fixed inset-0 z-[180] overflow-y-auto bg-slate-950"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <div className="sticky top-0 z-10 flex items-center justify-end px-6 py-3 border-b border-white/10 bg-slate-950/90 backdrop-blur-sm">
                  <button
                    type="button"
                    onClick={() => setIsNarrativeDramaOpen(false)}
                    aria-label="Cerrar experiencia narrativa"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-slate-400 hover:text-white transition"
                  >
                    <X size={14} />
                  </button>
                </div>
                <div className="mx-auto w-full max-w-6xl px-6 py-8">
                  <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
            <div className="contents lg:block lg:min-w-0 lg:space-y-6">
              <div className="min-w-0 overflow-hidden rounded-3xl border border-white/10 bg-black/35 p-6 shadow-[0_20px_45px_rgba(0,0,0,0.45)] space-y-4">
                <div className="min-w-0 space-y-2">
                  <p className="text-xs uppercase tracking-[0.35em] text-slate-400">Experiencia narrativa</p>
                  <h2
                    className="font-display text-[clamp(1.3rem,5.6vw,1.55rem)] leading-tight text-white sm:text-2xl break-words"
                    style={{ textWrap: 'balance' }}
                  >
                    Habita los sentimientos de Silvestre
                  </h2>
                   <p className="text-base leading-relaxed text-neutral-300">
          Los estados emocionales de <strong>Silvestre</strong> no son etiquetas.{' '}
          Son lugares donde la escena ocurre. Deja una frase que traigas encerrada en el pecho —o abre una de las preguntas del laboratorio— y escucha cómo la obra responde desde adentro.
        </p>
        <p className="text-lg leading-relaxed font-medium text-white mt-4">
          La escena nunca responde igual.
        </p>
                </div>

                <div ref={obraModesRef} className="space-y-3">
                  {OBRA_VOICE_MODES.map((mode) => {
                    const isActiveMode = activeObraModeId === mode.id;

                    if (isActiveMode) {
                      return (
                        <div
                          key={mode.id}
                          className="group relative overflow-hidden rounded-2xl border bg-gradient-to-br from-white/5 to-black/30 p-4 text-left transition border-white/40 shadow-[0_18px_55px_rgba(124,58,237,0.2)]"
                          style={{ borderColor: mode.tint?.border, boxShadow: mode.tint?.glow }}
                        >
                          <div
                            aria-hidden="true"
                            className={`pointer-events-none absolute inset-0 opacity-70 bg-gradient-to-br ${mode.accent}`}
                          />
                          <div className="relative z-10 space-y-3">
                            <div className="flex items-center gap-2">
                              <span
                                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border bg-black/40"
                                style={{ borderColor: mode.tint?.border }}
                              >
                                {mode.icon ? <mode.icon size={18} style={{ color: mode.tint?.dot }} /> : null}
                              </span>
                              <p className="text-lg font-semibold text-white">{mode.title}</p>
                            </div>

                            <div ref={obraConversationControlsRef}>
                              <ObraConversationControls
                                ctaLabel="Pulsa para sacarlo"
                                isSilvestrePlaying={isSilvestrePlaying}
                                pendingSilvestreAudioUrl={pendingSilvestreAudioUrl}
                                isSilvestreFetching={isSilvestreFetching}
                                isSilvestreResponding={isSilvestreResponding}
                                silvestreThinkingMessage={silvestreThinkingMessage}
                                isSilvestreThinkingPulse={isSilvestreThinkingPulse}
                                isListening={isListening}
                                micPromptVisible={micPromptVisible}
                                showSilvestreCoins={showSilvestreCoins}
                                micError={micError}
                                transcript={transcript}
                                secondaryCtaVisible
                                secondaryCtaCopy={mobileSecondaryCtaCopy}
                                secondaryCtaDisabled={mobileSecondaryCtaDisabled}
                                secondaryCtaEmphasis={mobileSecondaryCtaEmphasis}
                                onMicClick={() => {
                                  if (!detonadoresHintFiredRef.current && !isMobileViewport) {
                                    detonadoresHintFiredRef.current = true;
                                    setDetonadoresHintActive(true);
                                    setTimeout(() => setDetonadoresHintActive(false), 2000);
                                  }
                                  handleOpenSilvestreChatCta(activeObraModeId);
                                }}
                                onPlayPending={handlePlayPendingAudio}
                                onSecondaryCtaClick={() => {
                                  if (!isMobileViewport) {
                                    setDetonadoresHintActive(true);
                                    setTimeout(() => setDetonadoresHintActive(false), 2000);
                                  }
                                  handleMobileObraSecondaryCta();
                                }}
                                tone={activeObraTint}
                                className="pt-1"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setActiveObraModeId(mode.id)}
                        aria-pressed={false}
                        className="group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-white/5 to-black/30 p-4 text-left transition hover:border-purple-300/50 hover:shadow-[0_12px_40px_rgba(124,58,237,0.18)]"
                      >
                        <div
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-0 opacity-60 bg-gradient-to-br ${mode.accent}`}
                        />
                        <div className="relative z-10 space-y-2">
                          <div className="flex items-center gap-2">
                            <span
                              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border bg-black/40"
                              style={{ borderColor: mode.tint?.border }}
                            >
                              {mode.icon ? <mode.icon size={18} style={{ color: mode.tint?.dot }} /> : null}
                            </span>
                            <p className="text-lg font-semibold text-white">{mode.title}</p>
                          </div>
                          <p className="text-sm text-slate-300/85">{mode.description}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

            </div>

            <div className="order-2 min-w-0 space-y-6 lg:order-none">
              <div
                ref={obraDetonadoresRef}
                className={`relative overflow-hidden rounded-3xl border border-white/10 bg-black/30 p-6 transition-opacity${detonadoresHintActive ? ' animate-pulse' : ''}`}
                style={{ borderColor: activeObraTint?.border, boxShadow: activeObraTint?.glow }}
              >
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 opacity-35 bg-gradient-to-br ${activeObraMode.accent}`}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-35"
                  style={{
                    backgroundImage: `radial-gradient(circle at top, ${activeObraTint?.dot || 'rgba(196,181,253,0.6)'}, transparent 65%)`,
                  }}
                />
                <div className="relative z-10">
                {visibleStarters.length ? (
                  <ObraQuestionList
                    starters={visibleStarters}
                    spentSet={activeModeSpentSet}
                    questionProgressMap={questionProgressMap}
                    questionProgressTotal={OBRA_VOICE_MODES.length}
                    onSelect={handleUseSilvestreStarter}
                    variant="stack"
                    elevatedStarter={elevatedSilvestreStarter}
                    elevatedCopy="Pruébala con otra emoción"
                    tone={{
                      borderColor: activeObraTint?.border,
                      dotColor: activeObraTint?.dot,
                      headingColor: activeObraTint?.dot,
                    }}
                    eyebrowChip={activeObraMode?.description || ''}
                    cornerIcon={activeObraMode?.icon || null}
                    cornerIconLabel={`Perfil activo: ${activeObraMode?.title || ''}`}
                  />
                ) : (
                  <div className="space-y-2">
                    <p
                      className="text-xs uppercase tracking-[0.35em] text-pink-200"
                      style={{ color: activeObraTint?.dot }}
                    >
                      Tiñe la escena con sentimiento:
                    </p>
                    <p className="text-sm text-slate-300/85 leading-relaxed">
                      Ya completaste estas preguntas en todas emociones de Silvestre.
                    </p>
                  </div>
                )}
                </div>
              </div>

              <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-black/30 p-5">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-35"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 20% 10%, rgba(148,163,184,0.22), transparent 42%), radial-gradient(circle at 80% 90%, rgba(59,130,246,0.16), transparent 48%)',
                  }}
                />
                <div className="relative z-10 space-y-4">
                  <p className="text-xs uppercase tracking-[0.35em] text-slate-400/80">Mi bitácora de emociones</p>
                  <div className="relative mx-auto h-[260px] w-full max-w-[300px]" aria-hidden="true">
                    <div className="absolute left-1/2 top-2 h-12 w-12 -translate-x-1/2 rounded-full border border-slate-300/30 bg-gradient-to-b from-slate-700/55 to-slate-900/50" />
                    <div className="absolute left-1/2 top-[3.35rem] h-[92px] w-[92px] -translate-x-1/2 rounded-[46%_46%_38%_38%/32%_32%_56%_56%] border border-slate-200/16 bg-gradient-to-b from-slate-700/45 via-slate-900/35 to-transparent" />
                    <div className="absolute left-1/2 top-[7.9rem] h-9 w-[168px] -translate-x-1/2 rounded-full border border-slate-300/12 bg-slate-900/24 blur-[0.2px]" />
                    <div className="absolute left-1/2 top-[9.05rem] h-[86px] w-[148px] -translate-x-1/2 rounded-[52%_52%_42%_42%/35%_35%_62%_62%] border border-slate-300/12 bg-gradient-to-b from-slate-800/30 to-transparent" />
                    <div className="absolute left-1/2 top-[12.3rem] h-[80px] w-[220px] -translate-x-1/2 rounded-[56%_56%_46%_46%/60%_60%_40%_40%] border border-slate-300/12 bg-gradient-to-b from-slate-700/25 via-slate-900/20 to-transparent" />
                    <div className="absolute left-1/2 top-[13.4rem] h-[52px] w-[130px] -translate-x-1/2 rounded-[42%_42%_48%_48%/40%_40%_60%_60%] border border-slate-300/10 bg-slate-900/22" />
                    {obraEmotionOrbs.length ? (
                      obraEmotionOrbs.map((orb, index) => {
                        const mode = emotionModesById[orb.modeId];
                        const tint = mode?.tint?.dot || 'rgba(196,181,253,0.85)';
                        const glow = Math.round(8 + orb.size * 0.22);
                        return (
                          <motion.span
                            key={orb.id}
                            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full mix-blend-screen"
                            style={{
                              left: `${orb.left}%`,
                              top: `${orb.top}%`,
                              width: `${orb.size}px`,
                              height: `${orb.size}px`,
                              opacity: orb.opacity,
                              background: `radial-gradient(circle at 32% 28%, ${tint}, rgba(7,10,18,0.02) 68%)`,
                              boxShadow: `0 0 ${glow}px ${tint}`,
                              filter: 'saturate(1.15)',
                            }}
                            animate={{ opacity: [orb.opacity * 0.75, orb.opacity, orb.opacity * 0.8] }}
                            transition={{
                              duration: 4.8 + (index % 6) * 0.35,
                              repeat: Infinity,
                              repeatType: 'mirror',
                              ease: 'easeInOut',
                            }}
                          />
                        );
                      })
                    ) : (
                      <span
                        className="absolute left-1/2 top-[46%] h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full"
                        style={{
                          background:
                            'radial-gradient(circle at 34% 26%, rgba(148,163,184,0.52), rgba(15,23,42,0.04) 68%)',
                          boxShadow: '0 0 20px rgba(148,163,184,0.22)',
                        }}
                      />
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {emotionLegendEntries.length ? (
                      emotionLegendEntries.map((mode) => (
                        <span
                          key={`emotion-chip-${mode.id}`}
                          className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/35 px-3 py-1 text-[10px] uppercase tracking-[0.24em] text-slate-300"
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{
                              backgroundColor: mode?.tint?.dot || 'rgba(196,181,253,0.9)',
                              boxShadow: `0 0 8px ${mode?.tint?.dot || 'rgba(196,181,253,0.7)'}`,
                            }}
                          />
                          {mode.title} x{mode.count}
                        </span>
                      ))
                    ) : (
                      <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/35 px-3 py-1 text-[10px] uppercase tracking-[0.24em] text-slate-400/80">
                        <span className="h-2 w-2 rounded-full bg-slate-400/70 shadow-[0_0_8px_rgba(148,163,184,0.45)]" />
                        Aún sin dudas
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="relative overflow-hidden rounded-3xl border border-cyan-300/30 bg-gradient-to-br from-cyan-500/12 via-violet-500/10 to-fuchsia-500/12 p-5 shadow-[0_18px_45px_rgba(56,189,248,0.14)]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-55"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 18% 12%, rgba(103,232,249,0.3), transparent 46%), radial-gradient(circle at 82% 88%, rgba(196,181,253,0.2), transparent 52%)',
                  }}
                />
                <div className="relative z-10 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-[10px] uppercase tracking-[0.34em] text-cyan-200/95">
                        Beta · Afinación colectiva
                      </p>
                      <p className="text-sm font-semibold text-slate-100">
                        Mockup del registro emocional de Silvestre
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-2 rounded-full border border-cyan-200/50 bg-cyan-400/15 px-3 py-1 text-[10px] uppercase tracking-[0.22em] text-cyan-100">
                      Datos simulados
                    </span>
                  </div>

                  <p className="text-xs text-slate-200/88 leading-relaxed">
                    Aún no hay suficientes usuarios para crear una inteligencia artificial de #GatoEncerrado con estabilidad.
                    Este beta muestra cómo podría leerse el pulso colectivo cuando la conversación escale.
                  </p>

                  <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                    <div className="relative mx-auto h-48 w-full max-w-[360px] overflow-hidden rounded-2xl border border-white/10 bg-black/30">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 100 100"
                        className="pointer-events-none absolute inset-0 h-full w-full"
                        preserveAspectRatio="none"
                      >
                        {collectiveEmotionNodes.map((mode, index) => {
                          const point = collectiveNodeLayout[index % collectiveNodeLayout.length];
                          return (
                            <line
                              key={`collective-link-${mode.id}`}
                              x1="50"
                              y1="52"
                              x2={point.x}
                              y2={point.y}
                              stroke={mode?.tint?.dot || 'rgba(196,181,253,0.55)'}
                              strokeOpacity="0.55"
                              strokeWidth="1.4"
                              strokeLinecap="round"
                            />
                          );
                        })}
                      </svg>

                      <div className="absolute left-1/2 top-1/2 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 animate-pulse items-center justify-center rounded-full border border-cyan-200/55 bg-gradient-to-br from-cyan-200/30 via-violet-200/20 to-fuchsia-200/20 text-center shadow-[0_0_28px_rgba(56,189,248,0.38)]">
                        <span className="px-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-cyan-100">
                          Silvestre
                          colectivo
                        </span>
                      </div>

                      {collectiveEmotionNodes.map((mode, index) => {
                        const point = collectiveNodeLayout[index % collectiveNodeLayout.length];
                        const size = 36 + Math.min(mode.collective, 44) * 0.35;
                        return (
                          <div
                            key={`collective-node-${mode.id}`}
                            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border bg-black/55 text-center shadow-[0_0_22px_rgba(148,163,184,0.2)]"
                            style={{
                              left: `${point.x}%`,
                              top: `${point.y}%`,
                              width: `${size}px`,
                              height: `${size}px`,
                              borderColor: mode?.tint?.dot || 'rgba(196,181,253,0.65)',
                              boxShadow: `0 0 18px ${mode?.tint?.dot || 'rgba(196,181,253,0.28)'}`,
                            }}
                          >
                            <div className="flex h-full w-full flex-col items-center justify-center px-1">
                              <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-100">
                                {mode.title}
                              </span>
                              <span className="text-[10px] font-semibold text-cyan-100">{mode.collective}%</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-black/30 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[10px] uppercase tracking-[0.28em] text-cyan-200/90">
                        Métrica ficticia
                      </p>
                      <span className="text-[11px] text-slate-300/80">
                        {collectiveSyntheticSessions} sesiones simuladas
                      </span>
                    </div>
                    <p className="text-xs text-slate-200/90 leading-relaxed">
                      Frase más usada vs uso de frases originales en el chat colectivo.
                    </p>
                    <p className="text-xs italic text-slate-200/90">“{collectivePhraseMetric.phrase}”</p>

                    <div className="space-y-2">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-slate-300/90">
                          <span>Frase más usada</span>
                          <span>{collectivePhraseMetric.reused}%</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-800/70">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-cyan-300/85 to-fuchsia-300/85 shadow-[0_0_14px_rgba(56,189,248,0.35)]"
                            style={{ width: `${collectivePhraseMetric.reused}%` }}
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-slate-300/90">
                          <span>Frases originales</span>
                          <span>{collectivePhraseMetric.original}%</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-800/70">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-300/85 to-cyan-300/80 shadow-[0_0_14px_rgba(52,211,153,0.35)]"
                            style={{ width: `${collectivePhraseMetric.original}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {collectiveTopEmotion ? (
                      <p className="text-[11px] text-slate-300/80">
                        Pulso dominante del mockup:{' '}
                        <span style={{ color: collectiveTopEmotion?.tint?.dot || 'rgba(196,181,253,0.9)' }}>
                          {collectiveTopEmotion.title}
                        </span>
                        . Así se vería el afinado de la voz colectiva de Silvestre.
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>

            </div>
          </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      );
    }
    if (activeDefinition.type === 'graphic-lab') {
      const swipeShowcases = activeDefinition.swipeShowcases ?? [];
      const swipeMeta = activeDefinition.swipe ?? {};

      return (
        <div className="space-y-8">
        <div className="grid gap-6 lg:gap-8 lg:grid-cols-[3fr_2fr]">
        <div className="h-full space-y-6">




            {swipeShowcases.length ? (
              <div className="h-full space-y-4">
                {swipeShowcases.map((entry) => (
                  <motion.div
                    key={entry.id}
                    layout
                    transition={{ duration: 0.35, ease: 'easeInOut' }}
                    className="h-full overflow-hidden rounded-2xl border border-white/10"
                  >
                    {/* Imagen full-bleed con texto superpuesto */}
                    <div className="relative h-full min-h-[30rem]">
                      {renderLibritoDeLaObra()}
                      {entry.previewImage ? (
                        <img
                          src={entry.previewImage}
                          alt={entry.title}
                          className="absolute inset-0 h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : null}
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/10 via-black/30 to-black/90" />
                      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.06),_transparent_38%),linear-gradient(180deg,rgba(0,0,0,0.02)_0%,rgba(0,0,0,0.12)_35%,rgba(0,0,0,0.78)_100%)]" />
                      {/* Título en la parte superior */}
                      <div className="absolute left-0 top-0 p-5">
                        <p className="mb-1 text-xs uppercase tracking-[0.35em] text-slate-300/75">Obra de origen</p>
                        <h4 className="font-display text-2xl text-slate-100">{entry.title}</h4>
                      </div>
                      {/* Descripción + tags + botones al pie */}
                      <div className="absolute inset-x-0 bottom-0 p-5 space-y-3">
                        <p className="text-sm text-slate-200/90 leading-relaxed">
                          {entry.richDescription ?? entry.description}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {renderChipsDeLaForma()}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="flex flex-col gap-5">
            {rendernotaAutoral()}
            {renderCollaboratorsSection(
              activeDefinition.collaborators,
              activeShowcase ?? 'hdr',
              !isVitrinaCarouselViewport,
              !isVitrinaCarouselViewport
            )}
            {/*
              Desactivado a propósito (2026-08-14): este botón reclamaba el
              premio de Nivel 3 (+175 GAT, handleClaimL3Reward) y empujaba al
              usuario hacia "el siguiente miniverso recomendado". Carlos
              decidió que el usuario debe tener libertad de gastar su saldo de
              GAT en el miniverso que elija, así que se apaga aquí — se deja
              el código intacto por si se retoma de otra forma más adelante.

              {activePortalL3Done ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={handleClaimL3Reward}
                    className="relative overflow-hidden inline-flex w-full items-center justify-center gap-2.5 rounded-2xl border border-yellow-400/50 bg-gradient-to-r from-yellow-500/15 via-amber-400/10 to-yellow-500/15 px-6 py-3.5 text-sm font-semibold text-yellow-200 tracking-wide transition hover:border-yellow-400/70 hover:bg-yellow-500/20 shadow-[0_0_24px_rgba(234,179,8,0.18)]"
                  >
                    <span className="text-base">🪙</span>
                    <span>GAT · Siguiente miniverso{activePortalL3RecommendedForma ? `: ${activePortalL3RecommendedForma}` : ''}</span>
                    {ECONOMIA_GAT_ENCENDIDA && showL3RewardCoins && (
                      <span className="pointer-events-none absolute inset-0">
                        {Array.from({ length: 8 }).map((_, i) => {
                          const angle = (i / 8) * Math.PI * 2;
                          const dist = 48 + i * 6;
                          return (
                            <motion.span
                              key={`l3-coin-${i}`}
                              className="absolute left-1/2 top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-yellow-200 to-amber-500 shadow-[0_0_10px_rgba(250,204,21,0.5)]"
                              initial={{ opacity: 1, scale: 0.6, x: 0, y: 0 }}
                              animate={{ opacity: 0, scale: 1.1, x: Math.cos(angle) * dist, y: Math.sin(angle) * dist }}
                              transition={{ duration: 1.1, ease: 'easeOut', delay: i * 0.025 }}
                            />
                          );
                        })}
                      </span>
                    )}
                  </button>
                </div>
              ) :
            */}
            {/*
              Desactivado a propósito (2026-08-14): este botón dejaba
              reabrir el dispositivo libremente a quien ya había completado
              el miniverso, sin pasar por las fases. Ahora existe la pestaña
              "Expande" con todas las apps para eso, así que este atajo
              quedó redundante — se apaga aquí, código intacto por si se
              retoma de otra forma más adelante.

              {activePortalExperienceDone && swipeShowcases[0] ? (
                <button
                  type="button"
                  onClick={() => handleOpenGraphicSwipe(swipeShowcases[0])}
                  disabled={isGraphicUnlocking}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/10 px-6 py-3 text-sm font-semibold text-amber-200 tracking-wide transition hover:bg-amber-500/20"
                >
                  {isGraphicUnlocking ? 'Aplicando...' : '✦ Abrir swipe en PDF'}
                </button>
              ) : null}
            */}
          </div>
        </div>
        </div>
      );
    }

    if (activeDefinition.type === 'movement-ritual') {
      const hasDiosasGallery =
        Array.isArray(activeDefinition.diosasGallery) && activeDefinition.diosasGallery.length > 0;
      const hasMovementMicrointeractions =
        Array.isArray(activeDefinition.microinteractions) && activeDefinition.microinteractions.length > 0;
      const movementFeaturedName = 'Trasuntos divinos';
      const movementFeaturedSharedCopy =
        'Trasuntos divinos es una obra que también funciona como taller — requiere bailarines, diseñadoras de avatares digitales, ciudades que abran su espacio público. Cada residencia convierte el cuerpo en territorio y lo siembra, en realidad aumentada, donde ocurrió.';

      return (
        <div className="space-y-8">
          {/*
            Desactivado a propósito (2026-08-16): este bloque (tagline,
            texto largo y el DiosasCarousel de swipe) queda fuera del
            tríptico canónico (intro → obra destacada → columna de
            Verso/Cómplices/dispositivo) — la nueva tarjeta "Obra destacada"
            ya cicla los mismos avatares. Se apaga para no romper la
            coherencia visual del tríptico; código intacto.

          <div className="space-y-5 rounded-3xl border border-white/10 bg-gradient-to-br from-slate-950/80 via-black/60 to-purple-900/30 p-6 lg:p-8">
            <h3 className="font-display text-3xl text-slate-100">{activeDefinition.tagline}</h3>
            <p className="text-sm leading-relaxed text-slate-100/80 md:text-base">
              Cuando la obra visita una ciudad, Movimiento activa una semana de exploración corporal abierta a la
              comunidad. Cada jornada trabaja una fuerza corporal específica, desde arraigo hasta fragmentación, a
              través de entrenamiento somático y creación coreográfica.
              <br />
              <br />
              Estas coreografías se registran mediante captura de movimiento (o mocap) y se traducen en presencias digitales que
              habitan ese territorio. Al finalizar el proceso, la acción escénica no desaparece: queda sembrada en el
              espacio público como una presencia en realidad aumentada.
                  </p>
            {hasDiosasGallery ? (
              <DiosasCarousel
                items={activeDefinition.diosasGallery}
                label="Swipe-horizontal"
                caption="Cada clip muestra un giro 360° de los trasuntos divinos."
              />
            ) : null}
          </div>
          */}

          <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div className="h-full space-y-6">
              {hasDiosasGallery ? (() => {
                const total = activeDefinition.diosasGallery.length;
                const currentDiosa = activeDefinition.diosasGallery[movementFeaturedIndex % total];
                return (
                  <motion.div
                    layout
                    transition={{ duration: 0.35, ease: 'easeInOut' }}
                    className="relative min-h-[30rem] h-full overflow-hidden rounded-3xl border border-white/10 bg-black"
                  >
                    {renderLibritoDeLaObra()}
                    <video
                      key={`${currentDiosa.id}-bg`}
                      className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-2xl"
                      src={currentDiosa.videoUrl}
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      aria-hidden="true"
                    />
                    <video
                      key={currentDiosa.id}
                      ref={(el) => { if (el) { el.play().catch(() => {}); } }}
                      className="absolute inset-0 h-full w-full object-contain"
                      src={currentDiosa.videoUrl}
                      autoPlay
                      muted
                      playsInline
                      preload="metadata"
                      onEnded={(event) => {
                        if (total > 1) {
                          setMovementFeaturedIndex((prev) => (prev + 1) % total);
                          return;
                        }
                        const el = event.currentTarget;
                        el.currentTime = 0;
                        el.play().catch(() => {});
                      }}
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/10 via-black/20 to-black/80" />
                    <div className="absolute top-0 left-0 right-0 p-5">
                      <p className="mb-1 text-xs uppercase tracking-[0.35em] text-slate-300/75">Obra de origen</p>
                      <h5 className="font-display text-xl text-slate-100">{movementFeaturedName}</h5>
                    </div>
                    <div className="absolute bottom-0 inset-x-0 p-5">
                      <p className="text-sm text-slate-200/90 leading-relaxed">{currentDiosa.description}</p>
                      {currentDiosa.location ? (
                        <p className="mt-2 text-xs uppercase tracking-[0.3em] text-purple-200/60">{currentDiosa.location}</p>
                      ) : null}
                      <p className="mt-2 text-sm text-slate-300/80 leading-relaxed">{movementFeaturedSharedCopy}</p>
                      {/* Los chips de la forma, como en las otras ocho (19 nov 2026). */}
                      <div className="mt-3 flex flex-wrap gap-2">{renderChipsDeLaForma()}</div>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {activeDefinition.diosasGallery.map((diosa, idx) => (
                          <span
                            key={diosa.id}
                            className={`rounded-full border px-2.5 py-1 text-[10px] uppercase tracking-[0.15em] transition ${
                              idx === movementFeaturedIndex % total
                                ? 'border-purple-200/60 bg-purple-500/20 text-purple-100'
                                : 'border-white/10 bg-white/5 text-slate-400/50'
                            }`}
                          >
                            {diosa.title}
                          </span>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                );
              })() : null}

              {/*
                Desactivado a propósito (2026-08-16): "Activaciones de ruta"
                (mapa/AR/talleres, todas marcadas "próximamente") escondido
                porque Carlos las va a necesitar más adelante para armar la
                app de Movimiento — no se borra, solo se apaga.

              <div className="rounded-3xl border border-white/10 bg-black/30 p-5 space-y-4">
                <p className="text-xs uppercase tracking-[0.35em] text-slate-400/80">Activaciones de ruta</p>
                <div className="space-y-3">
                  {activeDefinition.actions?.map((action) => {
                    const ActionIcon = action.icon || ArrowRight;
                    return (
                      <div
                        key={action.id}
                        className="rounded-2xl border border-white/10 bg-black/35 p-4 space-y-3 hover:border-purple-400/40 transition"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex items-center gap-3">
                            <div className="rounded-full border border-white/10 bg-white/5 p-3">
                              <ActionIcon size={20} className="text-purple-200" />
                            </div>
                            <div>
                              {action.badge ? (
                                <p className="text-[0.6rem] uppercase tracking-[0.35em] text-slate-500">{action.badge}</p>
                              ) : null}
                              <p className="font-semibold text-slate-100">{action.label}</p>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            className="w-full justify-center border-purple-400/40 text-purple-200 hover:bg-purple-500/10 sm:w-auto"
                            onClick={() => handleMovementAction(action)}
                          >
                            {action.buttonLabel ? `${action.buttonLabel} (próximamente)` : 'Próximamente'}
                          </Button>
                        </div>
                        {action.description ? (
                          <p className="text-sm text-slate-300/80 leading-relaxed">{action.description}</p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
              */}

              {hasMovementMicrointeractions ? (
                <div className="grid gap-4 md:grid-cols-2">
                  {activeDefinition.microinteractions.map((micro, index) => (
                    <div
                      key={`movement-micro-${index}`}
                      className="rounded-3xl border border-white/10 bg-black/30 p-6 space-y-3 text-sm leading-relaxed"
                    >
                      <p className="text-xs uppercase tracking-[0.35em] text-slate-400/80">{micro.title}</p>
                      {micro.description ? <p className="text-slate-300/85">{micro.description}</p> : null}
                      {micro.items?.length ? (
                        <ul className="space-y-2 text-slate-200/85">
                          {micro.items.map((item, bulletIndex) => (
                            <li key={`movement-micro-item-${index}-${bulletIndex}`} className="flex items-start gap-2">
                              <span className="text-purple-300 mt-1">●</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : null}

            </div>

            <div className="flex flex-col gap-5">
              {rendernotaAutoral()}
              {/*
                Desactivado a propósito (2026-08-16): CTA de talleres
                escondido junto con "Activaciones de ruta" — misma razón,
                se reusará más adelante para la app de Movimiento.

              {activePortalExperienceDone && (
                <button
                  type="button"
                  onClick={() => handleIrALaSalida()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/10 px-6 py-3 text-sm font-semibold text-amber-200 tracking-wide transition hover:bg-amber-500/20"
                >
                  ✦ Inscríbete a los talleres coreográficos
                </button>
              )}
              */}
            </div>
          </div>
        </div>
      );
    }

    if (activeDefinition.type === 'apps') {
      const embeddedAppUrl = sanitizeExternalHttpUrl(activeDefinition.liveExperience?.url);

      return (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="h-full space-y-6">
            <motion.div
              layout
              transition={{ duration: 0.35, ease: 'easeInOut' }}
              className="relative min-h-[30rem] h-full overflow-hidden rounded-3xl border border-emerald-200/20"
            >
              {renderLibritoDeLaObra()}
              {activeDefinition.videoUrl ? (
                <video
                  ref={(el) => { if (el) { el.play().catch(() => {}); } }}
                  className="absolute inset-0 h-full w-full object-cover"
                  src={activeDefinition.videoUrl}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/80 via-black/80 to-black" />
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/10 via-black/30 to-black/90" />
              <div className="absolute top-0 left-0 right-0 p-5">
                <p className="mb-1 text-xs uppercase tracking-[0.35em] text-slate-300/75">Obra de origen</p>
                <h5 className="font-display text-xl text-slate-100">El riesgo</h5>
              </div>
              <div className="absolute bottom-0 inset-x-0 p-5">
                <p className="text-sm text-slate-200/90 leading-relaxed">Aquí, en cambio, algo depende de ti y no sabes bien qué.</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {renderChipsDeLaForma()}
                </div>
                {!activeDefinition.videoUrl ? (
                  <p className="mt-2 text-xs uppercase tracking-[0.3em] text-emerald-200/60">Video pendiente</p>
                ) : null}
              </div>
            </motion.div>
            {/*
              Desactivado a propósito (2026-08-16): el iframe de "El riesgo"
              se mostraba sin ninguna condición apenas se abría la vitrina.
              Le corresponde ser el artefacto de Fase 2 (se abre en pestaña
              nueva vía onOpenNarrative una vez completada la calibración,
              igual que en el resto de miniversos) — no algo visible desde
              el primer vistazo, donde ahora vive el placeholder de "Obra
              destacada". Código intacto por si se retoma más adelante.

            {embeddedAppUrl ? (
              <div className="rounded-3xl border border-emerald-200/20 bg-black/30 p-4 sm:p-5 space-y-4 shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
                <div className="space-y-2">
                  <p className="text-xs uppercase tracking-[0.35em] text-emerald-100/75">Experiencia incrustada</p>
                  <h4 className="font-display text-xl text-slate-100">
                    {activeDefinition.liveExperience?.title || 'App en vivo'}
                  </h4>
                  {activeDefinition.liveExperience?.description ? (
                    <p className="max-w-2xl text-sm leading-relaxed text-slate-300/85">
                      {activeDefinition.liveExperience.description}
                    </p>
                  ) : null}
                </div>
                <div className="overflow-hidden rounded-[1.75rem] border border-emerald-200/20 bg-slate-950/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                  <iframe
                    src={embeddedAppUrl}
                    title={activeDefinition.liveExperience?.title || 'App de Juegos'}
                    className="block h-[68vh] min-h-[520px] w-full bg-white"
                    loading="lazy"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allow="accelerometer; autoplay; camera; clipboard-read; clipboard-write; fullscreen; gamepad; gyroscope; microphone; web-share"
                  />
                </div>
              </div>
            ) : null}
            */}
          </div>

          <div className="flex flex-col gap-5">
            {rendernotaAutoral()}
            {activePortalExperienceDone && embeddedAppUrl ? (
              <a
                href={embeddedAppUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/10 px-6 py-3 text-sm font-semibold text-amber-200 tracking-wide transition hover:bg-amber-500/20"
              >
                ✦ {activeDefinition.liveExperience?.ctaLabel || 'Abrir app aparte'}
              </a>
            ) : null}
          </div>
        </div>
      );
    }

    if (activeDefinition.type === 'cinema') {
      const copycatsAssets = (() => {
        const seen = new Set();
        return (activeDefinition.copycats?.assets ?? []).filter((asset) => {
          const key = asset?.id || asset?.url;
          if (!key) {
            return true;
          }
          if (seen.has(key)) {
            return false;
          }
          seen.add(key);
          return true;
        });
      })();

      const quironStills = (() => {
        const seen = new Set();
        return (activeDefinition.quiron?.stills ?? []).filter((still, index) => {
          const key = typeof still === 'string' ? still : still?.id || still?.url || `idx-${index}`;
          if (seen.has(key)) {
            return false;
          }
          seen.add(key);
          return true;
        });
      })();
      const toneTags = activeDefinition.tone ?? [];
      const copycatsPrimaryAsset = copycatsAssets[0] ?? null;
      const copycatsSecondaryAssets = copycatsAssets.slice(1);
      const quironPrimaryAsset = activeDefinition.quiron?.teaser ?? null;
      const quironTags = activeDefinition.quiron?.tags ?? activeDefinition.copycats?.tags ?? [];

      const handleBackgroundVideoActivate = async (event, videoId) => {
        const target = event.currentTarget;
        if (!(target instanceof HTMLVideoElement)) return;

        if (isMobileViewport) {
          await requestMobileVideoPresentation(event, videoId);
          return;
        }

        target.controls = true;
        target.muted = false;
        target.loop = false;

        try {
          await target.play();
        } catch (error) {
          // Si el navegador bloquea la reproducción con sonido, dejamos visibles los controles.
        }
      };

      const renderMedia = (asset) => {
        if (!asset?.url) return null;
        const isVideoFile = /\.mp4($|\?)/i.test(asset.url);
        const videoId = asset?.id || asset?.url;
        return (
          <div className="rounded-2xl border border-white/10 overflow-hidden bg-black/40">
            <div className="aspect-video w-full bg-black/60">
              {isVideoFile ? (
                <div className="relative h-full w-full">
                  {isMobileViewport ? (
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/55" />
                  ) : null}
                  {renderMobileVideoBadge()}
                  <video
                    src={asset.url}
                    title={asset.label}
                    className="w-full h-full object-cover"
                    controls={canUseInlinePlayback(videoId)}
                    onClick={(event) => requestMobileVideoPresentation(event, videoId)}
                    playsInline
                    preload="metadata"
                  />
                </div>
              ) : (
                <iframe
                  src={asset.url}
                  title={asset.label}
                  className="w-full h-full"
                  frameBorder="0"
                  allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share"
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                ></iframe>
              )}
            </div>
            {asset.label ? (
              <div className="px-4 py-3 text-sm text-slate-300 flex items-center justify-between gap-3">
                <span>{asset.label}</span>
              </div>
            ) : null}
          </div>
        );
      };

      const renderImmersiveCinemaBlock = ({
        eyebrow,
        title,
        description,
        microcopy,
        tags = [],
        asset = null,
        reserveClassName = 'h-[11rem] sm:h-[14rem]',
        extraContent = null,
        showBadge = true,
        showArtefactoChip = false,
        titleAtTop = false,
        conLibrito = false,
      }) => {
        if (!asset?.url) return null;
        const isVideoFile = /\.mp4($|\?)/i.test(asset.url);
        const videoId = asset?.id || asset?.url || title;

        return (
          <motion.div
            layout
            transition={{ duration: 0.35, ease: 'easeInOut' }}
            className="relative h-full overflow-hidden rounded-3xl border border-white/10 bg-black/30"
          >
            {conLibrito ? renderLibritoDeLaObra() : null}
            <div className="absolute inset-0">
              {isVideoFile ? (
                <div className="relative h-full w-full bg-black/60">
                  <video
                    src={asset.url}
                    title={asset.label || title}
                    className="h-full w-full cursor-pointer object-cover"
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    poster={asset.poster}
                    controls={isMobileViewport ? canUseInlinePlayback(videoId) : false}
                    onClick={(event) => {
                      void handleBackgroundVideoActivate(event, videoId);
                    }}
                  />
                </div>
              ) : (
                <iframe
                  src={asset.url}
                  title={asset.label || title}
                  className="h-full w-full"
                  frameBorder="0"
                  allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share"
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/10 via-black/30 to-black" />
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.08),_transparent_36%),linear-gradient(180deg,rgba(0,0,0,0.02)_0%,rgba(0,0,0,0.14)_35%,rgba(0,0,0,0.9)_100%)]" />
              {isVideoFile && showBadge ? (
                <div className="pointer-events-none absolute right-5 top-5 z-10">
                  <div className="flex items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.22em] text-white/85 backdrop-blur-md">
                    <Video size={14} />
                    {isMobileViewport ? 'Toca para abrir' : 'Haz clic para activar'}
                  </div>
                </div>
              ) : null}
            </div>

            {titleAtTop ? (
              <div className="absolute top-0 left-0 right-0 z-10 p-6">
                <p className="mb-1 text-xs uppercase tracking-[0.35em] text-slate-300/75">{eyebrow}</p>
                <h4 className="font-display text-xl text-slate-100">{title}</h4>
              </div>
            ) : null}

            <div className="relative z-10 flex h-full min-h-[30rem] flex-col p-6">
              {!titleAtTop ? <div aria-hidden="true" className={reserveClassName} /> : null}

              <div className="mt-auto space-y-4">
                {!titleAtTop ? (
                  <div className="space-y-2">
                    <p className="text-xs uppercase tracking-[0.35em] text-slate-300/75">{eyebrow}</p>
                    <h4 className="font-display text-xl text-slate-100">{title}</h4>
                  </div>
                ) : null}
                {description ? (
                  <p className="max-w-2xl text-sm leading-relaxed text-slate-300/85">{description}</p>
                ) : null}
                {microcopy ? (
                  <p className="max-w-2xl text-sm leading-relaxed text-slate-100/92">{microcopy}</p>
                ) : null}
                {showArtefactoChip ? (
                  <div className="flex flex-wrap gap-2">
                    {renderChipsDeLaForma()}
                  </div>
                ) : null}
                {tags.length ? (
                  <div className="flex flex-wrap gap-2">
                    {tags.map((tag, index) => (
                      <span
                        key={`${title}-tag-${index}`}
                        className="rounded-full border border-white/20 bg-black/30 px-3 py-1 text-[11px] uppercase tracking-[0.2em] text-slate-100 backdrop-blur-sm"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : null}
                {asset.label ? (
                  <p className="text-xs uppercase tracking-[0.25em] text-slate-300/75">{asset.label}</p>
                ) : null}
              </div>

              {extraContent ? <div className="mt-5">{extraContent}</div> : null}
            </div>
          </motion.div>
        );
      };

      const copycatsBlock = (
        renderImmersiveCinemaBlock({
          eyebrow: 'Documental',
          title: activeDefinition.copycats?.title,
          description: activeDefinition.copycats?.description,
          microcopy: activeDefinition.copycats?.microcopy,
          tags: activeDefinition.copycats?.tags ?? [],
          asset: copycatsPrimaryAsset,
          extraContent: copycatsSecondaryAssets.length ? (
            <div className="space-y-4">
              {copycatsSecondaryAssets.map((asset) => (
                <div key={asset.id || asset.url}>{renderMedia(asset)}</div>
              ))}
            </div>
          ) : null,
        })
      );

      const quironBlock = (
        renderImmersiveCinemaBlock({
          eyebrow: 'Obra de origen',
          title: activeDefinition.quiron?.title,
          description: activeDefinition.quiron?.description,
          microcopy: activeDefinition.quiron?.microcopy,
          tags: quironTags,
          asset: quironPrimaryAsset,
          showBadge: false,
          showArtefactoChip: true,
          titleAtTop: true,
          conLibrito: true,
          extraContent: quironStills.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {quironStills.map((still, index) => {
                const label = typeof still === 'string' ? still : still.label || `Still ${index + 1}`;
                const url = typeof still === 'string' ? null : still.url;
                return url ? (
                  <div
                    key={still.id || `quiron-still-${index}`}
                    className="overflow-hidden rounded-2xl border border-white/10 bg-black/30 backdrop-blur-sm"
                  >
                    <div className="aspect-[4/3] bg-black/40">
                      <img
                        src={url}
                        alt={label}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <p className="px-4 py-3 text-xs uppercase tracking-[0.25em] text-slate-200">{label}</p>
                  </div>
                ) : (
                  <span
                    key={`quiron-still-pill-${index}`}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-100"
                  >
                    {label}
                  </span>
                );
              })}
            </div>
          ) : null,
        })
      );

      const proyeccionBlock = (
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-r from-slate-900/80 via-black/60 to-purple-900/40 p-6 space-y-4">
          <p className="text-xs uppercase tracking-[0.35em] text-slate-400/70">Proyección privada</p>
          <h4 className="font-display text-2xl text-slate-100">{activeDefinition.proyeccion?.title}</h4>
          <p className="text-sm text-slate-200/90 leading-relaxed">{activeDefinition.proyeccion?.description}</p>
          {showProjectionEmailInput ? (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-2"
            >
              <p className="text-xs text-slate-300">Ingresa tu correo para recibir confirmación de tu lugar:</p>
              <div className="flex gap-2">
                <input
                  type="email"
                  placeholder="tu@correo.com"
                  value={projectionEmailDraft}
                  onChange={(e) => setProjectionEmailDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleProjectionEmailSubmit();
                    if (e.key === 'Escape') setShowProjectionEmailInput(false);
                  }}
                  className="flex-1 min-w-0 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-400/50"
                  autoFocus
                />
                <Button
                  onClick={handleProjectionEmailSubmit}
                  disabled={isProjectionInterestSubmitting || !projectionEmailDraft.trim()}
                  className="shrink-0 bg-gradient-to-r from-amber-500/90 to-orange-500/90 hover:from-amber-400 hover:to-orange-400 text-white"
                >
                  {isProjectionInterestSubmitting ? 'Enviando…' : 'Registrarme'}
                </Button>
              </div>
              <button
                type="button"
                onClick={() => setShowProjectionEmailInput(false)}
                className="text-xs text-slate-500 hover:text-slate-300 transition-colors"
              >
                Cancelar
              </button>
            </motion.div>
          ) : (
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              onClick={handleProjectionInterest}
              disabled={isProjectionInterestSubmitting || isProjectionInterestSent}
              className={`w-full justify-center text-white sm:w-auto ${
                isProjectionInterestSent
                  ? 'bg-emerald-500/80 hover:bg-emerald-500/80'
                  : 'bg-gradient-to-r from-amber-500/90 to-orange-500/90 hover:from-amber-400 hover:to-orange-400'
              }`}
            >
              {isProjectionInterestSubmitting
                ? 'Registrando...'
                : isProjectionInterestSent
                  ? 'Espera noticias'
                  : activeDefinition.proyeccion?.cta}
            </Button>
            {/* Quirón se ve cuantas veces se quiera (Carlos, 12 nov 2026): sin
                etiqueta de GAT requeridos ni estado «desbloqueado». */}
            {(
              <div className="relative flex-1 sm:flex-none">
                <Button
                  variant="outline"
                  onClick={handleToggleQuironPrompt}
                  disabled={isQuironUnlocking}
                  className="relative w-full justify-center border-purple-400/40 text-purple-200 hover:bg-purple-500/10 overflow-hidden"
                >
                  {isQuironUnlocking ? 'Procesando…' : 'Ver cortometraje ahora'}
                </Button>
                {ECONOMIA_GAT_ENCENDIDA && showQuironCoins ? (
                  <div className="pointer-events-none absolute inset-0 overflow-visible">
                    {Array.from({ length: 6 }).map((_, index) => {
                      const startLeft = 0.35 + index * 0.04;
                      const startTop = 0.7;
                      const x = 220 + index * 8;
                      const y = -240 - index * 18;
                      return (
                        <motion.span
                          key={`quiron-coin-flight-${index}`}
                          className="absolute h-6 w-6 rounded-full bg-gradient-to-br from-amber-200 to-yellow-500 shadow-[0_0_18px_rgba(250,204,21,0.55)]"
                          style={{ left: `${startLeft * 100}%`, top: `${startTop * 100}%` }}
                          initial={{ opacity: 0.95, scale: 0.8, rotate: 0, x: 0, y: 0 }}
                          animate={{ opacity: 0, scale: 1, rotate: 140 + index * 18, x, y }}
                          transition={{ duration: 1.15, ease: 'easeOut' }}
                        />
                      );
                    })}
                  </div>
                ) : null}
              </div>
            )}
          </div>
          )}
          {isProjectionInterestSent ? (
            <p className="text-xs text-emerald-200/90">Recibirás un correo para confirmar tu lugar al acercarse la fecha.</p>
          ) : null}

          {showQuironCommunityPrompt ? (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="rounded-2xl border border-amber-200/40 bg-amber-500/10 p-4 text-sm text-amber-100"
            >
              El acceso inicial habilita una visualización.
              Con huella solidaria, puedes volver cuando quieras.
            </motion.div>
          ) : null}
      
          {activeDefinition.proyeccion?.footnote ? (
            <p className="text-xs text-slate-400 leading-relaxed">{activeDefinition.proyeccion.footnote}</p>
          ) : null}
        </div>
      );

      const comentariosBlock = renderCommunityBlock('copycats', {
        className: 'rounded-3xl border border-white/10 bg-black/25 p-6 space-y-5',
        reactionProps: {
          showcaseId: 'copycats',
          description: 'De las nueve formas, ¿esta es una de tus favoritas?',
          buttonLabel: '¡Déjanos un pulso!',
          className: 'mt-2 bg-gradient-to-r from-slate-900/40 to-purple-900/20',
        },
      });

      return (
        <div className="space-y-8">
          {isMobileViewport ? (
            <div className="space-y-6">
              {quironBlock}
              {/* El verso, y con el método lo que falta y la caja de «Entre
                  bambalinas», como en escritorio (10 dic 2026). */}
              {rendernotaAutoral()}
              {/* «Formas de habitar» ya no va (Carlos, 11 dic 2026): repetía la
                  pregunta de «La obra toma forma» y su «Improvisa una
                  respuesta» bajaba a la Salida en vez de abrir el método. En
                  escritorio tampoco está; el pulso vive bajo la pregunta. */}
              {false && comentariosBlock}
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <div className="h-full">
                {quironBlock}
              </div>
              <div className="flex flex-col gap-5">
                {rendernotaAutoral()}
                {renderCollaboratorsSection(activeDefinition.collaborators, activeShowcase ?? 'hdr', true, true)}
                {activePortalExperienceDone && (
                  <button
                    type="button"
                    onClick={handleToggleQuironPrompt}
                    disabled={isQuironUnlocking}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/10 px-6 py-3 text-sm font-semibold text-amber-200 tracking-wide transition hover:bg-amber-500/20 disabled:opacity-50"
                  >
                    {isQuironUnlocking ? 'Procesando…' : '▶ Ver Quirón'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (activeDefinition.type === 'blog-series') {
      const entries = activeDefinition.entries ?? [];
      const renderEntryAction = (entry) => {
        switch (entry.type) {
          case 'internal-reading':
            if (entry.previewMode === 'pdf' && entry.previewPdfUrl) {
              return (
                <>
                  <Button
                    onClick={() => setShowAutoficcionPreview(true)}
                    className="w-full sm:w-auto justify-center"
                  >
                    Leer fragmento
                  </Button>
                  {ECONOMIA_GAT_ENCENDIDA ? (
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.25em] text-amber-100">
                    <span className="inline-flex items-center gap-2 rounded-full border border-amber-200/60 bg-amber-500/15 px-3 py-1 text-amber-50">
                      <Coins size={14} className="text-amber-50" />
                      150 gatokens
                    </span>
                    <span className="text-slate-400">Lectura y desbloqueo del PDF interactivo</span>
                  </div>
                  ) : null}
                </>
              );
            }
            if (entry.previewMode === 'image' && entry.previewImage) {
              return (
                <Button
                  onClick={() =>
                    handleOpenImagePreview({
                      src: entry.previewImage,
                      title: entry.title,
                      description: entry.description,
                    })
                  }
                  className="w-full sm:w-auto justify-center"
                >
                  Ver fragmento
                </Button>
              );
            }
            return entry.contentSlug ? (
              <>
                <Button onClick={() => handleOpenBlogEntry(entry.contentSlug)} className="w-full sm:w-auto justify-center">
                  Leer fragmento
                </Button>
                {ECONOMIA_GAT_ENCENDIDA ? (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.25em] text-amber-100">
                  <span className="inline-flex items-center gap-2 rounded-full border border-amber-200/60 bg-amber-500/15 px-3 py-1 text-amber-50">
                    <Coins size={14} className="text-amber-50" />
                    150 gatokens
                  </span>
                  <span className="text-slate-400">Lectura y desbloqueo del fragmento</span>
                </div>
                ) : null}
              </>
            ) : null;
          case 'purchase-link':
            if (entry.app) {
              return (
                <div className="flex flex-col gap-3">
                  <button
                    type="button"
                    onClick={handleOpenNovelaReserve}
                    disabled={isMerchCheckoutLoading}
                    className="inline-flex w-full items-center justify-center rounded-full border border-purple-400/40 text-purple-200 hover:bg-purple-500/10 px-6 py-2 font-semibold transition"
                  >
                    {isMerchCheckoutLoading ? 'Abriendo checkout...' : 'Comprar edición física'}
                  </button>
                </div>
              );
            }

            return (
              <button
                type="button"
                onClick={handleOpenNovelaReserve}
                disabled={isMerchCheckoutLoading}
                className="inline-flex w-full sm:w-auto items-center justify-center rounded-full border border-purple-400/40 text-purple-200 hover:bg-purple-500/10 px-6 py-2 font-semibold transition"
              >
                {isMerchCheckoutLoading ? 'Abriendo checkout...' : 'Comprar edición'}
              </button>
            );
          case 'qr-scan':
            return (
              <Button
                variant="outline"
                className="border-purple-400/40 text-purple-200 hover:bg-purple-500/10 w-full sm:w-auto justify-center"
                onClick={() =>
                  toast({
                    title: 'Escanea el QR',
                    description: 'Abre la cámara de tu dispositivo y apunta al código para activar la experiencia.',
                  })
                }
              >
                Escanear QR
              </Button>
            );
          default:
            return null;
        }
      };

      return (
        <div className="space-y-10">
          <div>{renderPostDetails()}</div>
          {entries.length > 0 ? (
            activeShowcase === 'miniversoNovela' ? (
              <div className="grid gap-6 md:grid-cols-[3fr_2fr]">
                <div className="h-full space-y-6">
                  {entries.map((entry) => {
                    if (entry.id === 'comentarios-lectores') {
                      return null;
                    }
                    if (entry.type === 'horizontal-gallery') {
                      return (
                        <div
                          key={entry.id}
                          className="md:col-span-2 rounded-2xl border border-white/10 p-6 bg-black/30 space-y-4"
                        >
                          <div className="space-y-2">
                            <h5 className="font-display text-xl text-slate-100">{entry.title}</h5>
                            {entry.description ? (
                              <p className="text-sm text-slate-300/80 leading-relaxed">{entry.description}</p>
                            ) : null}
                          </div>
                          <div className="flex gap-4 overflow-x-auto pb-2">
                            {entry.images?.map((image, index) => (
                              <div
                                key={`${entry.id}-${index}`}
                                className="w-48 h-32 flex-shrink-0 rounded-xl overflow-hidden border border-white/5 bg-black/40"
                              >
                                <img
                                  src={image}
                                  alt={`${entry.title} ${index + 1}`}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    }

                    const imageSrc = entry.previewImage || entry.image;
                    const action = renderEntryAction(entry);

                    return (
                      <motion.div
                        key={entry.id}
                        layout
                        transition={{ duration: 0.35, ease: 'easeInOut' }}
                        className="relative h-full overflow-hidden rounded-2xl border border-white/10 bg-black/30"
                      >
                        {entry.eyebrow === 'Obra de origen' ? renderLibritoDeLaObra() : null}
                        {imageSrc ? (
                          /\.mp4($|\?)/i.test(imageSrc) ? (viajeALaFicha ? null :
                            <video
                              ref={reproducirAlMontar}
                              className="absolute inset-0 h-full w-full object-cover"
                              src={imageSrc}
                              autoPlay
                              muted
                              loop
                              playsInline
                              preload="metadata"
                            />
                          ) : (
                            <img
                              src={imageSrc}
                              alt={entry.title}
                              className="absolute inset-0 h-full w-full object-cover"
                              loading="lazy"
                            />
                          )
                        ) : null}
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/20 via-black/40 to-black/95" />
                        <div className="relative z-10 flex h-full min-h-[30rem] flex-col p-6">
                          <div>
                            {entry.eyebrow ? (
                              <p className="mb-1 text-xs uppercase tracking-[0.35em] text-slate-300/75 [text-shadow:0_1px_10px_rgba(0,0,0,0.9)]">{entry.eyebrow}</p>
                            ) : null}
                            <h5 className="font-display text-2xl text-slate-100 [text-shadow:0_1px_10px_rgba(0,0,0,0.9)]">{entry.title}</h5>
                          </div>
                          <div className="mt-auto space-y-4">
                            {entry.descriptionNode ?? (entry.description ? (
                              <p className="text-sm text-slate-200/90 leading-relaxed whitespace-pre-line">{entry.description}</p>
                            ) : null)}
                            {entry.eyebrow === 'Obra de origen' ? (
                              <div className="flex flex-wrap gap-2">
                                {renderChipsDeLaForma()}
                              </div>
                            ) : null}
                            {entry.snippet ? (
                              <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 space-y-3">
                                <p className="text-xs uppercase tracking-[0.3em] text-purple-300">{entry.snippet.tagline}</p>
                                <div className="flex items-start gap-4">
                                  <div className="shrink-0 flex h-16 w-16 items-center justify-center rounded-xl border border-purple-400/30 bg-purple-900/20">
                                    <QrCode size={32} className="text-purple-300/50" />
                                  </div>
                                  {entry.snippet.text ? (
                                    <p className="text-sm text-slate-200/90 leading-relaxed">{entry.snippet.text}</p>
                                  ) : null}
                                </div>
                              </div>
                            ) : null}
                            {action}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
                <div className="flex flex-col gap-5">
                  {rendernotaAutoral()}
                  {renderCollaboratorsSection(
                    activeDefinition.collaborators,
                    activeShowcase ?? 'hdr',
                    !isVitrinaCarouselViewport,
                    !isVitrinaCarouselViewport
                  )}
                  {/* El botón «Abrir separador inteligente» (arquitectura vieja: el
                      dispositivo se abría aparte una vez «desbloqueado») se retiró el
                      14 oct 2026 a pedido de Carlos: la única entrada es la escena. */}
                </div>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-[3fr_2fr]">
                {entries.map((entry) => {
                  if (entry.id === 'comentarios-lectores') {
                    return null;
                  }
                  if (entry.type === 'horizontal-gallery') {
                    return (
                      <div
                        key={entry.id}
                        className="md:col-span-2 rounded-2xl border border-white/10 p-6 bg-black/30 space-y-4"
                      >
                        <div className="space-y-2">
                          <h5 className="font-display text-xl text-slate-100">{entry.title}</h5>
                          {entry.description ? (
                            <p className="text-sm text-slate-300/80 leading-relaxed">{entry.description}</p>
                          ) : null}
                        </div>
                        <div className="flex gap-4 overflow-x-auto pb-2">
                          {entry.images?.map((image, index) => (
                            <div
                              key={`${entry.id}-${index}`}
                              className="w-48 h-32 flex-shrink-0 rounded-xl overflow-hidden border border-white/5 bg-black/40"
                            >
                              <img
                                src={image}
                                alt={`${entry.title} ${index + 1}`}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  }

                  const imageSrc = entry.previewImage || entry.image;
                  const action = renderEntryAction(entry);

                  return (
                    <div key={entry.id} className="rounded-2xl border border-white/10 p-6 bg-black/30 space-y-4">
                      {imageSrc ? (
                        <div className="rounded-xl overflow-hidden border border-white/5 bg-black/40 h-52 sm:h-64">
                          <img src={imageSrc} alt={entry.title} className="w-full h-full object-cover" loading="lazy" />
                        </div>
                      ) : null}
                      <div className="space-y-2">
                        <h5 className="font-display text-xl text-slate-100">{entry.title}</h5>
                        {entry.description ? (
                          <p className="text-sm text-slate-300/80 leading-relaxed">{entry.description}</p>
                        ) : null}
                      </div>
                      {entry.snippet ? (
                        <div className="rounded-2xl border border-white/10 bg-slate-900/60 p-4 space-y-2">
                          <p className="text-xs uppercase tracking-[0.3em] text-purple-300">{entry.snippet.tagline}</p>
                          {entry.snippet.text ? (
                            <p className="text-sm text-slate-200/90 leading-relaxed">{entry.snippet.text}</p>
                          ) : null}
                        </div>
                      ) : null}
                      {action}
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <p className="text-sm text-slate-400">Muy pronto liberaremos el resto de la serie.</p>
          )}
        </div>
      );
    }

    const videos = activeDefinition.videos ?? [];

    return (
      <div className="space-y-10">
        <div>
          {renderPostDetails(
            'Pronto liberaremos la carta completa de este miniverso. Mientras tanto puedes explorar la galería audiovisual.'
          )}
        </div>

        {videos.length > 0 ? (
          <div>
            <h5 className="font-display text-xl text-slate-100 mb-4">Galería audiovisual</h5>
            <div className="grid gap-6 md:grid-cols-2">
              {videos.map((video, index) => {
                const videoId = video.id || video.url || `video-${index}`;
                return (
                  <div
                    key={video.id || video.url || `video-${index}`}
                    className="rounded-2xl border border-white/10 overflow-hidden bg-black/40 flex flex-col"
                  >
                    <div className="relative aspect-video w-full">
                      {/\.mp4($|\?)/i.test(video.url) ? (
                        <>
                          {isMobileViewport ? (
                            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/55" />
                          ) : null}
                          {renderMobileVideoBadge()}
                          <video
                            src={video.url}
                            title={video.title}
                            className="w-full h-full object-cover bg-black"
                            controls={canUseInlinePlayback(videoId)}
                            onClick={(event) => requestMobileVideoPresentation(event, videoId)}
                            playsInline
                            preload="metadata"
                            poster={video.poster}
                          />
                        </>
                      ) : (
                        <iframe
                          src={video.url}
                          title={video.title}
                          className="w-full h-full"
                          frameBorder="0"
                          allow="autoplay; fullscreen; picture-in-picture"
                        ></iframe>
                      )}
                    </div>
                    <div className="p-4 space-y-1 text-sm text-slate-300">
                      <p className="font-semibold text-slate-100">{video.title}</p>
                      {video.author ? <p>{video.author}</p> : null}
                      {video.duration ? <p className="text-slate-500">Duración: {video.duration}</p> : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
        {activeShowcase === 'copycats' ? (
          <ShowcaseReactionInline
            showcaseId="copycats"
            description="De las nueve formas, ¿esta es una de tus favoritas?"
            title="Opiniones después del corte"
          />
        ) : null}
      </div>
    );
  };

  const renderExplorerBadge = () => {
    if (!explorerBadge.unlocked) {
      return null;
    }
    const badgeStatus = !isAuthenticated ? 'guest' : isSubscriber ? 'subscriber' : 'member';
    const alias =
      user?.user_metadata?.alias ||
      user?.user_metadata?.full_name ||
      user?.user_metadata?.display_name ||
      'Errante anónimo';
    const statusCopy = {
      guest:
        'Inicia sesión para guardar esta insignia, nombrarla y recibir futuras recompensas vinculadas a tu cuenta.',
      member:
        'Tu badge ya está en tu cuenta. Hazte suscriptor para transformar este logro en energía real y recibir recargas automáticas.',
      subscriber: `Recompensa activada. Sumamos ${EXPLORER_BADGE_REWARD} GATokens a tu saldo como agradecimiento.`,
    };
    const cta =
      badgeStatus === 'guest' ? (
        <Button onClick={handleBadgeLogin} className="bg-purple-600/80 hover:bg-purple-600 text-white">
          Iniciar sesión
        </Button>
      ) : badgeStatus === 'member' ? (
        <Button
          onClick={handleBadgeSubscribe}
          variant="outline"
          className="border-amber-300/60 text-amber-200 hover:bg-amber-200/10"
        >
          Dejar huella
        </Button>
      ) : null;

    return (
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        viewport={{ once: true }}
        className="mt-10 rounded-2xl border border-purple-500/40 bg-gradient-to-br from-slate-900/70 to-purple-900/30 p-6 md:p-8 shadow-[0_20px_80px_rgba(115,73,255,0.15)]"
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="flex items-start gap-4 md:gap-6">
            <div className="relative h-16 w-16 rounded-2xl border border-purple-400/40 bg-black/40 flex items-center justify-center">
              <Sparkles className="text-purple-200" size={28} />
              {ECONOMIA_GAT_ENCENDIDA && showBadgeCoins ? (
                <span className="pointer-events-none absolute inset-0">
                  {Array.from({ length: 6 }).map((_, index) => {
                    const endX = (index - 2.5) * 18;
                    const endY = -50 - index * 12;
                    return (
                      <motion.span
                        key={`badge-coin-${index}`}
                        className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-amber-200 to-yellow-500 shadow-[0_0_12px_rgba(250,204,21,0.4)]"
                        initial={{ opacity: 0.95, scale: 0.7, x: 0, y: 0 }}
                        animate={{ opacity: 0, scale: 1.05, x: endX, y: endY, rotate: 100 + index * 24 }}
                        transition={{ duration: 1.05, ease: 'easeOut', delay: index * 0.03 }}
                      />
                    );
                  })}
                </span>
              ) : null}
            </div>
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.35em] text-purple-200/80">Insignia secreta</p>
              <h4 className="font-display text-2xl text-white">{EXPLORER_BADGE_NAME}</h4>
              <p className="text-sm text-slate-300/80 leading-relaxed">
                Leíste los nueve mini-versos autorales y abriste cada portal. {alias} ahora figura en el registro de
                errantes.
              </p>
              <p className="text-xs text-slate-300/70 uppercase tracking-[0.25em]">{statusCopy[badgeStatus]}</p>
              {badgeStatus === 'subscriber' && explorerBadge.rewardClaimed ? (
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/40 bg-emerald-500/10 px-4 py-1 text-[0.65rem] uppercase tracking-[0.35em] text-emerald-200">
                  <Coins size={14} className="text-emerald-200" />
                  +{EXPLORER_BADGE_REWARD} GAT
                </div>
              ) : null}
            </div>
          </div>
          {cta ? <div className="flex-shrink-0">{cta}</div> : null}
        </div>
      </motion.div>
    );
  };

  const showcaseDipToBlackOverlay = typeof document !== 'undefined' && isShowcaseOpenTransitionActive
    ? createPortal(
      <motion.div
        key="showcase-dip-to-black"
        className="fixed inset-0 z-[145] bg-black pointer-events-auto"
        initial={{ opacity: 0 }}
        animate={{
          opacity: showcaseOpenTransition.phase === 'blackout' ? 1 : 0,
        }}
        transition={{
          duration:
            showcaseOpenTransition.phase === 'revealing'
              ? SHOWCASE_OPEN_TRANSITION.revealMs / 1000
              : SHOWCASE_OPEN_TRANSITION.blackoutMs / 1000,
          ease: 'easeInOut',
        }}
      />,
      document.body,
    )
    : null;

  const showcaseOverlay = typeof document !== 'undefined'
    ? createPortal(
      <AnimatePresence>
        {activeDefinition ? (
          <motion.div
            key="showcase-overlay"
            className="fixed inset-0 z-[140] flex items-center justify-center overflow-y-auto overflow-x-hidden overscroll-none"
            initial={fichaDesdeElVestibulo ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="absolute inset-0 bg-gradient-to-b from-black/95 via-slate-950/90 to-black/95"
              data-fondo-de-la-ficha
              initial={fichaDesdeElVestibulo ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={isMobileViewport ? handleCloseShowcase : undefined}
            />
            <div
              className="pointer-events-none absolute inset-0 opacity-95 mix-blend-screen"
              aria-hidden="true"
              style={{
                backgroundImage:
                  'radial-gradient(7px 7px at 7% 10%, rgba(248,250,252,0.82), transparent 75%),' +
                  'radial-gradient(7px 7px at 13% 24%, rgba(241,245,249,0.68), transparent 78%),' +
                  'radial-gradient(17px 17px at 21% 42%, rgba(255,255,255,0.52), transparent 76%),' +
                  'radial-gradient(7px 7px at 30% 17%, rgba(226,232,240,0.66), transparent 77%),' +
                  'radial-gradient(7px 7px at 39% 60%, rgba(241,245,249,0.62), transparent 78%),' +
                  'radial-gradient(17px 17px at 47% 31%, rgba(255,255,255,0.5), transparent 99%),' +
                  'radial-gradient(7px 7px at 54% 14%, rgba(241,245,249,0.62), transparent 77%),' +
                  'radial-gradient(7px 7px at 62% 46%, rgba(226,232,240,0.66), transparent 78%),' +
                  'radial-gradient(7px 7px at 70% 20%, rgba(255,255,255,0.46), transparent 76%),' +
                  'radial-gradient(7px 7px at 79% 64%, rgba(241,245,249,0.62), transparent 77%),' +
                  'radial-gradient(13px 13px at 87% 36%, rgba(226,232,240,0.66), transparent 78%),' +
                  'radial-gradient(7px 7px at 93% 78%, rgba(255,255,255,0.45), transparent 76%),' +
                  'radial-gradient(7px 7px at 17% 76%, rgba(248,250,252,0.55), transparent 76%),' +
                  'radial-gradient(15px 15px at 44% 84%, rgba(241,245,249,0.5), transparent 77%),' +
                  'radial-gradient(9px 9px at 74% 86%, rgba(226,232,240,0.54), transparent 78%)',
              }}
            />
            <div
              className="pointer-events-none absolute inset-0 opacity-78 mix-blend-screen star-pulse"
              aria-hidden="true"
              style={{
                backgroundImage:
                  'radial-gradient(7px 7px at 9% 20%, rgba(255,255,255,0.82), transparent 78%),' +
                  'radial-gradient(7px 7px at 25% 67%, rgba(241,245,249,0.68), transparent 78%),' +
                  'radial-gradient(7px 7px at 57% 16%, rgba(226,232,240,0.72), transparent 78%),' +
                  'radial-gradient(7px 7px at 73% 70%, rgba(255,255,255,0.62), transparent 78%),' +
                  'radial-gradient(7px 7px at 90% 29%, rgba(241,245,249,0.68), transparent 78%),' +
                  'radial-gradient(7px 7px at 49% 82%, rgba(248,250,252,0.58), transparent 78%)',
              }}
            />
            <div
              className="pointer-events-none absolute inset-0 opacity-48"
              aria-hidden="true"
              style={{
                background:
                  'radial-gradient(circle at center, rgba(0,0,0,0.52) 0%, rgba(0,0,0,0.2) 36%, rgba(0,0,0,0.78) 100%)',
              }}
            />
            <div
              className="pointer-events-none absolute inset-0 opacity-28 mix-blend-screen"
              aria-hidden="true"
              style={{
                background:
                  'radial-gradient(circle at 50% 50%, rgba(190,170,255,0.22) 0%, rgba(190,170,255,0.06) 34%, rgba(0,0,0,0) 58%)',
              }}
            />
            <motion.div
              ref={showcaseRef}
              data-ficha-del-miniverso
              data-pulso-a-la-vista={pulsoDeLaFicha === activeShowcase ? '' : undefined}
              data-metodo-entrando={metodo.entrando ? '' : undefined}
              data-metodo-saliendo={volteandoAlMiniverso ? '' : undefined}
              data-ficha-volviendo={fichaVolviendo ? '' : undefined}
              data-metodo-emblema-se-va={metodo.emblemaSeVa ? '' : undefined}
              data-metodo-en-la-ficha={metodo.activo ? metodo.paso : undefined}
              data-metodo-con-autor={conAutor ? '' : undefined}
              className="relative z-10 my-10 w-[calc(100vw-2.5rem)] max-w-6xl lg:max-h-[88vh] rounded-[28px] border border-white/15 bg-slate-950/55 backdrop-blur-2xl shadow-[0_35px_120px_rgba(0,0,0,0.65)] flex flex-col"
              initial={fichaDesdeElVestibulo ? false : { scale: 0.96, opacity: 0, y: 18 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 18 }}
              transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            >
              {/* Cuadro 4 (30 nov 2026): el video del autor en el espacio de la
                  obra de origen, encima de lo que ya hay. */}
              {obraDeOrigenEl ? createPortal(<div data-autor-en-la-obra>{piezaDelFoco('video')}</div>, obraDeOrigenEl) : null}
              {/* Terminada la escena (con gesto o «sin gesto») y todavía en la
                  puerta, la ficha pide «El foco cambia» como lo pide la
                  tarjeta: la caja de En el foco, montada y escondida, trae la
                  recomendación; con ella el método pasa al autor (9 dic 2026:
                  la ficha se quedaba en la puerta). */}
              {metodo.activo && metodo.paso === 'puerta' && metodo.registro.l2_escena_terminada ? (
                <div hidden aria-hidden="true" data-pide-el-foco>{piezaDelFoco('caja')}</div>
              ) : null}
              {/* Los cómplices, dentro de la obra de origen (escritorio; fuera
                  mientras el método va en la ficha). */}
              {obraParaComplices && !metodo.activo && !fichaEnSuPagina ? createPortal(
                <ComplicesEnLaObra
                  key={`${activeShowcase}-${obraCardIndex}`}
                  complices={(activeDefinition?.collaboratorsByCard ? activeDefinition.collaboratorsByCard[obraCardIndex] : activeDefinition?.collaborators) ?? []}
                  caja={obraParaComplices.caja}
                  tituloDeLaObra={obraParaComplices.titulo}
                />,
                obraParaComplices.caja,
              ) : null}
              <div className="flex-1 overflow-y-auto p-6 md:p-10 md:pt-6 max-h-[88vh] lg:max-h-none" data-desplazable-de-la-ficha>
              <div className="flex items-center justify-end gap-3 mb-6" data-fila-de-arriba-de-la-ficha>
                <AnimatePresence>
                  {ECONOMIA_GAT_ENCENDIDA && showL3RewardChip && (
                    <motion.span
                      key="l3-reward-chip"
                      className="mr-auto rounded-full border border-amber-300/40 bg-amber-500/10 px-3 py-1 text-xs uppercase tracking-[0.3em] text-amber-200 shadow-[0_4px_16px_rgba(0,0,0,0.3)]"
                      initial={{ opacity: 0, scale: 0.85, x: -8 }}
                      animate={{ opacity: 1, scale: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.9, x: -6 }}
                      transition={{ type: 'spring', stiffness: 280, damping: 22 }}
                    >
                      GAT transferido
                    </motion.span>
                  )}
                </AnimatePresence>
                {/* Sin bocina desde el 19 nov 2026 (Carlos: «Ya no creo que
                    tenga caso conservar el botón de la bocina»); la música la
                    detiene el video del autor. */}
                <button
                  onClick={cerrarLaFichaConLaFlecha}
                  className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200/90 hover:border-purple-300/40 hover:text-white transition"
                  aria-label="Cerrar vitrina"
                >
                  <ArrowLeft size={14} />
                </button>
              </div>
              <div className={`rounded-[2.5rem] border border-white/10 bg-gradient-to-br from-slate-900/85 via-black/60 ${SHOWCASE_CARD_GRADIENT[activeShowcase] ?? 'to-slate-800/20'} shadow-[0_25px_65px_rgba(15,23,42,0.65)] mb-6`} data-tarjeta-de-la-ficha data-pide-cuenta={tigreEnLaFicha ? '' : undefined}>
                <div className="grid gap-10 p-6 sm:p-8 lg:p-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                  <div className="space-y-6">
                    {/* Sin cuenta y con otra forma sin terminar, el bloque de la
                        forma cede su lugar al tigre mientras tanto (index.css,
                        «La ficha pide la cuenta»). */}
                    {tigreEnLaFicha ? <div aria-hidden="true" data-tigre-de-la-cuenta /> : null}
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex min-w-0 items-center gap-4" data-cabecera-de-la-ficha>
                        <MiniverseIconBadge formatId={activeShowcase} />
                        <div className="min-w-0 space-y-3">
                          <p className={`text-xs uppercase tracking-[0.4em] ${SHOWCASE_EYEBROW_COLOR[activeShowcase] ?? 'text-slate-400/70'}`}>#Miniversos</p>
                          <h3 className="font-display text-3xl leading-tight text-white md:text-4xl"><TituloQueSeRevuelve key={activeShowcase} texto={activeDefinition?.label ?? ''} activo={Boolean(activeShowcase)} demora={fichaDesdeElVestibulo ? 1300 : 0} /></h3>
                        </div>
                      </div>
                      {/* En escritorio el cierre sube a la esquina donde estuvo
                          el librito, junto al título (Carlos, 18 nov 2026).
                          Antes iba al fondo de la ficha, al final del scroll.
                          En teléfono sigue arriba, fuera de la tarjeta. La
                          bocina se quitó el 19 nov 2026. */}
                      <div className="hidden shrink-0 items-center gap-2 lg:flex" data-controles-de-la-ficha>
                        <button
                          onClick={cerrarLaFichaConLaFlecha}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200/90 hover:border-purple-300/40 hover:text-white transition"
                          aria-label="Cerrar vitrina"
                        >
                          <ArrowLeft size={14} />
                        </button>
                      </div>
                    </div>
                    {metodo.activo ? (
                      <CampoDeLaIntuicion metodo={metodo} />
                    ) : (
                    <div className="space-y-4 text-lg text-slate-200/85 leading-relaxed font-light" data-copy-de-la-ficha>
                      {activeDefinition.introNode ?? <p>{activeDefinition.intro}</p>}
                      {activeDefinition.narrative?.map((paragraph, index) => (
                        <p key={`narrative-paragraph-${index}`} className="text-sm text-slate-300/90 leading-relaxed">
                          {paragraph}
                        </p>
                      ))}
                    </div>
                    )}
                    {metodo.activo ? (
                      <FirmaOPuerta metodo={metodo} portal={SHOWCASE_TO_PORTAL[activeShowcase]} prosa={LEVEL2_QUESTIONS[SHOWCASE_TO_PORTAL[activeShowcase]]?.preview ?? null} onHabitar={habitarDesdeLaFicha} />
                    ) : renderDeviceInfoDesktop('AL ENTRAR EN ESCENA…')}
                    {/* Sin «Colaboradores» en cuanto el método está en la ficha
                        (Carlos, 2 dic 2026, noche). */}
                    <div className={metodo.activo ? 'hidden' : 'hidden lg:block'}>
                      {activeDefinition.type === 'movement-ritual' ? (
                        <div className="rounded-2xl border border-white/10 bg-black/20 px-5 py-4 space-y-3">
                          <div className="flex items-center justify-between gap-3">
                            <div className="inline-flex items-center gap-3">
                              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/5 text-slate-200 shadow-[0_0_18px_rgba(148,163,184,0.22)]">
                                <User size={16} />
                              </span>
                              <p className="text-[11px] uppercase tracking-[0.32em] text-slate-300/85">Colaboradores</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setIsMovementCreditsOpen((prev) => !prev)}
                              className="text-xs uppercase tracking-[0.3em] text-slate-300 hover:text-white transition"
                            >
                              {isMovementCreditsOpen ? 'Ocultar' : 'Abrir'}
                            </button>
                          </div>
                          {isMovementCreditsOpen ? (
                            <div className="space-y-4">
                              <p className="text-sm font-semibold text-slate-100">Colaboradores que buscamos</p>
                              <ul className="space-y-2 text-sm text-slate-300/90">
                                {MOVEMENT_COLLABORATOR_CALL_ITEMS.map((item) => (
                                  <li key={`movement-collab-hdr-${item}`} className="flex items-start gap-2">
                                    <span className="mt-1 text-purple-300">•</span>
                                    <span>{item}</span>
                                  </li>
                                ))}
                              </ul>
                              <div className="flex justify-end">
                                <Button
                                  type="button"
                                  onClick={() => handleIrALaSalida()}
                                  className="w-full justify-center bg-gradient-to-r from-emerald-500/90 to-emerald-600/90 text-white hover:from-emerald-400/90 hover:to-emerald-500/90 sm:w-auto"
                                >
                                  Convocatoria abierta
                                </Button>
                              </div>
                            </div>
                          ) : null}
                        </div>
                      ) : (activeShowcase === 'lataza' || activeShowcase === 'miniversos' || activeShowcase === 'copycats' || activeShowcase === 'miniversoGrafico' || activeShowcase === 'miniversoNovela' || activeShowcase === 'miniversoSonoro') ? null : renderCollaboratorsSection(
                          activeDefinition.collaborators,
                          activeShowcase ?? 'hdr',
                          true,
                          true
                        )}
                    </div>
                  </div>
                  <div className="flex flex-col gap-4">
                    <div className="lg:hidden">
                      {renderCollaboratorsSection(
                        activeShowcase === 'lataza' && activeDefinition.collaboratorsByCard
                          ? activeDefinition.collaboratorsByCard[obraCardIndex]
                          : activeDefinition.collaborators,
                        activeShowcase ?? 'hdr'
                      )}
                    </div>
                    {activeDefinition.type === 'tragedia' ? (
                      <>
                        <div className="mb-1">
                          <h4 className="font-display text-2xl question-heading-voice ficha-duda-titulo">La obra toma forma
                          </h4>
                        </div>
                        <VitranaQuestionReveal
                          question={activePortalL1Done ? (buildL1Acknowledgment('obra', activePortalL2Answer) ?? LEVEL2_QUESTIONS['obra']?.question ?? VITRANA_QUESTION_BY_SHOWCASE['miniversos']) : VITRANA_QUESTION_BY_SHOWCASE['miniversos']}
                          buttonLabel={activePortalL1Done ? 'Sigue donde quedaste →' : undefined}
                          enLaFicha
                          onPulso={dejarElPulsoALaVista}
                          pulsoALaVista={pulsoDeLaFicha === activeShowcase}
                          reemplazo={recuadroDeLaCuenta ?? (metodo.activo ? <RecuadroDelMetodo metodo={metodo} portal={SHOWCASE_TO_PORTAL[activeShowcase]} question={VITRANA_QUESTION_BY_SHOWCASE[activeShowcase]} /> : null)}
                          autoReveal={activePortalL1Done}
                          portal="obra"
                          l2Done={activePortalL2Done}
                          l3Done={activePortalL3Done}
                          l3Step3={activePortalL3Step3}
                          bitacoraCompleted={activePortalBitacoraDone}
                          onAnswer={() => handleAnswerResonance(setIsDramaResonanceOpen)}
                          onReveal={alDestaparLaPregunta}
                          label=""
                        />
                        {activeShowcase === 'miniversos' ? (
                          <ShowcaseReactionInline
                            showcaseId="miniversos"
                            description="De las nueve formas, ¿esta es una de tus favoritas?"
                            buttonLabel="¡Déjanos un pulso!"
                            bounceKey={heartBounceKey}
                          />
                        ) : null}
                        <ResonanceModal
                          key="obra"
                          open={isDramaResonanceOpen}
                          onClose={() => { setIsDramaResonanceOpen(false); refreshActivePortalL1(); }}
                          question={VITRANA_QUESTION_BY_SHOWCASE['miniversos']}
                          portal="obra"
                          onOpenNarrative={() => setIsNarrativeDramaOpen(true)}
                          narrativeCTALabel="✦ Entrar al drama"
                          onNavigateToRecommendation={saltarALaTarjeta}
                          isMobileViewport={isMobileViewport}
                          onRequireLogin={() => setShowMobilePortalLogin(true)}
                          onBeforeNavigate={handleCloseShowcase}
                        />
                      </>
                    ) : activeShowcase === 'miniversoNovela' ? (
                      <>
                        <div className="mb-1">
                          <h4 className="font-display text-2xl question-heading-voice ficha-duda-titulo">La obra toma forma
                          </h4>
                        </div>
                        <VitranaQuestionReveal
                          question={activePortalL1Done ? (buildL1Acknowledgment('literatura', activePortalL2Answer) ?? LEVEL2_QUESTIONS['literatura']?.question ?? VITRANA_QUESTION_BY_SHOWCASE['miniversoNovela']) : VITRANA_QUESTION_BY_SHOWCASE['miniversoNovela']}
                          buttonLabel={activePortalL1Done ? 'Sigue donde quedaste →' : undefined}
                          enLaFicha
                          onPulso={dejarElPulsoALaVista}
                          pulsoALaVista={pulsoDeLaFicha === activeShowcase}
                          reemplazo={recuadroDeLaCuenta ?? (metodo.activo ? <RecuadroDelMetodo metodo={metodo} portal={SHOWCASE_TO_PORTAL[activeShowcase]} question={VITRANA_QUESTION_BY_SHOWCASE[activeShowcase]} /> : null)}
                          autoReveal={activePortalL1Done}
                          portal="literatura"
                          l2Done={activePortalL2Done}
                          l3Done={activePortalL3Done}
                          l3Step3={activePortalL3Step3}
                          bitacoraCompleted={activePortalBitacoraDone}
                          onAnswer={() => handleAnswerResonance(setIsLiteraturaResonanceOpen)}
                          onReveal={alDestaparLaPregunta}
                          label=""
                        />
                        <ShowcaseReactionInline
                          showcaseId="miniversoNovela"
                          description="De las nueve formas, ¿esta es una de tus favoritas?"
                          buttonLabel="¡Déjanos un pulso!"
                          bounceKey={heartBounceKey}
                        />
                        <ResonanceModal
                          key="literatura"
                          open={isLiteraturaResonanceOpen}
                          onClose={() => { setIsLiteraturaResonanceOpen(false); refreshActivePortalL1(); }}
                          question={VITRANA_QUESTION_BY_SHOWCASE['miniversoNovela']}
                          portal="literatura"
                          onOpenNarrative={() => setShowLiteraturaApp(true)}
                          narrativeCTALabel="📖 Activar artefacto"
                          onNavigateToRecommendation={saltarALaTarjeta}
                          isMobileViewport={isMobileViewport}
                          onRequireLogin={() => setShowMobilePortalLogin(true)}
                          onBeforeNavigate={handleCloseShowcase}
                        />
                      </>
                    ) : activeShowcase === 'lataza' ? (
                      <>
                        <div className="mb-1">
                          <h4 className="font-display text-2xl question-heading-voice ficha-duda-titulo">La obra toma forma
                          </h4>
                        </div>
                        <VitranaQuestionReveal
                          question={activePortalL1Done ? (buildL1Acknowledgment('artesanias', activePortalL2Answer) ?? LEVEL2_QUESTIONS['artesanias']?.question ?? VITRANA_QUESTION_BY_SHOWCASE['lataza']) : VITRANA_QUESTION_BY_SHOWCASE['lataza']}
                          buttonLabel={activePortalL1Done ? 'Sigue donde quedaste →' : undefined}
                          enLaFicha
                          onPulso={dejarElPulsoALaVista}
                          pulsoALaVista={pulsoDeLaFicha === activeShowcase}
                          reemplazo={recuadroDeLaCuenta ?? (metodo.activo ? <RecuadroDelMetodo metodo={metodo} portal={SHOWCASE_TO_PORTAL[activeShowcase]} question={VITRANA_QUESTION_BY_SHOWCASE[activeShowcase]} /> : null)}
                          autoReveal={activePortalL1Done}
                          portal="artesanias"
                          l2Done={activePortalL2Done}
                          l3Done={activePortalL3Done}
                          l3Step3={activePortalL3Step3}
                          bitacoraCompleted={activePortalBitacoraDone}
                          onAnswer={() => handleAnswerResonance(setIsArtesaniasResonanceOpen)}
                          onReveal={alDestaparLaPregunta}
                          label=""
                        />
                        <ShowcaseReactionInline
                          showcaseId="lataza"
                          description="De las nueve formas, ¿esta es una de tus favoritas?"
                          buttonLabel="¡Déjanos un pulso!"
                          bounceKey={heartBounceKey}
                        />
                        <ResonanceModal
                          key="artesanias"
                          open={isArtesaniasResonanceOpen}
                          onClose={() => { setIsArtesaniasResonanceOpen(false); refreshActivePortalL1(); }}
                          question={VITRANA_QUESTION_BY_SHOWCASE['lataza']}
                          portal="artesanias"
                          onOpenNarrative={handleActivateAR}
                          narrativeCTALabel="✦ Activa tu taza"
                          onNavigateToRecommendation={saltarALaTarjeta}
                          isMobileViewport={isMobileViewport}
                          onRequireLogin={() => setShowMobilePortalLogin(true)}
                          onBeforeNavigate={handleCloseShowcase}
                        />
                      </>
                    ) : activeShowcase === 'miniversoGrafico' ? (
                      <>
                        <div className="mb-1">
                          <h4 className="font-display text-2xl question-heading-voice ficha-duda-titulo">La obra toma forma
                          </h4>
                        </div>
                        <VitranaQuestionReveal
                          question={activePortalL1Done ? (buildL1Acknowledgment('grafico', activePortalL2Answer) ?? LEVEL2_QUESTIONS['grafico']?.question ?? VITRANA_QUESTION_BY_SHOWCASE['miniversoGrafico']) : VITRANA_QUESTION_BY_SHOWCASE['miniversoGrafico']}
                          buttonLabel={activePortalL1Done ? 'Sigue donde quedaste →' : undefined}
                          enLaFicha
                          onPulso={dejarElPulsoALaVista}
                          pulsoALaVista={pulsoDeLaFicha === activeShowcase}
                          reemplazo={recuadroDeLaCuenta ?? (metodo.activo ? <RecuadroDelMetodo metodo={metodo} portal={SHOWCASE_TO_PORTAL[activeShowcase]} question={VITRANA_QUESTION_BY_SHOWCASE[activeShowcase]} /> : null)}
                          autoReveal={activePortalL1Done}
                          portal="grafico"
                          l2Done={activePortalL2Done}
                          l3Done={activePortalL3Done}
                          l3Step3={activePortalL3Step3}
                          bitacoraCompleted={activePortalBitacoraDone}
                          onAnswer={() => handleAnswerResonance(setIsGraficosResonanceOpen)}
                          onReveal={alDestaparLaPregunta}
                          label=""
                        />
                        <ShowcaseReactionInline
                          showcaseId="miniversoGrafico"
                          description="De las nueve formas, ¿esta es una de tus favoritas?"
                          buttonLabel="¡Déjanos un pulso!"
                          bounceKey={heartBounceKey}
                        />
                        <ResonanceModal
                          key="grafico"
                          open={isGraficosResonanceOpen}
                          onClose={() => { setIsGraficosResonanceOpen(false); refreshActivePortalL1(); }}
                          question={VITRANA_QUESTION_BY_SHOWCASE['miniversoGrafico']}
                          portal="grafico"
                          onOpenNarrative={() => { const sw = activeDefinition.swipeShowcases?.[0]; if (sw) handleOpenGraphicSwipe(sw); }}
                          narrativeCTALabel="✦ Ver el swipe"
                          onNavigateToRecommendation={saltarALaTarjeta}
                          onL2QuestionReady={handlePdfAftercareClose}
                          isMobileViewport={isMobileViewport}
                          onRequireLogin={() => setShowMobilePortalLogin(true)}
                          onBeforeNavigate={handleCloseShowcase}
                        />
                      </>
                    ) : activeShowcase === 'copycats' ? (
                      <>
                        <div className="mb-1">
                          <h4 className="font-display text-2xl question-heading-voice ficha-duda-titulo">La obra toma forma
                          </h4>
                        </div>
                        <VitranaQuestionReveal
                          question={activePortalL1Done ? (buildL1Acknowledgment('cine', activePortalL2Answer) ?? LEVEL2_QUESTIONS['cine']?.question ?? VITRANA_QUESTION_BY_SHOWCASE['cine']) : VITRANA_QUESTION_BY_SHOWCASE['cine']}
                          buttonLabel={activePortalL1Done ? 'Sigue donde quedaste →' : undefined}
                          enLaFicha
                          onPulso={dejarElPulsoALaVista}
                          pulsoALaVista={pulsoDeLaFicha === activeShowcase}
                          reemplazo={recuadroDeLaCuenta ?? (metodo.activo ? <RecuadroDelMetodo metodo={metodo} portal={SHOWCASE_TO_PORTAL[activeShowcase]} question={VITRANA_QUESTION_BY_SHOWCASE[activeShowcase]} /> : null)}
                          autoReveal={activePortalL1Done}
                          portal="cine"
                          l2Done={activePortalL2Done}
                          l3Done={activePortalL3Done}
                          l3Step3={activePortalL3Step3}
                          bitacoraCompleted={activePortalBitacoraDone}
                          onAnswer={() => handleAnswerResonance(setIsCineResonanceOpen)}
                          onReveal={alDestaparLaPregunta}
                          label=""
                        />
                        <ShowcaseReactionInline
                          showcaseId="copycats"
                          description="De las nueve formas, ¿esta es una de tus favoritas?"
                          buttonLabel="¡Déjanos un pulso!"
                          bounceKey={heartBounceKey}
                        />
                        <ResonanceModal
                          key="cine"
                          open={isCineResonanceOpen}
                          onClose={() => { setIsCineResonanceOpen(false); refreshActivePortalL1(); }}
                          question={VITRANA_QUESTION_BY_SHOWCASE['cine']}
                          portal="cine"
                          onOpenNarrative={handleToggleQuironPrompt}
                          narrativeCTALabel="▶ Ver Quirón"
                          onNavigateToRecommendation={saltarALaTarjeta}
                          isMobileViewport={isMobileViewport}
                          onRequireLogin={() => setShowMobilePortalLogin(true)}
                          onBeforeNavigate={handleCloseShowcase}
                        />
                      </>
                    ) : activeShowcase === 'miniversoSonoro' ? (
                      <>
                        <div className="mb-1">
                          <h4 className="font-display text-2xl question-heading-voice ficha-duda-titulo">La obra toma forma
                          </h4>
                        </div>
                        <VitranaQuestionReveal
                          question={activePortalL1Done ? (buildL1Acknowledgment('sonoridades', activePortalL2Answer) ?? LEVEL2_QUESTIONS['sonoridades']?.question ?? VITRANA_QUESTION_BY_SHOWCASE['miniversoSonoro']) : VITRANA_QUESTION_BY_SHOWCASE['miniversoSonoro']}
                          buttonLabel={activePortalL1Done ? 'Sigue donde quedaste →' : undefined}
                          enLaFicha
                          onPulso={dejarElPulsoALaVista}
                          pulsoALaVista={pulsoDeLaFicha === activeShowcase}
                          reemplazo={recuadroDeLaCuenta ?? (metodo.activo ? <RecuadroDelMetodo metodo={metodo} portal={SHOWCASE_TO_PORTAL[activeShowcase]} question={VITRANA_QUESTION_BY_SHOWCASE[activeShowcase]} /> : null)}
                          autoReveal={activePortalL1Done}
                          portal="sonoridades"
                          l2Done={activePortalL2Done}
                          l3Done={activePortalL3Done}
                          l3Step3={activePortalL3Step3}
                          bitacoraCompleted={activePortalBitacoraDone}
                          onAnswer={() => handleAnswerResonance(setIsSonoroResonanceOpen)}
                          onReveal={alDestaparLaPregunta}
                          label=""
                        />
                        <ShowcaseReactionInline
                          showcaseId="miniversoSonoro"
                          description="De las nueve formas, ¿esta es una de tus favoritas?"
                          buttonLabel="¡Déjanos un pulso!"
                          bounceKey={heartBounceKey}
                        />
                        <ResonanceModal
                          key="sonoridades"
                          open={isSonoroResonanceOpen}
                          onClose={() => { setIsSonoroResonanceOpen(false); refreshActivePortalL1(); }}
                          question={VITRANA_QUESTION_BY_SHOWCASE['miniversoSonoro']}
                          portal="sonoridades"
                          onOpenNarrative={handleSonoroEnter}
                          narrativeCTALabel="✦ Escuchar ahora"
                          onNavigateToRecommendation={saltarALaTarjeta}
                          isMobileViewport={isMobileViewport}
                          onRequireLogin={() => setShowMobilePortalLogin(true)}
                          onBeforeNavigate={handleCloseShowcase}
                        />
                      </>
                    ) : activeShowcase === 'miniversoMovimiento' ? (
                      <>
                        <div className="mb-1">
                          <h4 className="font-display text-2xl question-heading-voice ficha-duda-titulo">La obra toma forma
                          </h4>
                        </div>
                        <VitranaQuestionReveal
                          question={activePortalL1Done ? (buildL1Acknowledgment('movimiento', activePortalL2Answer) ?? LEVEL2_QUESTIONS['movimiento']?.question ?? VITRANA_QUESTION_BY_SHOWCASE['miniversoMovimiento']) : VITRANA_QUESTION_BY_SHOWCASE['miniversoMovimiento']}
                          buttonLabel={activePortalL1Done ? 'Sigue donde quedaste →' : undefined}
                          enLaFicha
                          onPulso={dejarElPulsoALaVista}
                          pulsoALaVista={pulsoDeLaFicha === activeShowcase}
                          reemplazo={recuadroDeLaCuenta ?? (metodo.activo ? <RecuadroDelMetodo metodo={metodo} portal={SHOWCASE_TO_PORTAL[activeShowcase]} question={VITRANA_QUESTION_BY_SHOWCASE[activeShowcase]} /> : null)}
                          autoReveal={activePortalL1Done}
                          portal="movimiento"
                          l2Done={activePortalL2Done}
                          l3Done={activePortalL3Done}
                          l3Step3={activePortalL3Step3}
                          bitacoraCompleted={activePortalBitacoraDone}
                          onAnswer={() => handleAnswerResonance(setIsMovimientoResonanceOpen)}
                          onReveal={alDestaparLaPregunta}
                          label=""
                        />
                        <ShowcaseReactionInline
                          showcaseId="miniversoMovimiento"
                          description="De las nueve formas, ¿esta es una de tus favoritas?"
                          buttonLabel="¡Déjanos un pulso!"
                          bounceKey={heartBounceKey}
                        />
                        <ResonanceModal
                          key="movimiento"
                          open={isMovimientoResonanceOpen}
                          onClose={() => { setIsMovimientoResonanceOpen(false); refreshActivePortalL1(); }}
                          question={VITRANA_QUESTION_BY_SHOWCASE['miniversoMovimiento']}
                          portal="movimiento"
                          onOpenNarrative={() => handleIrALaSalida()}
                          narrativeCTALabel="✦ Ver los talleres"
                          onNavigateToRecommendation={saltarALaTarjeta}
                          isMobileViewport={isMobileViewport}
                          onRequireLogin={() => setShowMobilePortalLogin(true)}
                          onBeforeNavigate={handleCloseShowcase}
                        />
                      </>
                    ) : activeShowcase === 'apps' ? (
                      <>
                        <div className="mb-1">
                          <h4 className="font-display text-2xl question-heading-voice ficha-duda-titulo">La obra toma forma
                          </h4>
                        </div>
                        <VitranaQuestionReveal
                          question={activePortalL1Done ? (buildL1Acknowledgment('juegos', activePortalL2Answer) ?? LEVEL2_QUESTIONS['juegos']?.question ?? VITRANA_QUESTION_BY_SHOWCASE['apps']) : VITRANA_QUESTION_BY_SHOWCASE['apps']}
                          buttonLabel={activePortalL1Done ? 'Sigue donde quedaste →' : undefined}
                          enLaFicha
                          onPulso={dejarElPulsoALaVista}
                          pulsoALaVista={pulsoDeLaFicha === activeShowcase}
                          reemplazo={recuadroDeLaCuenta ?? (metodo.activo ? <RecuadroDelMetodo metodo={metodo} portal={SHOWCASE_TO_PORTAL[activeShowcase]} question={VITRANA_QUESTION_BY_SHOWCASE[activeShowcase]} /> : null)}
                          autoReveal={activePortalL1Done}
                          portal="juegos"
                          l2Done={activePortalL2Done}
                          l3Done={activePortalL3Done}
                          l3Step3={activePortalL3Step3}
                          bitacoraCompleted={activePortalBitacoraDone}
                          onAnswer={() => handleAnswerResonance(setIsJuegosResonanceOpen)}
                          onReveal={alDestaparLaPregunta}
                          label=""
                        />
                        <ShowcaseReactionInline
                          showcaseId="apps"
                          description="De las nueve formas, ¿esta es una de tus favoritas?"
                          buttonLabel="¡Déjanos un pulso!"
                          bounceKey={heartBounceKey}
                        />
                        <ResonanceModal
                          key="juegos"
                          open={isJuegosResonanceOpen}
                          onClose={() => { setIsJuegosResonanceOpen(false); refreshActivePortalL1(); }}
                          question={VITRANA_QUESTION_BY_SHOWCASE['apps']}
                          portal="juegos"
                          onOpenNarrative={() => { const u = sanitizeExternalHttpUrl(activeDefinition.liveExperience?.url); if (u) window.open(u, '_blank'); }}
                          narrativeCTALabel={activeDefinition.liveExperience?.ctaLabel || '✦ Abrir la app'}
                          onNavigateToRecommendation={saltarALaTarjeta}
                          isMobileViewport={isMobileViewport}
                          onRequireLogin={() => setShowMobilePortalLogin(true)}
                          onBeforeNavigate={handleCloseShowcase}
                        />
                      </>
                    ) : activeShowcase === 'oraculo' ? (
                      <>
                        <div className="mb-1">
                          <h4 className="font-display text-2xl question-heading-voice ficha-duda-titulo">La obra toma forma
                          </h4>
                        </div>
                        <VitranaQuestionReveal
                          question={activePortalL1Done ? (buildL1Acknowledgment('oraculo', activePortalL2Answer) ?? LEVEL2_QUESTIONS['oraculo']?.question ?? VITRANA_QUESTION_BY_SHOWCASE['oraculo']) : VITRANA_QUESTION_BY_SHOWCASE['oraculo']}
                          buttonLabel={activePortalL1Done ? 'Sigue donde quedaste →' : undefined}
                          enLaFicha
                          onPulso={dejarElPulsoALaVista}
                          pulsoALaVista={pulsoDeLaFicha === activeShowcase}
                          reemplazo={recuadroDeLaCuenta ?? (metodo.activo ? <RecuadroDelMetodo metodo={metodo} portal={SHOWCASE_TO_PORTAL[activeShowcase]} question={VITRANA_QUESTION_BY_SHOWCASE[activeShowcase]} /> : null)}
                          autoReveal={activePortalL1Done}
                          portal="oraculo"
                          l2Done={activePortalL2Done}
                          l3Done={activePortalL3Done}
                          l3Step3={activePortalL3Step3}
                          bitacoraCompleted={activePortalBitacoraDone}
                          onAnswer={() => handleAnswerResonance(setIsOraculoResonanceOpen)}
                          onReveal={alDestaparLaPregunta}
                          label=""
                        />
                        <ShowcaseReactionInline
                          showcaseId="oraculo"
                          description="De las nueve formas, ¿esta es una de tus favoritas?"
                          buttonLabel="¡Déjanos un pulso!"
                          bounceKey={heartBounceKey}
                        />
                        <ResonanceModal
                          key="oraculo"
                          open={isOraculoResonanceOpen}
                          onClose={() => { setIsOraculoResonanceOpen(false); refreshActivePortalL1(); }}
                          question={VITRANA_QUESTION_BY_SHOWCASE['oraculo']}
                          portal="oraculo"
                          onOpenNarrative={handleOpenOraculo}
                          narrativeCTALabel={activeDefinition.ctaLabel || '✦ Explorar'}
                          onNavigateToRecommendation={saltarALaTarjeta}
                          isMobileViewport={isMobileViewport}
                          onRequireLogin={() => setShowMobilePortalLogin(true)}
                          onBeforeNavigate={handleCloseShowcase}
                        />
                      </>
                    ) : (
                      <>
                        {renderDeviceInfoDesktop()}
                        {rendernotaAutoral()}
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div>{renderShowcaseContent()}</div>
              {activeDefinition.iaProfile ? (
                <div className="lg:hidden mt-4">
                  <IAInsightCard
                    {...activeDefinition.iaProfile}
                    {...(() => { const p = fichaEnPasado(SHOWCASE_TO_PORTAL[activeShowcase]); return p ? { title: p.title, notes: p.notes } : {}; })()}
                    compact
                  />
                </div>
              ) : null}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>,
      document.body,
    )
    : null;

  const oraculoOverlay = typeof document !== 'undefined'
    ? createPortal(
      <AnimatePresence>
        {isOraculoOpen ? (
          <motion.div
            key="oraculo-iframe"
            className="fixed inset-0 z-[170] flex items-center justify-center overflow-y-auto overflow-x-hidden overscroll-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="absolute inset-0 bg-black/85 backdrop-blur-md"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleCloseOraculo}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Oráculo interactivo"
              className="relative z-10 my-6 w-[calc(100vw-2rem)] max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-slate-950/90 shadow-[0_35px_120px_rgba(0,0,0,0.65)]"
              initial={{ scale: 0.96, opacity: 0, y: 18 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 18 }}
              transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            >
              <div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.35em] text-slate-400/80">Oráculo en vivo</p>
                  <h3 className="font-display text-2xl text-slate-100">Demo completa</h3>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  {ORACULO_URL ? (
                    <a
                      href={ORACULO_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="text-purple-200 underline underline-offset-4 hover:text-white"
                    >
                      Abrir en nueva pestaña
                    </a>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleCloseOraculo}
                    className="text-slate-300 hover:text-white transition"
                  >
                    Cerrar ✕
                  </button>
                </div>
              </div>
              <div className="h-[72vh] bg-black">
                {ORACULO_URL ? (
                  <iframe
                    title="Oráculo interactivo"
                    src={ORACULO_URL}
                    className="h-full w-full"
                    frameBorder="0"
                    allow="autoplay; fullscreen; picture-in-picture; clipboard-write; accelerometer; gyroscope; magnetometer; microphone; camera"
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-slate-400">
                    URL del Oráculo no configurada.
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>,
      document.body,
    )
    : null;

  const causeSiteOverlay = typeof document !== 'undefined'
    ? createPortal(
      <AnimatePresence>
        {isCauseSiteOpen ? (
          <motion.div
            key="cause-site-iframe"
            className="fixed inset-0 z-[175] flex items-center justify-center overflow-y-auto overflow-x-hidden overscroll-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="absolute inset-0 bg-black/85 backdrop-blur-md"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleCloseCauseSite}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Isabel Ayuda para la Vida"
              className="relative z-10 my-6 w-[calc(100vw-2rem)] max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-slate-950/90 shadow-[0_35px_120px_rgba(0,0,0,0.65)]"
              initial={{ scale: 0.96, opacity: 0, y: 18 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 18 }}
              transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            >
              <div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.35em] text-slate-400/80">Causa social</p>
                  <h3 className="font-display text-2xl text-slate-100">Isabel Ayuda para la Vida</h3>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  {CAUSE_SITE_URL ? (
                    <a
                      href={CAUSE_SITE_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="text-purple-200 underline underline-offset-4 hover:text-white"
                    >
                      Abrir en nueva pesta��a
                    </a>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleCloseCauseSite}
                    className="text-slate-300 hover:text-white transition"
                  >
                    Cerrar ✕
                  </button>
                </div>
              </div>
              <div className="relative w-full aspect-[16/10] bg-black">
                {CAUSE_SITE_URL ? (
                  <iframe
                    src={CAUSE_SITE_URL}
                    title="Isabel Ayuda para la Vida"
                    className="h-full w-full"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-sm text-slate-300">
                    No se pudo cargar el sitio.
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>,
      document.body,
    )
    : null;

  const quironFullOverlay = typeof document !== 'undefined' && isQuironFullVisible && activeDefinition?.quiron?.fullVideo
    ? createPortal(
      <div className="fixed inset-0 z-[245] bg-black/85 backdrop-blur-sm overflow-auto overscroll-none">
        <div className="max-w-5xl mx-auto space-y-4 px-4 py-4 sm:px-6 sm:py-6">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs uppercase tracking-[0.35em] text-amber-200">
              Cortometraje completo
            </p>
            <Button
              variant="outline"
              className="border-white/30 text-slate-100 hover:bg-white/10"
              onClick={handleCloseQuironFull}
            >
              Cerrar
            </Button>
          </div>
          <div className="rounded-2xl border border-white/15 bg-black/40 overflow-hidden shadow-2xl">
            {isQuironPlaybackUnlocked ? (
              (() => {
                const url = quironSignedUrl || activeDefinition.quiron.fullVideo.url;
                if (!url) return null;
                const videoId = activeDefinition.quiron.fullVideo.id || url;
                const isVideoFile = /\.mp4($|\?)/i.test(url);
                if (isVideoFile) {
                  return (
                    <video
                      ref={quironVideoRef}
                      src={quironSignedUrl}
                      title={activeDefinition.quiron.fullVideo.label || 'Cortometraje completo'}
                      className="w-full h-full object-contain bg-black"
                      controls={canUseInlinePlayback(videoId)}
                      onClick={(event) => requestMobileVideoPresentation(event, videoId)}
                      onContextMenu={(event) => event.preventDefault()}
                      onPlay={() => setHasQuironPlaybackStarted(true)}
                      onEnded={handleQuironPlaybackEnded}
                      controlsList="nodownload noplaybackrate noremoteplayback"
                      disablePictureInPicture
                      disableRemotePlayback
                      playsInline
                      preload="metadata"
                    />
                  );
                }
                return (
                  <iframe
                    src={url}
                    title={activeDefinition.quiron.fullVideo.label || 'Cortometraje completo'}
                    className="w-full h-[70vh]"
                    frameBorder="0"
                    allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share"
                    loading="lazy"
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                );
              })()
            ) : (
              <div className="flex min-h-[52vh] flex-col items-center justify-center gap-5 px-6 py-10 text-center">
                <p className="text-sm uppercase tracking-[0.3em] text-slate-300/70">Quirón · Cortometraje completo</p>
                <p className="max-w-2xl text-sm text-slate-300/90 leading-relaxed">
                  La vista previa está lista. Reproduce para continuar.
                </p>
                <Button
                  onClick={() => handleQuironPlayRequest(true)}
                  disabled={isQuironUnlocking}
                  className="bg-gradient-to-r from-purple-600/80 to-indigo-500/80 hover:from-purple-500 hover:to-indigo-400 text-white"
                >
                  {isQuironUnlocking ? 'Preparando...' : 'Play'}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>,
      document.body,
    )
    : null;

  const quironAftercareOverlay = typeof document !== 'undefined' && isQuironAftercareVisible
    ? createPortal(
      <div className="fixed inset-0 z-[246] flex items-center justify-center overflow-y-auto overflow-x-hidden overscroll-none">
        <div className="absolute inset-0 bg-black/92 backdrop-blur-md" onClick={handleCloseQuironAftercare} />
        <div className="relative z-10 my-8 w-[calc(100vw-2rem)] max-w-2xl rounded-3xl border border-white/10 bg-slate-950/90 p-8 text-center shadow-[0_35px_120px_rgba(0,0,0,0.7)]">
          <p className="text-xs uppercase tracking-[0.35em] text-slate-400/80">Después de Quirón</p>
          <h4 className="mt-3 font-display text-3xl text-slate-100">
            ¿Quisieras compartir esta experiencia con alguien querido?
          </h4>
          <p className="mt-3 text-sm text-slate-300/85 leading-relaxed">
            A veces ver una historia así se siente mejor cuando se conversa.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`Quiero compartirte este cortometraje de #GatoEncerrado:\n${buildMiniverseShareUrl('copycats')}`)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center rounded-full border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-100 hover:bg-white/10"
            >
              Enviar por mensaje
            </a>
            <a
              href={`mailto:?subject=${encodeURIComponent('Quiero compartirte este cortometraje')}&body=${encodeURIComponent(`Te comparto la vitrina de cine de #GatoEncerrado:\n${buildMiniverseShareUrl('copycats')}`)}`}
              className="inline-flex items-center justify-center rounded-full border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-100 hover:bg-white/10"
            >
              Enviar por correo
            </a>
          </div>
          <button
            type="button"
            onClick={handleCloseQuironAftercare}
            className="mt-6 text-xs uppercase tracking-[0.3em] text-slate-400 hover:text-slate-200"
          >
            Cerrar
          </button>
        </div>
      </div>,
      document.body,
    )
    : null;

  const pdfPrecareOverlay = typeof document !== 'undefined' && isPdfPrecareVisible
    ? createPortal(
      <div className="fixed inset-0 z-[247] flex items-center justify-center overflow-y-auto overflow-x-hidden overscroll-none">
        <div className="absolute inset-0 bg-black/92 backdrop-blur-md" />
        <div className="relative z-10 my-8 w-[calc(100vw-2rem)] max-w-2xl rounded-3xl border border-white/10 bg-slate-950/90 p-8 text-center shadow-[0_35px_120px_rgba(0,0,0,0.7)]">
          <p className="text-xs uppercase tracking-[0.35em] text-slate-400/80">Antes de empezar</p>
          <h4 className="mt-3 font-display text-2xl text-slate-100">Este cómic se lee.</h4>
          <p className="mt-3 text-sm text-slate-300/85 leading-relaxed">
            Cada imagen forma parte de la experiencia. Te pedimos que recorras las páginas con calma antes de continuar al siguiente paso.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={handlePdfPrecareConfirm}
              className="inline-flex items-center justify-center rounded-full border border-white/20 bg-white/10 px-6 py-3 text-sm font-semibold text-slate-100 hover:bg-white/15"
            >
              Empezar a leer →
            </button>
            <button
              type="button"
              onClick={handlePdfPrecareClose}
              className="text-xs uppercase tracking-[0.3em] text-slate-400 hover:text-slate-200 sm:self-center"
            >
              Cancelar
            </button>
          </div>
        </div>
      </div>,
      document.body,
    )
    : null;

  const pdfAftercareOverlay = typeof document !== 'undefined' && isPdfAftercareVisible
    ? createPortal(
      <div className="fixed inset-0 z-[247] flex items-center justify-center overflow-y-auto overflow-x-hidden overscroll-none">
        <div className="absolute inset-0 bg-black/92 backdrop-blur-md" />
        <div className="relative z-10 my-8 w-[calc(100vw-2rem)] max-w-2xl rounded-3xl border border-white/10 bg-slate-950/90 p-8 text-center shadow-[0_35px_120px_rgba(0,0,0,0.7)]">
          <p className="text-xs uppercase tracking-[0.35em] text-slate-400/80">Gráfico · Tres Pies al Gato</p>
          <h4 className="mt-3 font-display text-2xl text-slate-100">Has llegado al final del cómic.</h4>
          <p className="mt-3 text-sm text-slate-300/85 leading-relaxed">
            Tu recorrido visual está completo. El siguiente paso es reflexionar sobre lo que encontraste.
          </p>
          <div className="mt-6">
            <button
              type="button"
              onClick={handlePdfAftercareConfirm}
              className="inline-flex items-center justify-center rounded-full border border-white/20 bg-white/10 px-6 py-3 text-sm font-semibold text-slate-100 hover:bg-white/15"
            >
              Concluir experiencia →
            </button>
          </div>
        </div>
      </div>,
      document.body,
    )
    : null;


  const tokenPrecareOverlay = typeof document !== 'undefined' && tokenPrecareContext
    ? createPortal(
      <div className="fixed inset-0 z-[246] flex items-center justify-center overflow-y-auto overflow-x-hidden overscroll-none">
        <div className="absolute inset-0 bg-black/92 backdrop-blur-md" onClick={handleCloseTokenPrecare} />
        <div className="relative z-10 my-8 w-[calc(100vw-2rem)] max-w-2xl rounded-3xl border border-white/10 bg-slate-950/90 p-8 text-center shadow-[0_35px_120px_rgba(0,0,0,0.7)]">
          <p className="text-xs uppercase tracking-[0.35em] text-slate-400/80">¿Quieres continuar?</p>
          <h4 className="mt-3 font-display text-3xl text-slate-100">
            {tokenPrecareContext.mode === 'guardrail'
              ? 'Estás por gastar la energía de tus últimos GAT.'
              : 'Tus GATokens disponibles se han agotado.'}
          </h4>
          <p className="mt-3 text-sm text-slate-300/85 leading-relaxed">
            {tokenPrecareContext.mode === 'guardrail' ? (
              <>
                {tokenPrecareContext.message || 'Puedes seguir explorando por ahora.'}{' '}
                Cuando gastes tu último GAT, tendrás la opción de activar tu huella por{' '}
                <span className="font-semibold text-emerald-200">$50 MXN al mes</span> para continuar.
              </>
            ) : (
              <>
                {tokenPrecareContext.actionLabel || 'Esta activación'} requiere{' '}
                <span className="font-semibold text-amber-200">
                  {Number.isFinite(tokenPrecareContext.required) ? tokenPrecareContext.required : 0} GAT
                </span>
                . Te faltan{' '}
                <span className="font-semibold text-rose-200">
                  {Number.isFinite(tokenPrecareContext.missing) ? tokenPrecareContext.missing : 0}
                </span>
                . Activa tu huella para ampliar tu energía y seguir explorando sin fricción.
              </>
            )}
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            {tokenPrecareContext.mode === 'guardrail' ? (
              <Button
                onClick={handleCloseTokenPrecare}
                className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-purple-600/80 to-indigo-500/80 px-6 py-3 text-sm font-semibold text-white hover:from-purple-500 hover:to-indigo-400"
              >
                gastar mis GAT
              </Button>
            ) : (
              <Button
                onClick={handleTokenPrecareActivateHuella}
                className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-purple-600/80 to-indigo-500/80 px-6 py-3 text-sm font-semibold text-white hover:from-purple-500 hover:to-indigo-400"
              >
                Activar huella por $50/mes
              </Button>
            )}
            <Button
              variant="outline"
              onClick={handleCloseTokenPrecare}
              className="inline-flex items-center justify-center rounded-full border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-slate-100 hover:bg-white/10"
            >
              Seguir explorando
            </Button>
          </div>
        </div>
      </div>,
      document.body,
    )
    : null;

  const movementActionOverlay = typeof document !== 'undefined' && movementPendingAction
    ? createPortal(
      <div className="fixed inset-0 z-[246] flex items-center justify-center overflow-y-auto overflow-x-hidden overscroll-none">
        <div className="absolute inset-0 bg-black/92 backdrop-blur-md" onClick={handleCloseMovementActionOverlay} />
        <div className="relative z-10 my-8 w-[calc(100vw-2rem)] max-w-2xl rounded-3xl border border-white/10 bg-slate-950/90 p-8 text-center shadow-[0_35px_120px_rgba(0,0,0,0.7)]">
          <p className="text-xs uppercase tracking-[0.35em] text-slate-400/80">Ruta en construcción</p>
          <h4 className="mt-3 font-display text-3xl text-slate-100">
            Gracias por tu entusiasmo
          </h4>
          <p className="mt-3 text-sm text-slate-300/85 leading-relaxed">
            Este módulo está en fase de preparación. Si te interesa participar, tu registro nos ayuda
            a priorizar las siguientes activaciones del miniverso: mapa de ruta, talleres
            coreográficos, marcador AR y transmisión de función final.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button
              onClick={() => {
                handleCloseMovementActionOverlay();
                handleIrALaSalida();
              }}
              className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-emerald-600/80 to-cyan-500/70 px-6 py-3 text-sm font-semibold text-white hover:from-emerald-500 hover:to-cyan-400"
            >
              Sumarme a la convocatoria
            </Button>
            <Button
              variant="outline"
              onClick={handleCloseMovementActionOverlay}
              className="inline-flex items-center justify-center rounded-full border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-slate-100 hover:bg-white/10"
            >
              Cerrar
            </Button>
          </div>
        </div>
      </div>,
      document.body,
    )
    : null;

  const gatBalanceToastOverlay = typeof document !== 'undefined'
    ? createPortal(
      <AnimatePresence>
        {ECONOMIA_GAT_ENCENDIDA && gatBalanceToast ? (
          <motion.div
            key={`gat-balance-toast-${gatBalanceToast.id}`}
            initial={{ opacity: 0, y: -12, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            className="pointer-events-none fixed right-4 top-4 sm:top-5 z-[400]"
          >
            <div
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] shadow-[0_8px_22px_rgba(0,0,0,0.4)] backdrop-blur-md ${
                gatBalanceToast.delta > 0
                  ? 'border-emerald-300/45 bg-emerald-500/12 text-emerald-100'
                  : 'border-amber-300/45 bg-amber-500/12 text-amber-100'
              }`}
            >
              <Coins size={12} />
              <span>{gatBalanceToast.delta > 0 ? `+${gatBalanceToast.delta}` : gatBalanceToast.delta} GAT</span>
              <span className="text-slate-200/80">· {gatBalanceToast.balance} GAT</span>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>,
      document.body,
    )
    : null;

  const imagePreviewOverlay = typeof document !== 'undefined' && imagePreview
    ? createPortal(
      <div className="fixed inset-0 z-[240] flex items-center justify-center overflow-y-auto overflow-x-hidden overscroll-none">
        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={handleCloseImagePreview} />
        <div className="relative z-10 my-10 w-[calc(100vw-2rem)] max-w-3xl">
          <div className="flex justify-end mb-4">
            <button
              type="button"
              onClick={handleCloseImagePreview}
              className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-300 hover:text-white hover:border-white/30 transition"
            >
              Cerrar ✕
            </button>
          </div>
          <div className="rounded-3xl border border-white/10 bg-slate-950/95 shadow-2xl overflow-hidden">
            <div className="relative w-full aspect-[4/3] bg-black/60">
              <img
                src={imagePreview.src}
                alt={imagePreview.title || 'Vista previa'}
                className="absolute inset-0 w-full h-full object-contain"
                loading="lazy"
                decoding="async"
              />
            </div>
            {(imagePreview.title || imagePreview.description) ? (
              <div className="p-6 space-y-2">
                {imagePreview.title ? (
                  <h4 className="font-display text-2xl text-slate-100">{imagePreview.title}</h4>
                ) : null}
                {imagePreview.description ? (
                  <p className="text-sm text-slate-300/80 leading-relaxed">{imagePreview.description}</p>
                ) : null}
                <p className="text-xs uppercase tracking-[0.4em] text-slate-500">
                  {imagePreview.label || 'Ilustración de la novela'}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </div>,
      document.body,
    )
    : null;

  const pdfPreviewOverlay = typeof document !== 'undefined' && pdfPreview
    ? createPortal(
      <div className="fixed inset-0 z-[230] flex items-center justify-center overflow-y-auto overflow-x-hidden overscroll-none">
        <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={handleClosePdfPreview} />
        <div className="relative z-10 my-10 w-[calc(100vw-2rem)] max-w-5xl space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.4em] text-slate-400/70">Lectura en progreso</p>
              <h4 className="font-display text-2xl text-slate-100">{pdfPreview.title || 'Fragmento en PDF'}</h4>
              {pdfPreview.description ? (
                <p className="text-sm text-slate-300/80 leading-relaxed max-w-2xl">{pdfPreview.description}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={handleClosePdfPreview}
              className="self-start rounded-full border border-white/10 px-4 py-2 text-sm text-slate-300 hover:text-white hover:border-white/30 transition"
            >
              Cerrar ✕
            </button>
          </div>

          <div
            ref={pdfContainerRef}
            className="rounded-3xl border border-white/10 bg-slate-950/95 shadow-2xl p-4 max-h-[75vh] overflow-auto"
          >
            {pdfLoadError ? (
              <p className="text-sm text-red-300 text-center py-8">{pdfLoadError}</p>
            ) : (
              <Suspense fallback={<p className="text-sm text-slate-400 text-center py-8">Preparando visor PDF…</p>}>
                <PdfPreviewDocument
                  file={pdfPreview.src}
                  numPages={pdfNumPages}
                  pageWidth={pdfPageWidth}
                  onLoadSuccess={handlePdfLoadSuccess}
                  onLoadError={(error) => {
                    console.error('Error al cargar PDF del miniverso:', error);
                    setPdfLoadError('No pudimos cargar el fragmento en PDF. Intenta de nuevo más tarde.');
                  }}
                />
              </Suspense>
            )}
            <div ref={pdfEndSentinelRef} className="h-px w-full" aria-hidden="true" />
          </div>
        </div>
      </div>,
      document.body,
    )
    : null;
  const SupportBlockContainer = isMobileViewport ? 'div' : motion.div;
  const supportBlockMotionProps = isMobileViewport
    ? {}
    : {
        initial: { opacity: 0, x: -50 },
        whileInView: { opacity: 1, x: 0 },
        transition: { duration: 0.8, ease: 'easeOut' },
        viewport: { once: true, amount: 0.25 },
      };

  return (
    <>
      <section
        ref={transmediaSectionRef}
        id="transmedia"
        className={`relative pb-24 outline-none ${
          allianceOnlyMode
            ? 'pt-10 min-h-[900px] md:pt-14 md:min-h-[980px]'
            : 'pt-[clamp(3.5rem,8vh,6rem)]'
        } ${enCarril && !muestraElCarril && !allianceOnlyMode ? 'min-h-[calc(100svh-5rem)]' : ''}`}
      >
        {/* Sin el chip «Reset créditos» (Carlos, 24 nov 2026: ya no se usa). */}
        {!allianceOnlyMode ? (
          <div className="section-divider mb-[clamp(2.5rem,6vh,5.25rem)]"></div>
        ) : null}

        <div className="container mx-auto px-6">
          {!allianceOnlyMode ? (
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              viewport={{ once: true }}
              className={`text-center mb-[clamp(2.5rem,5.5vh,4rem)] space-y-[clamp(1.25rem,2.2vh,1.75rem)] min-h-[clamp(210px,27vh,260px)] min-[700px]:max-lg:mb-8 min-[700px]:max-lg:min-h-[180px] ${enCarril ? '!mb-4 !min-h-0' : ''} ${enCarril && carrilRevelado && !carrilConTitulo && !llegadaCompleta ? 'max-lg:!mb-24' : ''}`}
              data-carril-cabecera={enCarril ? '' : undefined}
              data-carril-espera={enCarril && modoCarril === 'boton' && !carrilRevelado ? '' : undefined}
            >
              <p className="text-xs uppercase tracking-[0.4em] text-slate-400/70">Segundo acto</p>
              {/* 1 nov 2026 (Carlos): el acto uno cierra con «La obra toma forma»
                  en el pozo de la Bienvenida y el acto dos abre con «LA FORMA», con
                  la misma letra que «LA RÉPLICA» del acto final (About.jsx). */}
              <h2
                className="provoca-act-title provoca-act-title--section"
                aria-label="Las nueve formas"
              >
                <span aria-hidden="true">LAS NUEVE FORMAS</span>
              </h2>
              {enCarril && carrilRevelado && !llegadaCompleta ? null : (
              <p data-carril-texto="" className="text-lg text-slate-300/80 max-w-3xl mx-auto leading-relaxed font-light">
    Este universo cabe en nueve versos. De cada uno, nace un <em>miniverso</em>.{enCarril && modoCarril === 'boton'
      // En el teléfono, con la galería ya abierta (sin el botón «Forma parte
      // del tuyo» a la vista), la frase va en su propio renglón (Carlos, 12 dic
      // 2026): ese renglón encoge la galería lo justo para que asome la tarjeta
      // de junto y se lea como carrusel, no como una sola opción.
      ? (carrilRevelado && !renglonDelTuyoSobra ? <span data-renglon-del-tuyo=""><br /><strong>Forma parte del tuyo.</strong></span> : null)
      : <> <strong>Forma parte del tuyo.</strong></>}
           </p>
              )}
              {/* En el carril, «Forma parte del tuyo» es el botón del gran
                  revelado (Carlos, 24 nov 2026): baja hasta las vitrinas, que
                  llenan la pantalla. */}
              {/* El botón, con un adorno de la familia del de La Réplica (la
                  franja de luz y el recuadro), al centro del aire que queda
                  bajo el texto (Carlos, 24 nov 2026). */}
              {enCarril && modoCarril === 'boton' && !carrilRevelado ? (() => {
                const formaDelBoton = formaDelBotonDelCarril();
                const conTresEsferas = tresEsferasEnJuego || sorteoEnJuego;
                return (
                <div className="carril-entrada" data-forma-del-boton={formaDelBoton ?? undefined} data-tres-esferas={conTresEsferas ? '' : undefined}>
                  <div className="miniverse-inline-threshold" aria-hidden={conTresEsferas ? undefined : 'true'}>
                    {/* Con forma recomendada, su emblema en esfera, como en la
                        constelación: un guiño de cuál es «tu carta» antes de
                        abrir (Carlos, 24 nov 2026). Sin ella, la galería. */}
                    {conTresEsferas ? (
                      <TresEsferas
                        formaId={sorteoEnJuego ? formaPorSortear : llegaConBoleto}
                        formas={formats}
                        emblemaDe={(id) => PORTAL_EMBLEM_URL[SHOWCASE_TO_PORTAL[id]]}
                        onResuelta={sorteoEnJuego ? alResolverElSorteo : alResolverLasTresEsferas}
                        onCerrada={alCerrarLasTresEsferas}
                        sorteo={sorteoEnJuego}
                      />
                    ) : (formaDelBoton ?? (CARRIL_PAREJO ? null : recommendedShowcaseId)) && PORTAL_EMBLEM_URL[SHOWCASE_TO_PORTAL[formaDelBoton ?? (CARRIL_PAREJO ? null : recommendedShowcaseId)]] ? (
                      <span className="miniverse-inline-threshold__mark carril-entrada__esfera">
                        <img src={PORTAL_EMBLEM_URL[SHOWCASE_TO_PORTAL[formaDelBoton ?? (CARRIL_PAREJO ? null : recommendedShowcaseId)]]} alt="" decoding="async" />
                      </span>
                    ) : (
                      <span className="miniverse-inline-threshold__mark"><GalleryHorizontalEnd size={28} strokeWidth={1.5} /></span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (formaDelBoton) {
                        // Lo que la tarjeta haría (abrir el regreso, la ficha
                        // o girar para seguir); si es girar, la tarjeta tiene
                        // que estar a la vista: se baja a ella y gira.
                        // Si el botón promete el cuaderno o el regreso, abre eso
                        // (30 nov 2026, noche: «Hilar mi memoria» giraba la tarjeta
                        // al dorso y había que tocar otra vez); girar, solo cuando
                        // la tarjeta de verdad va a girar.
                        if (laTarjetaTieneDorso(formaDelBoton) && !memoriaListaEnLaTarjeta(formaDelBoton) && !elRegresoYaVolvio(formaDelBoton)) saltarALaTarjeta(formaDelBoton);
                        else entrarPorLaTarjeta(formaDelBoton, { directo: true });
                        return;
                      }
                      bajarAlCarrilRef.current = true;
                      // Después de las tres esferas, la música entra con este toque.
                      if (conTresEsferas) soltarMusicaTrasLasTresEsferas();
                      // En el teléfono el botón abre la llegada completa: la
                      // descripción se queda y las tarjetas se encogen enteras
                      // (Carlos, 7 dic 2026).
                      if (carrilDeUna) setLlegadaCompleta(true);
                      setCarrilRevelado(true);
                    }}
                    disabled={conTresEsferas && !tresEsferasResueltas}
                    className="ge-chip-action ge-chip-action--primary ge-chip-action--bisagra ge-mobile-cta-width provoca-share-cta"
                  >
                    {formaDelBoton ? rotuloDeLaVitrina(formaDelBoton) : 'Forma parte del tuyo'}
                  </button>
                </div>
                );
              })() : null}
            </motion.div>
          ) : null}

          {!allianceOnlyMode ? (
            <>
              <div className="lg:hidden space-y-6 min-[700px]:max-lg:space-y-5">
            {(() => {
              const vitrinaMovil = (format, copia = 1) => {
              const currentIndex = mobileShowcaseIndex % formats.length;
              const prevIndex = (mobileShowcaseIndex - 1 + formats.length) % formats.length;
              const nextIndex = (mobileShowcaseIndex + 1) % formats.length;
              const prevLabel = formats[prevIndex]?.title ?? '';
              const nextLabel = formats[nextIndex]?.title ?? '';
              const maxVisibleDots = 7;
              const visibleDotCount = Math.min(maxVisibleDots, formats.length);
              const maxStart = Math.max(formats.length - visibleDotCount, 0);
              const dotWindowStart = Math.min(
                Math.max(currentIndex - Math.floor(visibleDotCount / 2), 0),
                maxStart
              );
              const dotWindowEnd = dotWindowStart + visibleDotCount;
              const visibleDotIndices = Array.from(
                { length: visibleDotCount },
                (_, offset) => dotWindowStart + offset
              );
              const Icon = format.icon;
              const iconClass = format.iconClass ?? 'text-purple-200';
              const tileGradient =
                MINIVERSO_TILE_GRADIENTS[format.id] ?? MINIVERSO_TILE_GRADIENTS.default;
              const mirrorEffect =
                VITRINA_MIRROR_EFFECTS[format.id] ?? VITRINA_MIRROR_EFFECTS.default;
              const isActiveTile = activeShowcase === format.id;
              const isTransitionTargetTile = isShowcaseOpenTransitionActive && showcaseTransitionTargetId === format.id;
              const isTransitionDimTile = isShowcaseOpenTransitionActive && !isTransitionTargetTile;
              const isDimmedTile = (isCinematicShowcaseOpen && !isActiveTile) || isTransitionDimTile;
              const isRecommendedTile = recommendedShowcaseId === format.id;
              const isVitrinaRevelada =
                (mobileVitranaRevealId === format.id ||
                  (!CARRIL_PAREJO && isRecommendedTile && hasBienvenidaPass && !isAuthenticated && !mobileVitranaRevealId && !(dosTiempos && formaElegidaId)) ||
                  formaConRecorrido(format.id) ||
                  // La forma concluida lo dice al frente con o sin cuenta (Carlos,
                  // 30 nov 2026, noche: con su cuenta de prueba el chip «Escena
                  // cumplida» del 28 nov no aparecía).
                  formaCumplida(format.id)) &&
                !vitrinaEnEspera(format.id);
              const curiosidad = curiosidadDeLaTarjeta(format);
              return (
                <>
                  {isRecommendedTile && !enCarril ? (
                    <div className="flex justify-center py-1">
                      <motion.svg
                        width="36"
                        height="36"
                        viewBox="0 0 34 34"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        animate={{ y: [0, 3, 0], opacity: [0.72, 0.3, 0.72] }}
                        transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
                        className="h-10 w-10"
                        style={{ filter: 'drop-shadow(0 0 5px rgba(255,255,255,0.3)) drop-shadow(0 0 10px rgba(189,189,189,0.26))' }}
                      >
                        <defs>
                          <linearGradient id="transmediaMobileChevronGrad" x1="3" y1="4" x2="30" y2="30" gradientUnits="userSpaceOnUse">
                            <stop stopColor="#2d2d2d" />
                            <stop offset="0.55" stopColor="#bdbdbd" />
                            <stop offset="1" stopColor="#ffffff" />
                          </linearGradient>
                        </defs>
                        <path d="M7 9.5L17 15.5L27 9.5" stroke="url(#transmediaMobileChevronGrad)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" opacity="0.58" />
                        <path d="M7 16L17 22L27 16" stroke="url(#transmediaMobileChevronGrad)" strokeWidth="2.9" strokeLinecap="round" strokeLinejoin="round" opacity="0.74" />
                        <path d="M7 22.5L17 28.5L27 22.5" stroke="url(#transmediaMobileChevronGrad)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" opacity="0.66" />
                      </motion.svg>
                    </div>
                  ) : null}
                  {(() => {
                    const tarjeta = (
                  <motion.div
                    key={format.id}
                    data-tarjeta-recomendada={isRecommendedTile && copia === 1 ? '' : undefined}
                    data-tarjeta-forma={copia === 1 ? format.id : undefined}
                    initial={isSafari ? false : { opacity: 0, y: 18 }}
                    animate={
                      isSafari
                        ? { opacity: 1, y: 0, rotateY: tarjetaGirandoId === format.id ? 90 : 0 }
                        : { opacity: 1, y: 0, scale: isTransitionTargetTile ? 1.01 : 1, rotateY: tarjetaGirandoId === format.id ? 90 : 0 }
                    }
                    style={{ transformPerspective: 1400, ...(curiosidad?.estilo ?? {}) }}
                    whileTap={isShowcaseOpenTransitionActive ? undefined : { scale: 0.985, y: -2 }}
                    transition={isSafari ? { duration: 0.12, ease: 'linear' } : { duration: 0.28, ease: 'easeOut' }}
                    className={`safari-stable-layer group vitrina-pozo-glass vitrina-pozo--${format.id} glass-effect hover-glow rounded-2xl border border-white/10 bg-black/30 overflow-hidden text-left shadow-[0_20px_60px_rgba(0,0,0,0.55)] active:border-purple-300/40 active:shadow-[0_24px_70px_rgba(88,28,135,0.45)] min-[700px]:max-lg:mx-auto min-[700px]:max-lg:max-w-[520px] ${curiosidad?.clase ?? ''} ${claseDelCuaderno(format.id)} ${formaCumplida(format.id) ? 'vitrina-sin-pie' : ''} ${
                      isDimmedTile ? 'opacity-70' : ''
                    } ${
                      !CARRIL_PAREJO && isRecommendedTile && !curiosidad?.sinDestaque
                        ? 'border-fuchsia-300/60 shadow-[0_0_0_1px_rgba(244,114,182,0.35),0_24px_80px_rgba(168,85,247,0.3)]'
                        : ''
                    } ${
                      isShowcaseOpenTransitionActive ? 'pointer-events-none' : ''
                    }`}
                    onClick={() => {
                      if (isShowcaseOpenTransitionActive) return;
                      if (mobileSwipeBlockTapRef.current) return;
                      irALaOriginal(copia, carrilMovilRef.current, format.id);
                      entrarPorLaTarjeta(format.id);
                    }}
                    onTouchStart={isShowcaseOpenTransitionActive || enCarril ? undefined : handleMobileShowcaseTouchStart}
                    onTouchMove={isShowcaseOpenTransitionActive || enCarril ? undefined : handleMobileShowcaseTouchMove}
                    onTouchEnd={isShowcaseOpenTransitionActive || enCarril ? undefined : handleMobileShowcaseTouchEnd}
                    onTouchCancel={isShowcaseOpenTransitionActive || enCarril ? undefined : handleMobileShowcaseTouchEnd}
                  >
                    <div className="relative vitrina-pozo-glass__media h-[500px] max-[375px]:h-[360px] min-[700px]:max-lg:h-[620px] bg-slate-500/20 overflow-hidden">
                      {format.image ? (
                        <img
                          src={format.image}
                          alt={`Imagen de ${format.title}`}
                          className="showcase-parallax-media safari-stable-media absolute inset-0 h-full w-full object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                      ) : null}
                      {curiosidad?.foto}
                      <div className="absolute inset-0 bg-gradient-to-br from-white/5 via-transparent to-black/25" />
                      <div className="vitrina-image-overlay" style={mirrorEffect} />
                      {chipEnEscena(format.id)}
                      <AnimatePresence>
                        {isVitrinaRevelada && VITRANA_QUESTION_BY_SHOWCASE[format.id] && !laTarjetaTieneDorso(format.id) ? (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.35 }}
                            className="absolute inset-0 z-10 flex items-center justify-center px-7 bg-black/60 backdrop-blur-[3px]"
                          >
                            <p
                              className="vitrina-seed-question"
                              style={{ fontSize: 'clamp(1.15rem, 5vw, 1.65rem)' }}
                            >
                              {formaCumplida(format.id) ? <><span className="vitrina-cumplida__ceja">✓ Escena cumplida</span>Ya forma parte de tu obra.</> : VITRANA_QUESTION_BY_SHOWCASE[format.id]}
                            </p>
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </div>
                    {/* El cuaderno en la tarjeta de «Hilar mi memoria», de orilla a orilla (8 dic 2026). */}
                    {memoriaListaEnLaTarjeta(format.id) && SHOWCASE_TO_PORTAL[format.id] ? (
                      <>
                        <ConstelacionEnLaTarjeta portal={SHOWCASE_TO_PORTAL[format.id]} aviso={AVISO_DEL_CUADERNO} chip={ROTULO_DEL_MOMENTO[momentoDeLaForma(SHOWCASE_TO_PORTAL[format.id])] ?? null} conAviso={avisoDelCuadernoId === format.id} nombre={format.title} />
                        {regresoDelCuaderno(format, () => irALaOriginal(copia, carrilMovilRef.current, format.id))}
                      </>
                    ) : null}
                    {curiosidad?.bisagra}
                    {botonDeSiempreEnLaBisagra(format, isVitrinaRevelada)}
                    <div className="relative vitrina-pozo-glass__meta overflow-hidden">
                      {curiosidad?.velo}
                      <div className="absolute inset-0 pointer-events-none">
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 opacity-80"
                        style={{
                          backgroundImage: tileGradient,
                          filter: 'saturate(1.1)',
                          backgroundSize: '160% 160%',
                          backgroundPosition: '0% 0%',
                        }}
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 opacity-35 mix-blend-screen"
                        style={{
                          backgroundImage:
                            'radial-gradient(1px 1px at 12% 18%, rgba(248,250,252,0.8), transparent 65%),' +
                            'radial-gradient(1.5px 1.5px at 24% 42%, rgba(241,245,249,0.65), transparent 70%),' +
                            'radial-gradient(2px 2px at 36% 28%, rgba(226,232,240,0.6), transparent 70%),' +
                            'radial-gradient(1px 1px at 44% 62%, rgba(255,255,255,0.45), transparent 70%),' +
                            'radial-gradient(1.5px 1.5px at 52% 18%, rgba(241,245,249,0.55), transparent 70%),' +
                            'radial-gradient(1.5px 1.5px at 64% 48%, rgba(226,232,240,0.6), transparent 70%),' +
                            'radial-gradient(1px 1px at 72% 30%, rgba(255,255,255,0.4), transparent 70%),' +
                            'radial-gradient(1.5px 1.5px at 80% 66%, rgba(241,245,249,0.55), transparent 70%),' +
                            'radial-gradient(2px 2px at 88% 22%, rgba(226,232,240,0.6), transparent 70%),' +
                            'radial-gradient(1px 1px at 18% 78%, rgba(255,255,255,0.35), transparent 70%),' +
                            'radial-gradient(1.5px 1.5px at 58% 78%, rgba(241,245,249,0.55), transparent 70%),' +
                            'radial-gradient(1px 1px at 90% 82%, rgba(255,255,255,0.35), transparent 70%)',
                        }}
                      />
                      <div className="absolute inset-0 opacity-30 mix-blend-screen bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.25),_transparent_55%)]" />
                    </div>
                    <div className={`vitrina-curiosidad__verso relative z-10 px-6 pb-6 space-y-4 min-[700px]:max-lg:space-y-3 ${enCarril ? 'pt-7' : 'pt-4'}`}>
                      <div className="flex items-center gap-3">
                        <Icon
                          size={24}
                          className={`${iconClass} drop-shadow-[0_0_12px_rgba(168,85,247,0.35)] transition-transform duration-300 group-hover:-translate-y-1 group-active:-translate-y-1`}
                        />
                        <div>
                          
                          <h3 className="font-display text-2xl text-slate-100">{format.title}</h3>
                        </div>
                      </div>
                      {/* Sin chip «Te recomiendo este» desde el 1 nov 2026 (Carlos): duplicaba
                          señales (velo, pregunta, botón, borde), mentía cuando la persona eligió
                          su propia forma en la cuadrícula del Umbral y desalineaba los renglones. */}
                      {format.vitrinaCopy ? (
                        <p className="whitespace-pre-line text-sm font-light leading-relaxed text-slate-300/70">
                          {format.vitrinaCopy}
                        </p>
                      ) : null}
                      {isVitrinaRevelada && (isRecommendedTile || laTarjetaLlevaElRecorrido(format.id)) && bisagraDeLaForma(format.id) ? (enCarril ? null :
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            entrarPorLaTarjeta(format.id);
                          }}
                          className="group inline-flex items-center gap-2 bisagra-canonica px-4 py-2 text-sm"
                        >
                          {rotuloDeLaVitrina(format.id)}
                          <ArrowRight
                            size={16}
                            className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </button>
                      ) : isVitrinaRevelada && !formaCumplida(format.id) ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            // Igual en teléfono y en computadora: a iniciar sesión
                            // (Carlos, 1 nov 2026). La recomendada con pase tiene su
                            // propio botón, arriba, que lleva a la forma.
                            writePendingContinuation({
                              source: 'transmedia-vitrana',
                              showcaseId: format.id,
                              presentation: 'narrative-video',
                            });
                            setShowMobilePortalLogin(true);
                          }}
                          className="group inline-flex items-center gap-2 bisagra-canonica px-4 py-2 text-sm"
                        >
                          Quiero habitar este verso
                          <ArrowRight
                            size={16}
                            className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </button>
                      ) : enCarril ? null : (
                        <div
                          aria-hidden="true"
                          className="invisible pointer-events-none inline-flex items-center gap-2 rounded-full border border-amber-300/40 px-4 py-2 text-sm font-semibold"
                        >
                          Quiero habitar este verso
                          <ArrowRight size={16} className="shrink-0" aria-hidden="true" />
                        </div>
                      )}
                      </div>
                    </div>
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 z-30 bg-black transition-opacity duration-300 ease-in-out ${
                        isTransitionDimTile ? 'opacity-95' : 'opacity-0'
                      }`}
                    />
                  </motion.div>
                    );
                    // El reverso con el login también en el teléfono (Carlos,
                    // 15 dic 2026: a la par del escritorio).
                    if (copia === 1 && tarjetaConLoginId === format.id) {
                      return renderDorsoDeLogin(format, tarjeta, 'min-[700px]:max-lg:mx-auto min-[700px]:max-lg:max-w-[520px]');
                    }
                    return copia === 1 && tarjetaGiradaId === format.id
                      ? renderDorsoDeLaTarjeta(format, tarjeta, 'min-[700px]:max-lg:mx-auto min-[700px]:max-lg:max-w-[520px]')
                      : tarjeta;
                  })()}
                  {/* La fila de navegación (nombres vecinos y puntos) va en todas las vitrinas y
                      debajo de la tarjeta, como los puntos de cualquier galería (Carlos, 1 nov,
                      noche): también en la recomendada, porque el título ya dice «LAS NUEVE
                      FORMAS» y quien llega con pase tiene que ver que puede deslizar si la
                      pregunta madre que le tocó no le dice nada. El chevrón queda arriba. */}
                    {!enCarril ? (
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 min-[700px]:max-lg:mx-auto min-[700px]:max-lg:max-w-[520px]">
                      <button
                        type="button"
                        disabled={isShowcaseOpenTransitionActive}
                        onClick={() => setMobileShowcaseIndex(prevIndex)}
                        className="justify-self-start inline-flex max-w-full items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-slate-200/90 transition hover:border-purple-300/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60 disabled:opacity-45 disabled:pointer-events-none"
                        aria-label={`Ir a vitrina anterior: ${prevLabel}`}
                      >
                        <span aria-hidden="true">←</span>
                        <span className="truncate">{prevLabel}</span>
                      </button>
                      <div className="flex items-center justify-center gap-2 min-w-[88px]">
                        {visibleDotIndices.map((idx, offset) => {
                          const item = formats[idx];
                          const isActiveDot = idx === currentIndex;
                          const isLeftEdgeDot = offset === 0 && dotWindowStart > 0;
                          const isRightEdgeDot =
                            offset === visibleDotIndices.length - 1 && dotWindowEnd < formats.length;
                          return (
                            <button
                              key={`mobile-dot-${item.id}`}
                              type="button"
                              disabled={isShowcaseOpenTransitionActive}
                              onClick={() => setMobileShowcaseIndex(idx)}
                              className={`h-2 w-2 rounded-full transition ${
                                isActiveDot
                                  ? 'bg-slate-100 shadow-[0_0_8px_rgba(255,255,255,0.55)]'
                                  : isLeftEdgeDot || isRightEdgeDot
                                    ? 'bg-slate-500/40 hover:bg-slate-300/65'
                                    : 'bg-slate-500/70 hover:bg-slate-300/80'
                              } disabled:opacity-45 disabled:pointer-events-none`}
                              aria-label={`Ir a vitrina ${item.title}`}
                              aria-current={isActiveDot ? 'true' : undefined}
                            />
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        disabled={isShowcaseOpenTransitionActive}
                        onClick={() => setMobileShowcaseIndex(nextIndex)}
                        className="justify-self-end inline-flex max-w-full items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-slate-200/90 transition hover:border-purple-300/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400/60 disabled:opacity-45 disabled:pointer-events-none"
                        aria-label={`Ir a vitrina siguiente: ${nextLabel}`}
                      >
                        <span className="truncate">{nextLabel}</span>
                        <span aria-hidden="true">→</span>
                      </button>
                    </div>
                    ) : null}
                </>
              );
              };
              if (enCarril) {
                if (!muestraElCarril) return null;
                const pasoDeUna = () => {
                  const pista = carrilMovilRef.current;
                  return pista && pista.children[1] ? pista.children[1].offsetLeft - pista.children[0].offsetLeft : 1;
                };
                return (
                  // flow-root: el margen negativo con que la galería encogida
                  // recoge su hueco queda adentro, y los puntitos se apoyan en
                  // el pie de las tarjetas, no en el de la galería sin encoger.
                  <div className={`relative ${carrilDeUna ? 'flow-root' : ''}`}>
                    <div
                      ref={carrilMovilRef}
                      className={`carril-de-vitrinas carril-de-vitrinas--movil ${carrilDeUna ? 'carril-de-vitrinas--una' : ''} ${carrilConTitulo ? 'carril-de-vitrinas--con-titulo' : ''} ${soloSuTarjeta || juegoCorto ? 'carril-de-vitrinas--sola' : ''} ${llegadaCompleta && carrilDeUna ? 'carril-de-vitrinas--llegada' : ''} ${!carrilDeUna && escalaEnVentanaBaja < 1 ? 'carril-de-vitrinas--encogida' : ''}`}
                      aria-label="Las nueve formas"
                      onScroll={carrilDeUna ? (e) => setTarjetaVisible(Math.round(e.currentTarget.scrollLeft / pasoDeUna())) : undefined}
                    >
                      {listaDelCarril.map((f) => (
                        f.__mazo || f.__seVuelveCabina ? (
                          <div key={`${f.id}-${f.__copia}`} className="carril-de-vitrinas__lugar carril-de-vitrinas__lugar--mazo">
                            {piezaDelMazo(f, f.__copia)}
                          </div>
                        ) : (
                        <div
                          key={`${f.id}-${f.__copia}`}
                          className={`carril-de-vitrinas__lugar ${!CARRIL_PAREJO && copiasDelCarril === 3 && recommendedShowcaseId && f.id !== recommendedShowcaseId && !dosTiempos && !vitrinaEnEspera(f.id) && !vecinasAbiertas ? 'carril-vecina' : ''}`}
                        >
                          {vitrinaMovil(f, f.__copia)}
                        </div>
                        )
                      ))}
                    </div>
                    {/* Los nueve puntitos dicen que son nueve y cuál está a la
                        vista (Carlos, 24 nov 2026). Desde el 8 dic 2026 van
                        debajo de la galería y no sobre la imagen (Carlos, con
                        captura: «siempre y cuando no sacrifique ningún píxel
                        del carrusel»): fuera del flujo, en el aire que queda
                        bajo las tarjetas, también con la tarjeta abierta. */}
                    {carrilDeUna && !soloSuTarjeta ? (
                      <div aria-hidden="true" className="carril-puntitos">
                        {/* Uno por tarjeta del juego: el mazo cuenta como una. */}
                        {juegoDelCarril.map((f, i) => (
                          <span key={f.id} className={i === tarjetaVisible % juegoDelCarril.length ? 'is-actual' : undefined} />
                        ))}
                      </div>
                    ) : null}
                  </div>
                );
              }
              return vitrinaMovil(formats[mobileShowcaseIndex % formats.length]);
            })()}
              </div>
              <div className={`hidden lg:block ${enCarril ? 'relative' : ''}`}>
            {enCarril && !muestraElCarril ? null : (<>
            {isDesktopFocusLockActive && !enCarril ? (
              <div className="flex justify-center mb-5">
                <motion.svg
                  width="36"
                  height="36"
                  viewBox="0 0 34 34"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  animate={{ y: [0, 3, 0], opacity: [0.72, 0.3, 0.72] }}
                  transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
                  className="h-10 w-10"
                  style={{ filter: 'drop-shadow(0 0 5px rgba(255,255,255,0.3)) drop-shadow(0 0 10px rgba(189,189,189,0.26))' }}
                >
                  <defs>
                    <linearGradient id="transmediaFocusChevronGrad" x1="3" y1="4" x2="30" y2="30" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#2d2d2d" />
                      <stop offset="0.55" stopColor="#bdbdbd" />
                      <stop offset="1" stopColor="#ffffff" />
                    </linearGradient>
                  </defs>
                  <path d="M7 9.5L17 15.5L27 9.5" stroke="url(#transmediaFocusChevronGrad)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" opacity="0.58" />
                  <path d="M7 16L17 22L27 16" stroke="url(#transmediaFocusChevronGrad)" strokeWidth="2.9" strokeLinecap="round" strokeLinejoin="round" opacity="0.74" />
                  <path d="M7 22.5L17 28.5L27 22.5" stroke="url(#transmediaFocusChevronGrad)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" opacity="0.66" />
                </motion.svg>
              </div>
            ) : null}
            <div
              ref={enCarril ? carrilRef : undefined}
              className={enCarril ? `carril-de-vitrinas ${soloSuTarjeta || juegoCorto ? 'carril-de-vitrinas--sola' : ''} ${escalaEnVentanaBaja < 1 ? 'carril-de-vitrinas--encogida' : ''}` : 'grid grid-cols-3 gap-8 min-h-[720px]'}
              aria-label={enCarril ? 'Las nueve formas' : undefined}
            >
              {(enCarril ? listaDelCarril : visibleShowcases).map((format, index) => {
                const copia = format.__copia ?? 1;
                if (format.__mazo || format.__seVuelveCabina) {
                  return (
                    <div key={`${format.id}-${copia}`} className="carril-de-vitrinas__mazo">
                      {piezaDelMazo(format, copia)}
                    </div>
                  );
                }
                const Icon = format.icon;
                const iconClass = format.iconClass ?? 'text-purple-200';
                const tileGradient =
                  MINIVERSO_TILE_GRADIENTS[format.id] ?? MINIVERSO_TILE_GRADIENTS.default;
                const mirrorEffect =
                  VITRINA_MIRROR_EFFECTS[format.id] ?? VITRINA_MIRROR_EFFECTS.default;
                const isRecommendedTile = recommendedShowcaseId === format.id;
                const isVitrinaRevelada =
                  (desktopVitranaRevealId === format.id ||
                    // Las vitrinas no compiten (Carlos, 13 nov 2026): si la persona
                    // enciende otra, la recomendada se apaga hasta que la suelte.
                    (!CARRIL_PAREJO && isRecommendedTile && hasBienvenidaPass && !isAuthenticated && !desktopVitranaRevealId && !(dosTiempos && formaElegidaId)) ||
                    formaConRecorrido(format.id) ||
                    // La forma concluida lo dice al frente con o sin cuenta (30 nov 2026, noche).
                    formaCumplida(format.id)) &&
                  // En espera (dos tiempos): ni pregunta ni botón.
                  !vitrinaEnEspera(format.id);
                const isFocusCenterTile = enCarril
                  ? format.id === (focusLockShowcaseId ?? recommendedShowcaseId)
                  : index === 1;
                // En el carril el destaque de la recomendada lo hace .carril-vecina.
                const isFocusSideTile = !enCarril && isDesktopFocusLockActive && !isFocusCenterTile;
                const isTransitionTargetTile =
                  isShowcaseOpenTransitionActive && showcaseTransitionTargetId === format.id;
                const isTransitionDimTile =
                  isShowcaseOpenTransitionActive &&
                  showcaseTransitionTargetId !== format.id;
                const deCanto = tarjetaGirandoId === format.id ? 90 : 0;
                const curiosidad = curiosidadDeLaTarjeta(format);
                const tarjeta = (
                  <motion.button
                    key={`${format.id}-${copia}`}
                    type="button"
                    data-tarjeta-recomendada={isRecommendedTile && copia === 1 ? '' : undefined}
                    data-tarjeta-forma={copia === 1 ? format.id : undefined}
                    initial={isSafari ? false : { opacity: 0, y: 20 }}
                    animate={
                      isSafari
                        ? { opacity: 1, y: 0, rotateY: deCanto }
                        : { opacity: 1, y: 0, scale: isTransitionTargetTile ? 1.012 : 1, rotateY: deCanto }
                    }
                    style={{ transformPerspective: 1400, ...(curiosidad?.estilo ?? {}) }}
                    transition={isSafari ? { duration: 0.12, ease: 'linear' } : { duration: 0.32, delay: (index % formats.length) * 0.03, ease: 'easeOut' }}
                    className={`safari-stable-layer group vitrina-pozo-glass vitrina-pozo--${format.id} glass-effect rounded-2xl border border-white/10 bg-black/30 hover:border-purple-400/50 overflow-hidden text-left shadow-[0_20px_60px_rgba(0,0,0,0.55)] flex flex-col min-h-[620px] hover-glow transition ${curiosidad?.clase ?? ''} ${claseDelCuaderno(format.id)} ${formaCumplida(format.id) ? 'vitrina-sin-pie' : ''} ${
                      !CARRIL_PAREJO && isRecommendedTile && !curiosidad?.sinDestaque
                        ? 'border-fuchsia-300/60 shadow-[0_0_0_1px_rgba(244,114,182,0.35),0_24px_80px_rgba(168,85,247,0.3)]'
                        : ''
                    } ${
                      isFocusSideTile || isTransitionDimTile
                        ? 'opacity-45 saturate-50 brightness-75 scale-[0.985]'
                        : ''
                    } ${
                      isTransitionTargetTile ? 'border-purple-300/55 shadow-[0_24px_90px_rgba(88,28,135,0.45)]' : ''
                    } ${
                      isShowcaseOpenTransitionActive ? 'pointer-events-none' : ''
                    } ${
                      !CARRIL_PAREJO && enCarril && copiasDelCarril === 3 && recommendedShowcaseId && !isRecommendedTile && !curiosidad ? 'carril-vecina' : ''
                    }`}
                    onClick={() => {
                      if (isShowcaseOpenTransitionActive) return;
                      if (enCarril) irALaOriginal(copia, carrilRef.current, format.id);
                      entrarPorLaTarjeta(format.id);
                    }}
                    // En escritorio el cursor asoma la pregunta madre de la
                    // apagada (index.css, .vitrina-apagada:hover): primer
                    // contacto, la música entra (Carlos, 15 dic 2026: «en
                    // escritorios con hover y en móviles con tap»).
                    onMouseEnter={() => {
                      if (vitrinaApagada(format.id) && window.matchMedia('(hover: hover) and (min-width: 1024px)').matches) soltarMusicaAlPrimerContacto();
                    }}
                  >
                    <div className="relative vitrina-pozo-glass__media flex-1 min-h-[320px] bg-slate-500/20 overflow-hidden">
                      {format.image ? (
                        <img
                          src={format.image}
                          alt={`Imagen de ${format.title}`}
                          className="showcase-parallax-media safari-stable-media absolute inset-0 h-full w-full object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                      ) : null}
                      {curiosidad?.foto}
                      <div className="absolute inset-0 bg-gradient-to-br from-white/5 via-transparent to-black/20" />
                      {isFocusSideTile ? (
                        <div className="absolute inset-0 bg-black/45 backdrop-blur-[1px]" />
                      ) : null}
                      <div className="vitrina-image-overlay" style={mirrorEffect} />
                      {chipEnEscena(format.id)}
                      <div className="absolute inset-x-0 bottom-0 h-px bg-white/10" />
                      <AnimatePresence>
                        {isVitrinaRevelada && VITRANA_QUESTION_BY_SHOWCASE[format.id] && !laTarjetaTieneDorso(format.id) ? (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.35 }}
                            className="absolute inset-0 z-10 flex items-center justify-center px-7 bg-black/60 backdrop-blur-[3px]"
                          >
                            <p
                              className="vitrina-seed-question"
                              style={{ fontSize: 'clamp(1.15rem, 3.5vw, 1.65rem)' }}
                            >
                              {formaCumplida(format.id) ? <><span className="vitrina-cumplida__ceja">✓ Escena cumplida</span>Ya forma parte de tu obra.</> : VITRANA_QUESTION_BY_SHOWCASE[format.id]}
                            </p>
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </div>
                    {/* El cuaderno en la tarjeta de «Hilar mi memoria», de orilla a orilla (8 dic 2026). */}
                    {memoriaListaEnLaTarjeta(format.id) && SHOWCASE_TO_PORTAL[format.id] ? (
                      <>
                        <ConstelacionEnLaTarjeta portal={SHOWCASE_TO_PORTAL[format.id]} aviso={AVISO_DEL_CUADERNO} chip={ROTULO_DEL_MOMENTO[momentoDeLaForma(SHOWCASE_TO_PORTAL[format.id])] ?? null} conAviso={avisoDelCuadernoId === format.id} nombre={format.title} />
                        {regresoDelCuaderno(format, enCarril ? () => irALaOriginal(copia, carrilRef.current, format.id) : undefined)}
                      </>
                    ) : null}
                    {curiosidad?.bisagra}
                    {botonDeSiempreEnLaBisagra(format, isVitrinaRevelada)}
                    <div className="relative vitrina-pozo-glass__meta p-6 overflow-hidden min-h-[240px]">
                      {curiosidad?.velo}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 opacity-80 pointer-events-none"
                        style={{
                          backgroundImage: tileGradient,
                          filter: 'saturate(1.1)',
                          backgroundSize: '160% 160%',
                          backgroundPosition: '0% 0%',
                        }}
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 opacity-35 mix-blend-screen pointer-events-none"
                        style={{
                          backgroundImage:
                            'radial-gradient(1px 1px at 12% 18%, rgba(248,250,252,0.8), transparent 65%),' +
                            'radial-gradient(1.5px 1.5px at 24% 42%, rgba(241,245,249,0.65), transparent 70%),' +
                            'radial-gradient(2px 2px at 36% 28%, rgba(226,232,240,0.6), transparent 70%),' +
                            'radial-gradient(1px 1px at 44% 62%, rgba(255,255,255,0.45), transparent 70%),' +
                            'radial-gradient(1.5px 1.5px at 52% 18%, rgba(241,245,249,0.55), transparent 70%),' +
                            'radial-gradient(2px 2px at 64% 48%, rgba(226,232,240,0.6), transparent 70%),' +
                            'radial-gradient(1px 1px at 72% 30%, rgba(255,255,255,0.4), transparent 70%),' +
                            'radial-gradient(1.5px 1.5px at 80% 66%, rgba(241,245,249,0.55), transparent 70%),' +
                            'radial-gradient(2px 2px at 88% 22%, rgba(226,232,240,0.6), transparent 70%),' +
                            'radial-gradient(1px 1px at 18% 78%, rgba(255,255,255,0.35), transparent 70%),' +
                            'radial-gradient(1.5px 1.5px at 58% 78%, rgba(241,245,249,0.55), transparent 70%),' +
                            'radial-gradient(1px 1px at 90% 82%, rgba(255,255,255,0.35), transparent 70%)',
                        }}
                      />
                      <div className="absolute inset-0 opacity-30 mix-blend-screen pointer-events-none bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.25),_transparent_55%)]" />
                      <div className="vitrina-curiosidad__verso relative z-10 space-y-4">
                      <div className="flex items-center gap-3">
                        <Icon size={24} className={`${iconClass} drop-shadow-[0_0_12px_rgba(168,85,247,0.35)] transition-transform duration-300 group-hover:-translate-y-1`} />
                        <div>
                          
                          <h3 className="font-display text-2xl text-slate-100">{format.title}</h3>
                        </div>
                      </div>
                      {/* Sin chip «Te recomiendo este» desde el 1 nov 2026 (Carlos): duplicaba
                          señales (velo, pregunta, botón, borde), mentía cuando la persona eligió
                          su propia forma en la cuadrícula del Umbral y desalineaba los renglones. */}
                      {format.vitrinaCopy ? (
                        <p className="whitespace-pre-line text-sm font-light leading-relaxed text-slate-300/70">
                          {format.vitrinaCopy}
                        </p>
                      ) : (
                        <p className="text-sm text-slate-300/85 leading-relaxed min-h-[1.5rem]">
                          {format.instruccion}
                        </p>
                      )}
                      {isVitrinaRevelada && (isRecommendedTile || laTarjetaLlevaElRecorrido(format.id)) && bisagraDeLaForma(format.id) ? (enCarril ? null :
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            entrarPorLaTarjeta(format.id);
                          }}
                          className="group inline-flex items-center gap-2 bisagra-canonica px-4 py-2 text-sm"
                        >
                          {rotuloDeLaVitrina(format.id)}
                          <ArrowRight
                            size={16}
                            className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </button>
                      ) : isVitrinaRevelada && !formaCumplida(format.id) ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            // A iniciar sesión (Carlos, 1 nov 2026). Desde el 14 nov
                            // 2026, en escritorio la tarjeta gira y el login va en
                            // su dorso, sin ventana encima; al entrar, la tarjeta
                            // enseña su pregunta. La recomendada con pase tiene su
                            // propio botón, arriba, que lleva a la forma.
                            if (!isVitrinaCarouselViewport) {
                              girarAlLogin(format.id);
                              return;
                            }
                            writePendingContinuation({
                              source: 'transmedia-vitrana',
                              showcaseId: format.id,
                              presentation: 'narrative-video',
                            });
                            setShowMobilePortalLogin(true);
                          }}
                          className="group inline-flex items-center gap-2 bisagra-canonica px-4 py-2 text-sm"
                        >
                          Quiero habitar este verso
                          <ArrowRight
                            size={16}
                            className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </button>
                      ) : null}

                      </div>
                    </div>
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 z-30 bg-black transition-opacity duration-300 ease-in-out ${
                        isTransitionDimTile ? 'opacity-95' : 'opacity-0'
                      }`}
                    />
                  </motion.button>
                );
                if (copia === 1 && tarjetaConLoginId === format.id) return renderDorsoDeLogin(format, tarjeta);
                return copia === 1 && tarjetaGiradaId === format.id ? renderDorsoDeLaTarjeta(format, tarjeta) : tarjeta;
              })}
            </div>
            {/* Con su tarjeta sola no hay a dónde moverse. */}
            <div className={`${enCarril && modoCarril !== 'boton' && ventanaBaja ? 'carril-flechas-a-los-lados--altas ' : ''}${enCarril && (modoCarril === 'boton' || ventanaBaja) ? 'carril-flechas-a-los-lados' : 'flex items-center justify-center gap-3 mt-6'}${soloSuTarjeta ? ' invisible' : ''}`}>
              <button
                type="button"
                disabled={isShowcaseOpenTransitionActive}
                onClick={enCarril ? () => moverElCarril(-1) : handleShowcasePrevBatch}
                className="h-10 w-10 rounded-full border border-white/15 bg-white/5 text-slate-200 hover:text-white hover:border-purple-300/40 transition disabled:opacity-45 disabled:pointer-events-none"
                aria-label="Vitrina anterior"
              >
                ←
              </button>
              <button
                type="button"
                disabled={isShowcaseOpenTransitionActive}
                onClick={enCarril ? () => moverElCarril(1) : handleShowcaseNextBatch}
                className="h-10 w-10 rounded-full border border-white/15 bg-white/5 text-slate-200 hover:text-white hover:border-purple-300/40 transition disabled:opacity-45 disabled:pointer-events-none"
                aria-label="Siguiente vitrina"
              >
                →
              </button>
            </div>
            </>)}
              </div>
              {showcaseOverlay}
              <AnimatePresence>
                {memoriaSolaId ? (
                  <MemoriaSola
                    key={memoriaSolaId}
                    deGolpe={vestibuloDeGolpe}
                    vuelta={viajeDeVuelta}
                    cuadernoTarde={cuadernoTarde}
                    sinPantallita={cuadernoSinPantallita}
                    portal={SHOWCASE_TO_PORTAL[memoriaSolaId]}
                    question={VITRANA_QUESTION_BY_SHOWCASE[memoriaSolaId]}
                    isMobileViewport={isMobileViewport}
                    onCerrar={cerrarLaMemoriaSola}
                    onEmpezarOtraForma={empezarOtraFormaDesdeElPozo}
                    onAbrirMiniverso={abrirMiniversoDesdeElVestibulo}
                    onTransicionHecha={cerrarLaMemoriaSola}
                    onRequireLogin={(info) => {
                      const forma = info?.showcaseId ? formats.find((f) => f.id === info.showcaseId) : null;
                      setLoginDeLaForma(forma ? { arte: forma.image, nombre: info.forma ?? forma.title } : null);
                      setShowMobilePortalLogin(true);
                    }}
                  />
                ) : null}
              </AnimatePresence>
              {showcaseDipToBlackOverlay}
              {oraculoOverlay}
              {causeSiteOverlay}
              {gatBalanceToastOverlay}
              {quironFullOverlay}
              {quironAftercareOverlay}
              {pdfPrecareOverlay}
              {pdfAftercareOverlay}
              {tokenPrecareOverlay}
              {movementActionOverlay}
              {imagePreviewOverlay}
              {pdfPreviewOverlay}

              {renderExplorerBadge()}
            </>
          ) : null}
          {/* #apoya y CTA extraídos a AlianzaSocial.jsx */}
        </div>
      </section>

      {hasLoadedMiniverseModal ? (
        <Suspense fallback={null}>
          <MiniverseModal
            open={isMiniverseOpen}
            onClose={handleCloseMiniverses}
            contextLabel={miniverseContext}
            initialTabId={miniverseInitialTabId}
            onSelectMiniverse={handleSelectMiniverse}
            shelved={isMiniverseShelved}
            stayOpenOnSelect
          />
        </Suspense>
      ) : null}
      {showBadgeLoginOverlay && hasLoadedBadgeLoginOverlay ? (
        <Suspense fallback={null}>
          <LoginOverlay onClose={handleCloseBadgeLogin} />
        </Suspense>
      ) : null}
      {showMobilePortalLogin && hasLoadedMobilePortalLogin ? (
        <Suspense fallback={null}>
          <LoginOverlay
            onClose={() => { setShowMobilePortalLogin(false); setLoginDeLaForma(null); }}
            arte={loginDeLaForma?.arte ?? null}
            /* Textos elegidos por Carlos (28 nov 2026): la forma es la escena
               que te espera, no un lugar al que se cruza. */
            ceja={loginDeLaForma ? 'Tu siguiente escena' : null}
            titulo={loginDeLaForma?.nombre ?? null}
            frase={loginDeLaForma ? 'Lo que digas en cada escena se guarda para tu acto final.' : null}
            boton={loginDeLaForma ? 'Cruzar al otro lado' : null}
          />
        </Suspense>
      ) : null}

      {MINIVERSO_EDITORIAL_INTERCEPTION_ENABLED && isMiniversoEditorialModalOpen ? (
        <div className="fixed inset-0 z-[190] flex items-center justify-center overflow-y-auto overflow-x-hidden overscroll-none">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={handleCloseMiniversoEditorialModal} />
          <div className="relative z-10 my-10 w-[calc(100vw-2rem)] max-w-xl">
            <div className="glass-effect rounded-3xl border border-white/10 bg-slate-950/95 shadow-2xl p-8 md:p-10 text-center space-y-6">
              <h3 className="font-display text-3xl md:text-4xl text-slate-50">
                “Este espacio se activará después de la función.”
              </h3>
              <p className="text-base md:text-lg text-slate-200/90 leading-relaxed">
                Las expansiones narrativas ya están en marcha,<br />
                pero hoy el foco está en la obra en escena.<br />
                <br />
                Nos vemos en el teatro.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:justify-center sm:items-center">
          
                <button
                  type="button"
                  onClick={handleEditorialCtaClick}
                  className="px-4 py-2 rounded-full bg-white/10 text-sm font-semibold uppercase tracking-[0.3em] text-purple-100 hover:bg-white/20 transition"
                >
                  ¿Conoces nuestra causa social?
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {isTazaARActive && isMobileARFullscreen ? (
        <div className="fixed inset-0 z-40 bg-black">
          <Suspense fallback={<div className="h-full w-full bg-black" />}>
            <ARExperience
              targetSrc="/webar/taza/taza.mind"
              phrases={showcaseDefinitions.lataza.phrases}
              showScanGuide
              guideImageSrc="/webar/taza/taza-marker.jpg"
              guideLabel="Alinea la ilustración de la taza con el contorno. No necesita ser exacto."
              onExit={handleCloseARExperience}
              initialCameraReady
              onError={handleARError}
            />
          </Suspense>
        </div>
      ) : null}
      {hasLoadedAutoficcionPreview ? (
        <Suspense fallback={null}>
          <AutoficcionPreviewOverlay
            open={showAutoficcionPreview}
            onClose={() => setShowAutoficcionPreview(false)}
          />
        </Suspense>
      ) : null}
      {showLiteraturaApp ? (
        <Suspense fallback={null}>
          <LiteraturaAppOverlay
            open={showLiteraturaApp}
            enVentana={artefactoDesdeLaTarjetaId === 'miniversoNovela'}
            onRequireLogin={() => setShowMobilePortalLogin(true)}
            onClose={(sessionContext) => {
              setShowLiteraturaApp(false);
              // D-69 (9 oct 2026): el sello lo da el gesto, no la ventana.
              // experience_ts lo escribe lib/sello.js cuando la app anuncia el
              // gesto (enunciado o declinado). Cerrar sin gesto no sella: el
              // artefacto queda a cuestas (D-49). Aquí solo se guarda el
              // contexto del debate si la persona llegó a "Iniciar debate".
              if (sessionContext?.fragment_id || sessionContext?.plano || sessionContext?.initiator) {
                try {
                  const key = 'gatoencerrado:resonance:literatura';
                  const existing = JSON.parse(localStorage.getItem(key) || '{}');
                  localStorage.setItem(key, JSON.stringify({
                    ...existing,
                    ...(sessionContext?.fragment_id ? { l2_fragment_id: sessionContext.fragment_id } : {}),
                    ...(sessionContext?.plano ? { l2_plano: sessionContext.plano } : {}),
                    ...(sessionContext?.initiator ? { l2_initiator: sessionContext.initiator } : {}),
                  }));
                } catch { /* ignore */ }
              }
              // La conversación ocurrió dentro del Marcador (14 oct 2026): si terminó,
              // el sitio la da por hecha y sigue con En el foco; si quedó a medias,
              // la entrada vuelve a ofrecer la escena.
              if (sessionContext?.conversacion === 'terminada') {
                try {
                  const key = 'gatoencerrado:resonance:literatura';
                  const existing = JSON.parse(localStorage.getItem(key) || '{}');
                  localStorage.setItem(key, JSON.stringify({
                    ...existing,
                    l2_conv_done: true,
                    l2_escena_terminada: true,
                    l2_current_question: null,
                    l2_current_turn: null,
                    l2_conv_error: false,
                    dashboard_active_level: 3,
                  }));
                } catch { /* ignore */ }
              }
              refreshActivePortalL1();
              // Quien entró desde la tarjeta vuelve a la tarjeta (14 nov 2026).
              if (artefactoDesdeLaTarjetaId === 'miniversoNovela') {
                volverALaTarjeta('miniversoNovela');
                return;
              }
              setIsLiteraturaResonanceOpen(true);
            }}
          />
        </Suspense>
      ) : null}
    </>
  );
};

export default Transmedia;
