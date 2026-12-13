import React, { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { leerRecuerdoDelPrimerActo } from '@/lib/recuerdoDelPrimerActo';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
const TicketPurchaseModal = React.lazy(() => import('@/components/TicketPurchaseModal'));
const GatokensRevealModal = React.lazy(() => import('@/components/GatokensRevealModal'));
const VideoNarrativeAutoplay = React.lazy(() => import('@/components/VideoNarrativeAutoplay'));
const isotipoGatoWebp = '/assets/isotipo_hero.webp';
const isotipoGatoDesktopWebp = '/assets/isotipo_hero_desktop_a.webp';
import PWAInstructionsOverlay, { masTardeLlegaEn } from '@/components/PWAInstructionsOverlay';
import PWAFirstLaunchWelcome from '@/components/PWAFirstLaunchWelcome';
import { RESONANCE_BRIDGE_VIDEO_ENABLED } from '@/components/transmedia/transmediaConstants';
import { useNavigate, useLocation } from 'react-router-dom';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import useSignalDriftText from '@/hooks/useSignalDriftText';
import { consumeBienvenidaGatokensRevealPending, setBienvenidaReturnPath } from '@/lib/bienvenida';
import {
  getHeroAmbientAudio,
  getHeroAmbientState,
  subscribeHeroAmbient,
  readHeroAudioEnabledPreference,
  writeHeroAudioEnabledPreference,
  pauseHeroAmbient,
  resumeHeroAmbientPlayback,
  toggleHeroAmbientMuted,
  setHeroAmbientMuted,
} from '@/lib/heroAmbientAudio';
import { safeGetItem, safeSetItem } from '@/lib/safeStorage';
import { createHeroStars } from '@/lib/heroStars';
import { extractRecommendedAppId, resolveShowcaseFromAppId } from '@/lib/bienvenidaBridge';
import { NARRATIVE_VIDEO_URL_DESKTOP } from '@/lib/narrativeVideo';
import {
  showcaseDefinitions,
  ORACULO_RECOMMENDED_SHOWCASE_KEY,
} from '@/components/transmedia/transmediaConstants';
import {
  readSceneStartsActivated,
  readIndexStartsRevealed,
  readUmbralPendiente,
  writeHeroActivatedToSession,
  writeIndexCueUsedToSession,
  HERO_RITUAL_RESET_EVENT,
} from '@/lib/heroActivation';
import { consumePendingContinuation } from '@/lib/pendingContinuation';
import { pedirElMomento } from '@/lib/umbralDelRegreso';
import { precargarVitrinas } from '@/lib/precargaVitrinas';
import {
  getPwaInstallFlow,
  readPwaInstallStep,
  writePwaInstallStep,
  PWA_INSTALL_STEP_COUNT,
} from '@/lib/pwaInstallGuide';

const POZO_HERO_REVEAL_KEY = 'gatoencerrado:pozo-hero-reveal:v1';

const SUPABASE_STORAGE = `${import.meta.env.VITE_SUPABASE_URL || ''}/storage/v1/object/public`;
const HERO_LOGGED_IN_AUDIO_URL = `${SUPABASE_STORAGE}/Sonoridades/audio/A2_Melody_MSTR.m4a`;
const HERO_LOGGED_IN_AUDIO_FALLBACK_URL = `${SUPABASE_STORAGE}/Sonoridades/audio/A2_Melody_MSTR.wav`;
const HERO_LOGGED_IN_AUDIO_VOLUME = 0.35;
const HERO_AUDIO_MIN_AUDIBLE_VOLUME = 0.015;
const HERO_AUDIO_PLAY_RETRY_MS = 2500;
const HERO_AUDIO_IDLE_RETRY_MS = 6000;
// Id del # real en Header.jsx — destino de la animación de transmigración.
const HEADER_INDEX_HASHTAG_ID = 'header-index-hashtag';
const HERO_TITLE = 'GATOENCERRADO';
const HERO_BRAND_LABEL = '#GATOENCERRADO';
const HERO_INACTIVE_ECHO_TEXT = 'Ante la duda, pulsa el gato';
// La cinta da nueve vueltas a su frase. Cada letra ocupa 10 unidades del
// trazo (las 2700 de antes para «Ante la duda…»): con las frases del umbral
// del regreso, más largas, la letra no se aprieta (Carlos, 21 nov 2026).
const HERO_INACTIVE_SIGNAL_LOOPS = 9;
const HERO_INACTIVE_SIGNAL_UNITS_PER_CHAR = 10;
// Una obra dentro de otra (Carlos, 22 nov 2026): en escritorio la orbe se
// sienta sobre la esfera turquesa de la cabina. La cabina de fondo es una
// imagen de 2560 × 1440 con object-fit: cover, object-position 50% 28% y
// translateY(10.25%) scale(1.1) (App.jsx, HERO_BACKGROUND_VARIANTS, e
// index.css, --hero-cabina-shift); el centro de la esfera está en y = 178.5
// de la imagen. Devuelve dónde cae en la ventana: casi siempre al 18.9 % del
// alto, salvo en pantallas más anchas que 16:9.
const CABINA_ANCHO = 2560;
const CABINA_ALTO = 1440;
const CABINA_ESFERA_Y = 178.5;
const CABINA_POSICION_Y = 0.28;
const CABINA_DESPLAZAMIENTO = 0.1025;
const CABINA_ESCALA = 1.1;
const yEnLaVentana = (yDeLaImagen, ancho, alto) => {
  const escala = Math.max(ancho / CABINA_ANCHO, alto / CABINA_ALTO);
  const arriba = (alto - CABINA_ALTO * escala) * CABINA_POSICION_Y;
  const y = arriba + yDeLaImagen * escala;
  return alto / 2 + CABINA_ESCALA * (y - alto / 2) + CABINA_DESPLAZAMIENTO * alto;
};
const yDeLaEsferaDeLaCabina = (ancho, alto) => yEnLaVentana(CABINA_ESFERA_Y, ancho, alto);
// Las puntas de las orejas del gato, en y = 498 de la imagen (43 % del alto en
// 1440 × 900): el título se apoya justo encima para no taparle la cara
// (Carlos, 22 nov 2026: «ya no soportaba ver que el título le tapara la cara
// al gato»).
const CABINA_OREJAS_Y = 498;
const yDeLasOrejasDelGato = (ancho, alto) => yEnLaVentana(CABINA_OREJAS_Y, ancho, alto);
// Solo pantallas con mouse: el iPad en horizontal conserva su hero de antes.
const HERO_ESCRITORIO_QUERY = '(min-width: 1024px) and (hover: hover) and (pointer: fine)';
// La misma distribución en teléfono y tableta, en vertical y en horizontal
// (Carlos, 23 nov 2026, con su maqueta): orbe sobre la esfera, título a la
// mitad entre la orbe y las orejas del gato, subtítulo a la mitad entre la
// orbe y el título. Queda fuera el teléfono acostado: su cabina no muestra la
// esfera. Hay dos cabinas (App.jsx): la de teléfono, 1080 × 1920, hasta 767 px
// (esfera en y = 242, orejas en y = 664), y la ancha, 2560 × 1440 (178.5 y
// 498). Se mide la imagen misma, que es fija y en iOS cambia de alto con las
// barras del navegador.
const HERO_TACTIL_QUERY = '(max-width: 639px), (min-height: 520px)';
// La mitad del alto chico de la ventana (50svh), donde el título iba antes.
// Se mide con una sonda invisible: en iOS no coincide con innerHeight.
let sondaDeMitad = null;
const mitadDeLaVentanaChica = () => {
  if (!sondaDeMitad || !sondaDeMitad.isConnected) {
    sondaDeMitad = document.createElement('div');
    sondaDeMitad.setAttribute('aria-hidden', 'true');
    sondaDeMitad.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:50vh;height:50svh;visibility:hidden;pointer-events:none;';
    document.body.appendChild(sondaDeMitad);
  }
  return sondaDeMitad.offsetHeight;
};
const CABINA_DE_TELEFONO = { ancho: 1080, alto: 1920, esfera: 242, orejas: 664 };
const CABINA_ANCHA = { ancho: CABINA_ANCHO, alto: CABINA_ALTO, esfera: CABINA_ESFERA_Y, orejas: CABINA_OREJAS_Y };
// Devuelve, en la ventana, dónde caen la esfera y las orejas de la cabina.
const laCabinaEnLaVentana = () => {
  const imagen = document.querySelector('img.hero-guest-cabina');
  const raiz = document.documentElement;
  const esDeTelefono = imagen?.currentSrc
    ? /mobile/.test(imagen.currentSrc)
    : window.matchMedia('(max-width: 767px)').matches;
  const cabina = esDeTelefono ? CABINA_DE_TELEFONO : CABINA_ANCHA;
  const anchoCaja = imagen?.offsetWidth || raiz.clientWidth;
  const altoCaja = imagen?.offsetHeight || raiz.clientHeight;
  const escala = Math.max(anchoCaja / cabina.ancho, altoCaja / cabina.alto);
  const arriba = (altoCaja - cabina.alto * escala) * CABINA_POSICION_Y;
  let enLaVentana;
  if (imagen && imagen.offsetHeight > 0) {
    // La caja ya trae su translateY y su scale(1.1): se lee de su rectángulo.
    const caja = imagen.getBoundingClientRect();
    enLaVentana = (y) => caja.top + (arriba + y * escala) * (caja.height / altoCaja);
  } else {
    const desplazamiento = raiz.clientWidth >= 769 ? CABINA_DESPLAZAMIENTO : 0.075;
    enLaVentana = (y) => altoCaja / 2 + CABINA_ESCALA * (arriba + y * escala - altoCaja / 2) + desplazamiento * altoCaja;
  }
  return { esfera: enLaVentana(cabina.esfera), orejas: enLaVentana(cabina.orejas) };
};

const leerTranslateY = (elemento) => Number.parseFloat(
  String(window.getComputedStyle(elemento).translate || '').split(' ')[1]
) || 0;

// La punta del trazo de la cinta (y = 665 en el viewBox de 500 × 620) queda
// bajo el centro de la espiral (y = 378, sobre la orbe) a esta fracción de su
// alto. El [#] sube hasta ahí.
const HERO_INACTIVE_SIGNAL_TAIL_RATIO = ((665 - 378) / 620).toFixed(5);
// El [#] se queda insinuado hasta que la cascada completa alcanza el umbral.
// Así el brillo del símbolo es la consecuencia visual del eco, no una segunda
// instrucción separada.
const HERO_HASH_INSINUATED_OPACITY = 0.28;
// La espiral sustituye a la vieja frase mecanografiada. Desde el 12 dic 2026
// llega ya desarrollada (Carlos, por quienes la probaron: «podría ser más
// impactante si empieza desarrollada desde el inicio… el desarrollamiento no
// les gustó»): antes se dibujaba desde la orbe durante 5.2 s y el [#] no
// respondía hasta el final. Ahora aparece entera con un fundido, la frase
// corre desde el primer instante hacia la punta que toca el [#], y el [#] se
// enciende al segundo y medio: sigue siendo consecuencia de la cinta.
const HERO_INACTIVE_SIGNAL_REVEAL_MS = 1500;
const HERO_INACTIVE_SIGNAL_DRIFT_START_MS = 0;
const HERO_INACTIVE_SIGNAL_ENTRADA_S = 1;
// El margen conserva el primer «Ante» completo durante el segundo de
// desplazamiento que antecede a la llegada al [#].
const HERO_INACTIVE_SIGNAL_TEXT_OFFSET = 24;
const PWA_INSTRUCTIONS_SUBTITLE = 'Esta obra se disfruta más como app instalada.';
// Tras cerrar el sheet de instrucciones, no se vuelve a interceptar el primer
// tap del hashtag hasta que pase este tiempo — sin esto, cada visita nueva
// repetía la misma pregunta aunque el usuario ya hubiera contestado.
const HERO_PWA_PROMPT_DECLINED_KEY = 'gatoencerrado:pwa-install-declined-at';
const HERO_PWA_PROMPT_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000;
// La cuarta (30 sep 2026) invita sin preguntar: el eco ya promete «una sola
// pregunta» antes de activar. Va al final del ciclo para pasarle el turno a
// quien visita; como fantasma tardaría casi un minuto en salir.
const HERO_ROTATING_SUBTITLES = [
  'Es la obra que ocurre en ti',                  // canónico, intacto
  'Basada en emociones que aún no tienen nombre', // intacto
  'Nueve formas. Una manera de encontrarse',      // intacto
  'Lo que digas hoy vuelve días después',          // intacto
  ];

const HERO_GHOST_SUBTITLES = [
  'Sí: aquí hay gato encerrado',                // la única con «aquí»
  'Tú decides hasta dónde entrar',                // intacto
  'La ficción también escucha',
];

const HeroInactiveSignal = ({
  prefersReducedMotion = false,
  centerY = null,
  onReachThreshold,
  frase = HERO_INACTIVE_ECHO_TEXT,
}) => {
  const primaryDriftRef = useRef(null);
  const memoryDriftRef = useRef(null);
  const svgRef = useRef(null);
  // Si la cinta nace con la portada fuera de la vista, nace en pausa (ver
  // «La portada fuera de la vista no anima», más abajo).
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !svg.closest('[data-fuera-de-vista]')) return;
    try { svg.pauseAnimations(); } catch { /* sin SMIL: nada que pausar */ }
  }, []);
  // El desplazamiento recorre exactamente una vuelta de la frase, así el bucle
  // no se nota; la duración crece con ella para que la velocidad no cambie.
  const vuelta = `${frase} · `;
  const largoDeVuelta = vuelta.length * HERO_INACTIVE_SIGNAL_UNITS_PER_CHAR;
  const loopText = vuelta.repeat(HERO_INACTIVE_SIGNAL_LOOPS);
  const textLength = String(largoDeVuelta * HERO_INACTIVE_SIGNAL_LOOPS);
  const driftTo = HERO_INACTIVE_SIGNAL_TEXT_OFFSET - largoDeVuelta;
  const ritmo = largoDeVuelta / 300;

  useEffect(() => {
    if (typeof onReachThreshold !== 'function') return undefined;
    // Respaldo de la propia animación SVG: algunos WebKit/Chromium no emiten
    // onAnimationComplete dentro de <mask>. Comparte exactamente la duración
    // de la revelación, así que no crea una segunda coreografía paralela.
    const timerId = window.setTimeout(
      onReachThreshold,
      prefersReducedMotion ? 120 : HERO_INACTIVE_SIGNAL_REVEAL_MS
    );
    return () => window.clearTimeout(timerId);
  }, [onReachThreshold, prefersReducedMotion]);

  useEffect(() => {
    if (prefersReducedMotion) return undefined;
    // El texto ya fluye al encenderse el gato. Su margen inicial evita perder
    // el comienzo de la frase durante este breve anticipo.
    const timerId = window.setTimeout(() => {
      primaryDriftRef.current?.beginElement();
      memoryDriftRef.current?.beginElement();
    }, HERO_INACTIVE_SIGNAL_DRIFT_START_MS);
    return () => window.clearTimeout(timerId);
  }, [prefersReducedMotion]);

  return (
    <motion.div
      className="hero-inactive-signal"
      // La cinta completa se anuncia una sola vez: las dos hileras visibles
      // son una misma frase y la segunda funciona como persistencia analógica.
      role="img"
      aria-label={frase}
      initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, filter: 'blur(4px)' }}
      // Al terminar de entrar suelta el filtro: blur(0px) seguía siendo un
      // filtro sobre toda la animación de la cinta (pesa en el teléfono, 2 dic
      // 2026). La salida vuelve a partir de blur(0px).
      animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }}
      exit={
        prefersReducedMotion
          ? { opacity: 0 }
          : {
              opacity: 0,
              y: '17vh',
              scale: 0.12,
              filter: ['blur(0px)', 'blur(8px)'],
              // La salida conserva su paso de siempre; solo la entrada se alargó.
              transition: { duration: 0.58, ease: [0.22, 1, 0.36, 1] },
            }
      }
      transition={
        prefersReducedMotion
          ? { duration: 0.12 }
          : { duration: HERO_INACTIVE_SIGNAL_ENTRADA_S, ease: [0.22, 1, 0.36, 1] }
      }
      style={{
        '--hero-signal-center-y': centerY === null ? '40vh' : `${centerY}px`,
      }}
    >
      <div className="hero-inactive-signal__frame">
        <svg
          ref={svgRef}
          className="hero-inactive-signal__svg"
          viewBox="0 0 500 620"
          preserveAspectRatio="xMidYMid meet"
          aria-hidden="true"
        >
        <defs>
          <linearGradient
            id="hero-inactive-signal-fade"
            x1="0"
            y1="0"
            x2="0"
            y2="620"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="black" />
            <stop offset="0.16" stopColor="white" stopOpacity="0.08" />
            <stop offset="0.38" stopColor="white" stopOpacity="0.38" />
            <stop offset="0.72" stopColor="white" stopOpacity="0.88" />
            <stop offset="1" stopColor="white" />
          </linearGradient>
          <radialGradient id="hero-inactive-signal-tip-fade" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="black" />
            <stop offset="0.34" stopColor="black" stopOpacity="0.92" />
            <stop offset="0.72" stopColor="black" stopOpacity="0.36" />
            <stop offset="1" stopColor="black" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="hero-inactive-signal-tail-fade" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="black" stopOpacity="0.9" />
            <stop offset="0.3" stopColor="black" stopOpacity="0.78" />
            <stop offset="0.68" stopColor="black" stopOpacity="0.3" />
            <stop offset="1" stopColor="black" stopOpacity="0" />
          </radialGradient>
          <mask
            id="hero-inactive-signal-mask"
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="500"
            height="700"
          >
            <rect width="500" height="700" fill="url(#hero-inactive-signal-fade)" />
            <circle
              cx="250"
              cy="378"
              r="92"
              fill="url(#hero-inactive-signal-tip-fade)"
            />
            {/* La cola se disuelve al llegar al [#] en vez de cortarse letra
                por letra (Carlos, 22 nov 2026: «se come una letra por
                letra»). Centrada en la punta del trazo; deja un rastro
                tenue que toca al [#]. */}
            <circle
              cx="304"
              cy="667"
              r="88"
              fill="url(#hero-inactive-signal-tail-fade)"
            />
          </mask>
          <mask
            id="hero-inactive-signal-reveal-mask"
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="500"
            height="700"
          >
            <rect width="500" height="700" fill="black" />
            <motion.path
              d="M 248 378 C 268 388 273 414 255 428 C 233 446 197 433 192 403 C 186 367 220 335 262 352 C 318 375 328 445 280 480 C 228 517 154 485 133 417 C 111 345 155 270 235 268 C 329 266 402 341 403 438 C 440 525 395 630 307 665"
              fill="none"
              stroke="white"
              strokeWidth="58"
              strokeLinecap="round"
              // Entera desde el inicio: ya no se dibuja (12 dic 2026). El
              // temporizador de arriba marca el encendido del [#].
              initial={{ pathLength: 1 }}
            />
          </mask>
          <path
            id="hero-inactive-signal-path-primary"
            d="M 300 665 C 390 630 440 525 411 438 C 411 337 333 258 235 260 C 150 262 104 342 127 419 C 149 492 229 526 284 486 C 336 448 325 371 265 347 C 218 328 180 363 187 404 C 193 439 234 453 260 433 C 281 417 276 384 251 372"
          />
          <path
            id="hero-inactive-signal-path-memory"
            d="M 314 665 C 400 628 429 523 396 438 C 395 345 324 273 235 275 C 160 277 118 347 139 415 C 159 478 228 508 276 473 C 320 441 311 378 260 358 C 221 343 192 371 197 402 C 202 427 231 438 250 423 C 264 412 261 392 245 384"
          />
          <path
            id="hero-inactive-signal-path-spine"
            d="M 307 665 C 395 630 440 525 403 438 C 402 341 329 266 235 268 C 155 270 111 345 133 417 C 154 485 228 517 280 480 C 328 445 318 375 262 352 C 220 335 186 367 192 403 C 197 433 233 446 255 428 C 273 414 268 388 248 378"
          />
        </defs>

        <g mask="url(#hero-inactive-signal-mask)">
          <g mask="url(#hero-inactive-signal-reveal-mask)">
          <use
            href="#hero-inactive-signal-path-spine"
            className="hero-inactive-signal__spine"
          />
          <text
            className="hero-inactive-signal__text hero-inactive-signal__text--memory"
            textLength={textLength}
            lengthAdjust="spacing"
          >
            <textPath href="#hero-inactive-signal-path-memory" startOffset={HERO_INACTIVE_SIGNAL_TEXT_OFFSET}>
              {loopText}
              {!prefersReducedMotion ? (
                <animate
                  ref={memoryDriftRef}
                  attributeName="startOffset"
                  begin="indefinite"
                  from={HERO_INACTIVE_SIGNAL_TEXT_OFFSET}
                  to={driftTo}
                  dur={`${(21 * ritmo).toFixed(2)}s`}
                  repeatCount="indefinite"
                />
              ) : null}
            </textPath>
          </text>

          <text
            className="hero-inactive-signal__text hero-inactive-signal__text--primary"
            textLength={textLength}
            lengthAdjust="spacing"
          >
            <textPath href="#hero-inactive-signal-path-primary" startOffset={HERO_INACTIVE_SIGNAL_TEXT_OFFSET}>
              {loopText}
              {!prefersReducedMotion ? (
                <animate
                  ref={primaryDriftRef}
                  attributeName="startOffset"
                  begin="indefinite"
                  from={HERO_INACTIVE_SIGNAL_TEXT_OFFSET}
                  to={driftTo}
                  dur={`${(18 * ritmo).toFixed(2)}s`}
                  repeatCount="indefinite"
                />
              ) : null}
            </textPath>
          </text>
          </g>
        </g>
        </svg>
      </div>
    </motion.div>
  );
};

const HERO_ROTATING_SUBTITLE_PLACEHOLDER =
'Un sistema narrativo transmedial';
const HERO_SUBTITLE_ROTATION_MS = 3800;
// El eslogan canónico (primer subtítulo) compite visualmente con el
// movimiento del # al activarse la escena — le damos un poco más de tiempo
// de lectura solo esa primera vez, antes de entrar al ritmo normal.
const HERO_SUBTITLE_FIRST_ROTATION_EXTRA_MS = 0;
const HERO_STARFIELD_STAR_COUNT_MOBILE = 165;
// Fuera del teléfono había la mitad de estrellas por espacio (300 en una
// pantalla cuatro veces más grande que la del teléfono); con 480 la densidad
// se parece (Carlos, 22 nov 2026).
const HERO_STARFIELD_STAR_COUNT_DESKTOP = 480;

// Estrellas fugaces: pocas, esporádicas (ciclo largo + delay propio) y
// confinadas a la mitad superior, para no cruzar el título ni el # 3D.
const HERO_SHOOTING_STAR_COUNT = 2;

const createHeroShootingStars = () =>
  Array.from({ length: HERO_SHOOTING_STAR_COUNT }).map((_, index) => ({
    id: index,
    x: 15 + Math.random() * 60,
    y: 6 + Math.random() * 30,
    delay: Math.random() * 22,
    duration: 24 + Math.random() * 10,
  }));

// Estrella fugaz "a demanda": una por gesto de swipe/tap/scroll bloqueado,
// con cooldown para que no se sienta como gimmick si el usuario insiste.
const GESTURE_SHOOTING_STAR_COOLDOWN_MS = 3000;
const GESTURE_SHOOTING_STAR_LIFETIME_MS = 1000;

const readIsRunningAsInstalledPwa = () => {
  if (typeof window === 'undefined') return false;
  const isStandaloneDisplay = window.matchMedia?.('(display-mode: standalone)').matches;
  const isIosStandalone = window.navigator?.standalone === true;
  return Boolean(isStandaloneDisplay || isIosStandalone);
};

const readHeroPwaPromptRecentlyDeclined = () => {
  const declinedAt = Number(safeGetItem(HERO_PWA_PROMPT_DECLINED_KEY));
  if (!declinedAt) return false;
  return Date.now() - declinedAt < HERO_PWA_PROMPT_COOLDOWN_MS;
};

const Hero = () => {
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [isGatokensModalOpen, setIsGatokensModalOpen] = useState(false);
  const [recommendedVitranaId, setRecommendedVitranaId] = useState(null);
  const [isUmbralReveal, setIsUmbralReveal] = useState(false);
  const [autoVideoFormatId, setAutoVideoFormatId] = useState(null);
  const [isAutoVideoOpen, setIsAutoVideoOpen] = useState(false);
  const [heroSubtitleIndex, setHeroSubtitleIndex] = useState(0);
  const [heroGhostSubtitle, setHeroGhostSubtitle] = useState(null);
  const heroSectionRef = useRef(null);
  const heroContentRef = useRef(null);
  const heroLogoAnchorRef = useRef(null);
  const [heroSignalCenterY, setHeroSignalCenterY] = useState(null);
  const heroAudioMutedRef = useRef(false);
  const audioGestureUnlockRef = useRef(false);
  const lastHeroAudioPlayAttemptRef = useRef(0);
  const [isHeroAudioMuted, setIsHeroAudioMuted] = useState(false);
  const [isHeroAudioPlaying, setIsHeroAudioPlaying] = useState(false);
  // La PWA instalada arranca con la escena ya activada — sin el clic ritual
  // y, por lo tanto, sin depender de que el #3D termine de cargar por red
  // (ver readIsRunningAsInstalledPwa abajo: es la misma lectura que usa
  // isInstalledPwa, pero se necesita aquí antes de que ese estado exista,
  // en el initializer de useState). Carlos, 2026-08-19: "me gustaría
  // empezar con la escena activada automáticamente cuando se abra la PWA."
  const [hasActivatedAudio, setHasActivatedAudio] = useState(
    () => readSceneStartsActivated()
  );
  // Mientras se lee la cinta, las vitrinas del segundo acto se descargan por
  // detrás (lib/precargaVitrinas.js), unos segundos después de que la portada
  // terminó de cargar, para no competir con ella.
  useEffect(() => {
    precargarVitrinas({ demora: 2500 });
  }, []);
  // El acomodo del hero (más abajo) lee si la escena está encendida sin
  // volver a montarse; al cambiar, se le pide que se acomode otra vez.
  const escenaEncendidaRef = useRef(hasActivatedAudio);
  const acomodarHeroRef = useRef(null);
  useEffect(() => {
    escenaEncendidaRef.current = hasActivatedAudio;
    acomodarHeroRef.current?.();
  }, [hasActivatedAudio]);
  // El umbral del regreso (Carlos, 21 nov 2026; lib/umbralDelRegreso.js):
  // quien vuelve con algo pendiente ve en la cinta su momento y el gato lo
  // lleva ahí. Se lee una vez al montar, igual que la decisión de entrada.
  const [umbral] = useState(() => readUmbralPendiente());
  // «Explorar el universo» enciende la escena sin llevarlo a ningún lado.
  const irAlMomentoRef = useRef(true);
  const [hasUsedIndexCue, setHasUsedIndexCue] = useState(
    () => readIndexStartsRevealed()
  );
  const [transmigrationOrigin, setTransmigrationOrigin] = useState(null);
  const hashtagAnchorRef = useRef(null);
  const userActivatedRef = useRef(readSceneStartsActivated());
  const audioActivatedOnceRef = useRef(readSceneStartsActivated());
  const [isHeroInViewport, setIsHeroInViewport] = useState(true);
  const [isHeroPwaInstructionsOpen, setIsHeroPwaInstructionsOpen] = useState(false);
  const pwaInstallFlow = useMemo(getPwaInstallFlow, []);
  const [pwaInstallStep, setPwaInstallStep] = useState(() => readPwaInstallStep(pwaInstallFlow.id));
  const pwaInstructionsAnchorRef = useRef(null);
  const lastPwaStepAtRef = useRef(0);
  const [hasEchoReachedThreshold, setHasEchoReachedThreshold] = useState(false);
  const hasCompletedEchoRevealRef = useRef(false);
  const prefersReducedMotion = useReducedMotion();
  const [isInstalledPwa, setIsInstalledPwa] = useState(readIsRunningAsInstalledPwa);
  const [isMobileViewport, setIsMobileViewport] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(max-width: 768px)').matches;
  });
  // Cuenta fija al montar (no reactiva a resize) para que las estrellas no
  // se rebarajen si el usuario cruza el breakpoint móvil/desktop en vivo.
  const heroStars = useMemo(
    () => createHeroStars(isMobileViewport ? HERO_STARFIELD_STAR_COUNT_MOBILE : HERO_STARFIELD_STAR_COUNT_DESKTOP),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const heroShootingStars = useMemo(createHeroShootingStars, []);
  // Estrellas fugaces "a demanda" — una por gesto de swipe/tap/scroll
  // mientras el scroll está bloqueado en Estado Cero, para que el usuario
  // sienta respuesta en vez de fricción cuando el gesto no mueve la página.
  const [gestureShootingStars, setGestureShootingStars] = useState([]);
  const lastGestureStarAtRef = useRef(0);
  const gestureStarIdRef = useRef(0);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading: isAuthLoading } = useAuth();

  // Solo un panel realmente abierto puede sustituir la espiral. El saldo y
  // el progreso no deciden la entrada. La PWA sigue arrancando activada.
  const [isGatHubOpen, setIsGatHubOpen] = useState(
    () => typeof document !== 'undefined' && document.body?.dataset.gatHubOpen === 'true'
  );
  useEffect(() => {
    const handleGatHubOpenChanged = (event) => setIsGatHubOpen(Boolean(event?.detail?.open));
    window.addEventListener('gatoencerrado:gat-hub-open-changed', handleGatHubOpenChanged);
    return () => window.removeEventListener('gatoencerrado:gat-hub-open-changed', handleGatHubOpenChanged);
  }, []);
  // El campo de estrellas se retira al activar. Solo un nuevo ritual tras
  // siete días de ausencia vuelve a montarlo.
  const [isHeroRitualRetired, setIsHeroRitualRetired] = useState(
    () => hasActivatedAudio || isGatHubOpen
  );
  useEffect(() => {
    if (hasActivatedAudio || isGatHubOpen) setIsHeroRitualRetired(true);
  }, [hasActivatedAudio, isGatHubOpen]);
  const shouldShowHeroInactiveHint = !hasActivatedAudio && !isHeroPwaInstructionsOpen && !isGatHubOpen;
  // Solo se retiene mientras el hint está corriendo. Si nunca se muestra
  // (HUB abierto, sheet de PWA abierto, escena ya activada), el #
  // conserva su entrada completa de siempre.
  const shouldHoldHashtagInsinuated = shouldShowHeroInactiveHint && !hasEchoReachedThreshold;
  const isHeroThresholdReady =
    hasEchoReachedThreshold || !shouldShowHeroInactiveHint || isHeroPwaInstructionsOpen;

  const handleHeroSignalReachedThreshold = useCallback(() => {
    if (hasCompletedEchoRevealRef.current) return;
    hasCompletedEchoRevealRef.current = true;
    setHasEchoReachedThreshold(true);
  }, []);

  const currentHeroSubtitle = hasActivatedAudio
    ? heroGhostSubtitle ?? HERO_ROTATING_SUBTITLES[heroSubtitleIndex]
    : '';
  const isHeroGhostSubtitle = hasActivatedAudio && heroGhostSubtitle !== null;
  const heroTitleSignalDisplay = useSignalDriftText(HERO_BRAND_LABEL, {
    active: hasActivatedAudio,
    // El subtítulo y el glitch pertenecen a un mismo pulso de lectura. El
    // reflejo de la esfera conserva un tempo propio y no depende de esta llave.
    triggerKey: currentHeroSubtitle,
  });
  const heroTitleDisplay = useMemo(
    () => heroTitleSignalDisplay.slice(1) || HERO_TITLE,
    [heroTitleSignalDisplay],
  );
  const { toast } = useToast();
  const narrativeVideoUrl = isMobileViewport ? null : NARRATIVE_VIDEO_URL_DESKTOP;
  useEffect(() => {
    // En navegador se registra el gesto de activación, no cada montaje: volver
    // a una ruta no debe renovar una visita que ya venció mientras estaba fuera.
    if (readIsRunningAsInstalledPwa()) writeHeroActivatedToSession(hasActivatedAudio);
  }, [hasActivatedAudio]);

  useEffect(() => {
    const resetRitual = () => {
      setHasActivatedAudio(false);
      setHasUsedIndexCue(false);
      setTransmigrationOrigin(null);
      setHasEchoReachedThreshold(false);
      setIsGatHubOpen(false);
      setIsHeroRitualRetired(false);
      hasCompletedEchoRevealRef.current = false;
      userActivatedRef.current = false;
      audioActivatedOnceRef.current = false;
      pauseHeroAmbient();
    };
    window.addEventListener(HERO_RITUAL_RESET_EVENT, resetRitual);
    return () => window.removeEventListener(HERO_RITUAL_RESET_EVENT, resetRitual);
  }, []);

  // Bloquea el scroll mientras dure el Estado Cero (escena sin
  // activar) — antes se podía hacer scroll y asomarse al resto del sitio
  // por detrás del Hero sin haber activado nada.
  //
  // Se probó position:fixed en body (más robusto contra scroll táctil en
  // iOS) pero rompía el clic de activación del # 3D — probablemente un
  // resize/reset del raycaster de R3F al sacar a body del flujo normal. Se
  // revirtió a overflow-hidden por clase: ya se verificó (incógnito, sesión
  // limpia) que resuelve el caso real reportado, sin ese efecto colateral.
  useLayoutEffect(() => {
    if (typeof document === 'undefined') return undefined;
    if (hasActivatedAudio) return undefined;
    document.body.classList.add('overflow-hidden');
    return () => {
      document.body.classList.remove('overflow-hidden');
    };
  }, [hasActivatedAudio]);

  // El núcleo de la espiral y la esfera activa comparten un mismo punto
  // físico. La esfera permanece en layout aun cuando está invisible, así que
  // podemos medir su centro real en cada viewport y evitar una alineación a
  // ojo distinta para móvil y escritorio.
  useLayoutEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const content = heroContentRef.current;
    const logo = heroLogoAnchorRef.current;
    if (!content || !logo) return undefined;

    let frameId = 0;
    const syncSignalCenter = () => {
      window.cancelAnimationFrame(frameId);
      frameId = window.requestAnimationFrame(() => {
        // offsetTop/offsetHeight describen la caja de layout y, a diferencia
        // de getBoundingClientRect(), no incluyen el y:50 de entrada de
        // Framer Motion. Sumamos la cadena de offsetParents hasta el contenedor
        // que también posiciona a la espiral.
        let nextCenterY = logo.offsetTop + logo.offsetHeight / 2;
        let offsetParent = logo.offsetParent;
        while (offsetParent && offsetParent !== content) {
          nextCenterY += offsetParent.offsetTop;
          offsetParent = offsetParent.offsetParent;
        }
        if (offsetParent !== content) {
          const contentRect = content.getBoundingClientRect();
          const logoRect = logo.getBoundingClientRect();
          nextCenterY = logoRect.top + logoRect.height / 2 - contentRect.top - leerTranslateY(logo);
        }
        // Una obra dentro de otra (Carlos, 22 nov 2026): en escritorio la
        // orbe sube hasta la esfera turquesa de la cabina y la espiral de la
        // fase cero, centrada en ella, sube con ella. El subtítulo queda al
        // centro entre la orbe y las letras del título. Todo con `translate`,
        // sin tocar el layout ni el centrado del título (useHeroTituloAlCentro).
        const esEscritorio = window.matchMedia(HERO_ESCRITORIO_QUERY).matches;
        const esTactil = !esEscritorio && window.matchMedia(HERO_TACTIL_QUERY).matches;
        // index.css lee esta marca (transición de la orbe, el hero sin recorte).
        // En vertical (teléfonos y tabletas) el subtítulo va DEBAJO del título
        // (maqueta de Carlos, 23 nov 2026); acostado sigue entre la orbe y él.
        const esVertical = esTactil && window.matchMedia('(orientation: portrait)').matches;
        const seccionHero = document.getElementById('hero');
        if (seccionHero) {
          if (esTactil) seccionHero.setAttribute('data-hero-tactil', '');
          else seccionHero.removeAttribute('data-hero-tactil');
          if (esVertical) seccionHero.setAttribute('data-hero-vertical', '');
          else seccionHero.removeAttribute('data-hero-vertical');
        }
        const filaSubtitulo = content.querySelector('.hero-subtitle-row');
        if (esTactil) {
          const raiz = document.documentElement;
          // Dónde quedan la esfera y las orejas en la página cuando el hero
          // está arriba (scroll en cero). La cabina es fija: su lugar en la
          // ventana no cambia al bajar, así que NO se suma el scroll. Sumarlo
          // (23 nov 2026) hacía que el hero persiguiera a la pantalla en
          // teléfono cada vez que rotaba el subtítulo.
          const cabinaEnLaVentana = laCabinaEnLaVentana();
          const yEsfera = cabinaEnLaVentana.esfera;
          const yOrejas = cabinaEnLaVentana.orejas;
          const imagenOrbe = logo.querySelector('.hero-logo-img') ?? logo;
          const abajoDeLaOrbe = yEsfera + imagenOrbe.offsetHeight / 2;
          // El título, a la mitad entre la orbe y las orejas (su maqueta).
          // En teléfonos chicos (iPhone SE) la caja del subtítulo, que guarda
          // lugar para dos renglones, no cabía entre ambos: el título baja lo
          // justo para dejarle 10 px de aire arriba y abajo, sin pasar de las
          // orejas. La caja no cambia de alto con la frase: nada brinca.
          const capaDelTitulo = content.querySelector('.hero-title-stage .hero-title');
          const fuenteDelTitulo = capaDelTitulo
            ? Number.parseFloat(window.getComputedStyle(capaDelTitulo).fontSize) || 0
            : 0;
          // La caja (track) existe desde antes de encender la escena; la frase no.
          const altoDelSubtitulo = filaSubtitulo?.querySelector('.hero-subtitle-track')?.offsetHeight || 0;
          // En vertical el subtítulo ya no va entre ambos: el título queda a
          // la mitad y, si la caja del subtítulo (debajo, a 10 px; guarda
          // lugar para dos renglones) pasara de las orejas, sube lo justo,
          // sin acercarse a la orbe a menos de 10 px.
          const centroDelTitulo = esVertical
            ? Math.max(
              abajoDeLaOrbe + 10 + 0.375 * fuenteDelTitulo,
              Math.min(
                (abajoDeLaOrbe + yOrejas) / 2,
                yOrejas - altoDelSubtitulo - 10 - 0.375 * fuenteDelTitulo + 10
              )
            )
            : Math.min(
              yOrejas - 0.375 * fuenteDelTitulo,
              Math.max(
                (abajoDeLaOrbe + yOrejas) / 2,
                abajoDeLaOrbe + altoDelSubtitulo + 2 * 10 + 0.375 * fuenteDelTitulo
              )
            );
          content.style.setProperty(
            '--hero-titulo-al-centro',
            `calc(${centroDelTitulo.toFixed(1)}px - var(--hero-titulo-y0, ${centroDelTitulo.toFixed(1)}px))`
          );
          const arribaDelContenido = content.getBoundingClientRect().top + window.scrollY;
          // La fase cero del teléfono no cambia: la espiral, el [#] y la guía
          // de instalación quedan donde estaban (nextCenterY no se toca). Al
          // encender la escena la orbe aparece en el centro de la cinta y sube
          // hasta la esfera (Carlos, 23 nov 2026: «que la orbe suba desde el
          // epicentro de la cinta hasta acomodarse donde debe estar»); el
          // viaje lo hace la transición de `translate` en index.css.
          // La orbe va amarrada al título en teléfono (index.css: su top
          // sigue a --hero-titulo-al-centro): al subir el título sube ella.
          // En la fase cero se le regresa a su lugar de antes (título a 50svh)
          // y la espiral y el [#] se miden desde ahí.
          const tituloMedido = document.getElementById('hero')?.hasAttribute('data-titulo-medido');
          const regresa = tituloMedido ? mitadDeLaVentanaChica() - centroDelTitulo : 0;
          const subeLaOrbe = yEsfera - (arribaDelContenido + nextCenterY);
          logo.style.translate = `0 ${(escenaEncendidaRef.current ? subeLaOrbe : regresa).toFixed(1)}px`;
          // Las transiciones de escritorio ponen su emblema a esta altura
          // (hooks/useTransicionesAlEje.js): en la ventana, no en la página
          // (la cabina es fija), y donde se ve la orbe, que su imagen sube un
          // 2 % dentro de su caja (.hero-logo-img).
          document.documentElement.style.setProperty(
            '--eje-de-la-orbe',
            `${(cabinaEnLaVentana.esfera - 0.02 * imagenOrbe.offsetHeight).toFixed(1)}px`
          );
          nextCenterY += regresa;
          content.style.removeProperty('--hero-signal-frame-h');
          const titulo = content.querySelector('.hero-title-stage');
          const capa = titulo?.querySelector('.hero-title');
          const textoSubtitulo = filaSubtitulo?.querySelector('.hero-subtitle-copy');
          if (filaSubtitulo && textoSubtitulo && titulo && capa) {
            const caja = textoSubtitulo.getBoundingClientRect();
            const centroFila = caja.top + caja.height / 2 - leerTranslateY(filaSubtitulo);
            const cajaTitulo = titulo.getBoundingClientRect();
            const fuente = Number.parseFloat(window.getComputedStyle(capa).fontSize) || 0;
            const arribaDeLasLetras = cajaTitulo.top + (cajaTitulo.height - 0.75 * fuente) / 2;
            // La línea del título, con el hero arriba: los títulos de las
            // transiciones no suben de ella (hooks/useTransicionesAlEje.js).
            document.documentElement.style.setProperty(
              '--eje-del-titulo',
              `${(arribaDeLasLetras + window.scrollY).toFixed(1)}px`
            );
            // Acostado, al centro entre la orbe y las letras. En vertical, la
            // caja (que guarda lugar para dos renglones y apoya la frase
            // arriba: index.css) empieza 10 px bajo las letras.
            const caja0 = filaSubtitulo.querySelector('.hero-subtitle-track')?.getBoundingClientRect();
            const bajaLaFila = esVertical && caja0
              ? arribaDeLasLetras + 0.75 * fuente + 10 - (caja0.top - leerTranslateY(filaSubtitulo))
              : (abajoDeLaOrbe - window.scrollY + arribaDeLasLetras) / 2 - centroFila;
            filaSubtitulo.style.translate = `0 ${bajaLaFila.toFixed(1)}px`;
          }
        } else if (esEscritorio) {
          const raiz = document.documentElement;
          const yEsfera = yDeLaEsferaDeLaCabina(raiz.clientWidth, raiz.clientHeight);
          // El título se apoya justo encima de las orejas del gato, en vez de
          // ir a la mitad de la pantalla. Se reescribe el desplazamiento que
          // useHeroTituloAlCentro calcula (--hero-titulo-al-centro) en el
          // contenedor, que lo heredan el título y la orbe; si aún no hay
          // medida del título, el respaldo deja el desplazamiento en cero.
          const capaTitulo = content.querySelector('.hero-title-stage .hero-title');
          const fuenteTitulo = capaTitulo ? Number.parseFloat(window.getComputedStyle(capaTitulo).fontSize) || 0 : 0;
          if (fuenteTitulo > 0) {
            const yOrejas = yDeLasOrejasDelGato(raiz.clientWidth, raiz.clientHeight);
            // Las letras bajan hasta tocar apenas las puntas de las orejas
            // (1.5 % del alto): la cara queda libre y entre la orbe y el
            // título hay aire para el subtítulo.
            const sobreLasOrejas = yOrejas + raiz.clientHeight * 0.015 - 0.375 * fuenteTitulo;
            // En pantallas casi cuadradas (Carlos, 23 nov 2026, 1640 × 1290)
            // las orejas quedan lejos de la orbe y sobraba aire. Tope: del pie
            // de la orbe a las letras, a lo sumo una letra del título (en 16:9
            // es 0.84; en 16:10, 1.0: ahí no cambia nada).
            const imagenDeLaOrbe = logo.querySelector('.hero-logo-img') ?? logo;
            const pieDeLaOrbe = yEsfera + imagenDeLaOrbe.offsetHeight / 2;
            const centroDelTitulo = Math.min(sobreLasOrejas, pieDeLaOrbe + 1.475 * fuenteTitulo);
            content.style.setProperty(
              '--hero-titulo-al-centro',
              `calc(${centroDelTitulo.toFixed(1)}px - var(--hero-titulo-y0, ${centroDelTitulo.toFixed(1)}px))`
            );
          }
          const arribaDelContenido = content.getBoundingClientRect().top + window.scrollY;
          const subeLaOrbe = yEsfera - (arribaDelContenido + nextCenterY);
          logo.style.translate = `0 ${subeLaOrbe.toFixed(1)}px`;
          nextCenterY += subeLaOrbe;
          const imagenDeLaOrbeEnElEje = logo.querySelector('.hero-logo-img') ?? logo;
          document.documentElement.style.setProperty(
            '--eje-de-la-orbe',
            `${(yEsfera - 0.02 * imagenDeLaOrbeEnElEje.offsetHeight).toFixed(1)}px`
          );
          // La espiral, centrada en la esfera, mide hasta 80vh, pero su anillo
          // de arriba (con las letras, a (378 − 240) / 620 de su alto sobre el
          // centro) no debe salirse de la ventana: en pantallas más anchas
          // que 16:9 la esfera cae más arriba (1366 × 657: al 16 %).
          const altoEspiral = Math.min(raiz.clientHeight * 0.8, (yEsfera - 16) / ((378 - 240) / 620));
          content.style.setProperty('--hero-signal-frame-h', `${Math.max(240, altoEspiral).toFixed(1)}px`);

          const titulo = content.querySelector('.hero-title-stage');
          const capa = titulo?.querySelector('.hero-title');
          const textoSubtitulo = filaSubtitulo?.querySelector('.hero-subtitle-copy');
          const imagenOrbe = logo.querySelector('.hero-logo-img') ?? logo;
          if (filaSubtitulo && textoSubtitulo && titulo && capa) {
            // El subtítulo, en un renglón, al centro entre la orbe y el título
            // (Carlos, 22 nov 2026): con el título sobre las orejas del gato,
            // la orbe, el subtítulo y el título se leen como una sola pieza.
            // La caja del texto (no la fila, que trae margen abajo): su centro
            // no cambia con la frase.
            const caja = textoSubtitulo.getBoundingClientRect();
            const centroFila = caja.top + caja.height / 2 - leerTranslateY(filaSubtitulo);
            const cajaTitulo = titulo.getBoundingClientRect();
            const fuente = Number.parseFloat(window.getComputedStyle(capa).fontSize) || 0;
            // Las mayúsculas de Vox Round miden 0.75 de la fuente (medido en
            // captura), centradas en su caja.
            const arribaDeLasLetras = cajaTitulo.top + (cajaTitulo.height - 0.75 * fuente) / 2;
            // La línea del título, con el hero arriba: los títulos de las
            // transiciones no suben de ella (hooks/useTransicionesAlEje.js).
            document.documentElement.style.setProperty(
              '--eje-del-titulo',
              `${(arribaDeLasLetras + window.scrollY).toFixed(1)}px`
            );
            const abajoDeLaOrbe = yEsfera - window.scrollY + imagenOrbe.offsetHeight / 2;
            const bajaLaFila = (abajoDeLaOrbe + arribaDeLasLetras) / 2 - centroFila;
            filaSubtitulo.style.translate = `0 ${bajaLaFila.toFixed(1)}px`;
          }
        } else {
          logo.style.translate = '';
          document.documentElement.style.removeProperty('--eje-de-la-orbe');
          document.documentElement.style.removeProperty('--eje-del-titulo');
          content.style.removeProperty('--hero-signal-frame-h');
          content.style.removeProperty('--hero-titulo-al-centro');
          if (filaSubtitulo) filaSubtitulo.style.translate = '';
        }
        setHeroSignalCenterY((current) =>
          current !== null && Math.abs(current - nextCenterY) < 0.5
            ? current
            : nextCenterY
        );
        // El [#] sube a la punta de la cinta (Carlos, 22 nov 2026). La
        // espiral sigue centrada en la orbe, como él la pidió; según la
        // pantalla, el [#] quedaba de 50 a 190 px abajo de la cola. Se
        // desplaza con `translate`, que no toca el `transform` de Framer ni
        // el layout: la punta del trazo está a (665 − 378) / 620 del alto de
        // la espiral bajo su centro, y el [#] se acomoda con su centro un
        // poco abajo de ella (el texto se apoya sobre el trazo).
        const hashSlot = hashtagAnchorRef.current;
        if (hashSlot && hashSlot.offsetHeight > 0) {
          const contentRect = content.getBoundingClientRect();
          const slotRect = hashSlot.getBoundingClientRect();
          const appliedLift = leerTranslateY(hashSlot);
          const slotCenterY = slotRect.top + slotRect.height / 2 - appliedLift - contentRect.top;
          const liftPx = nextCenterY + hashSlot.offsetHeight * 0.08 - slotCenterY;
          hashSlot.style.translate =
            `0 calc(${liftPx.toFixed(1)}px + ${HERO_INACTIVE_SIGNAL_TAIL_RATIO} * var(--hero-signal-frame-h))`;
        }
      });
    };

    acomodarHeroRef.current = syncSignalCenter;
    syncSignalCenter();
    const resizeObserver = typeof window.ResizeObserver === 'function'
      ? new window.ResizeObserver(syncSignalCenter)
      : null;
    resizeObserver?.observe(content);
    resizeObserver?.observe(logo);
    if (hashtagAnchorRef.current) resizeObserver?.observe(hashtagAnchorRef.current);
    const tituloStage = content.querySelector('.hero-title-stage');
    if (tituloStage) resizeObserver?.observe(tituloStage);
    window.addEventListener('resize', syncSignalCenter);
    // useHeroTituloAlCentro mueve el título (y con él la orbe) escribiendo
    // en el estilo de #hero; aquí se vuelve a acomodar todo cuando lo hace.
    const heroSection = document.getElementById('hero');
    const mutationObserver = heroSection && typeof window.MutationObserver === 'function'
      ? new window.MutationObserver(syncSignalCenter)
      : null;
    mutationObserver?.observe(heroSection, { attributes: true, attributeFilter: ['style', 'data-titulo-medido'] });
    // El subtítulo aparece al encender la escena y rota: al cambiar, se
    // vuelve a centrar entre la orbe y el título.
    const filaDelSubtitulo = content.querySelector('.hero-subtitle-row');
    if (filaDelSubtitulo) mutationObserver?.observe(filaDelSubtitulo, { childList: true, subtree: true });
    document.fonts?.ready?.then(syncSignalCenter).catch(() => {});

    return () => {
      window.cancelAnimationFrame(frameId);
      acomodarHeroRef.current = null;
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      window.removeEventListener('resize', syncSignalCenter);
    };
  }, []);

  // Mientras el scroll está bloqueado, un swipe/tap/scroll que "no hace
  // nada" se siente como fricción — en vez de eso, dispara una estrella
  // fugaz como respuesta. El mismo contrato aplica cuando el HUB personal
  // está abierto, incluso para usuarios autenticados.
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const spawnGestureShootingStar = (event) => {
      const isGatHubOpen = document.body?.dataset.gatHubOpen === 'true';
      const isZeroStateLocked = !hasActivatedAudio;
      if (!isZeroStateLocked && !isGatHubOpen) return;
      if (event.target?.closest?.('button, [role="button"], a')) return;
      const internalScrollRegion = event.target?.closest?.('[data-gat-hub-scroll]');
      if (
        internalScrollRegion &&
        internalScrollRegion.scrollHeight > internalScrollRegion.clientHeight
      ) {
        return;
      }
      const now = Date.now();
      if (now - lastGestureStarAtRef.current < GESTURE_SHOOTING_STAR_COOLDOWN_MS) return;
      lastGestureStarAtRef.current = now;
      const id = gestureStarIdRef.current++;
      setGestureShootingStars((prev) => [
        ...prev,
        { id, x: 12 + Math.random() * 66, y: 8 + Math.random() * 34 },
      ]);
      window.setTimeout(() => {
        setGestureShootingStars((prev) => prev.filter((star) => star.id !== id));
      }, GESTURE_SHOOTING_STAR_LIFETIME_MS);
    };

    window.addEventListener('pointerdown', spawnGestureShootingStar, { passive: true });
    window.addEventListener('wheel', spawnGestureShootingStar, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', spawnGestureShootingStar);
      window.removeEventListener('wheel', spawnGestureShootingStar);
    };
  }, [user, hasActivatedAudio]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const standaloneQuery = window.matchMedia('(display-mode: standalone)');
    const handleDisplayModeChange = () => setIsInstalledPwa(readIsRunningAsInstalledPwa());
    standaloneQuery.addEventListener?.('change', handleDisplayModeChange);
    return () => {
      standaloneQuery.removeEventListener?.('change', handleDisplayModeChange);
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    let dirty = false;

    if (params.get('souvenir') === 'ok') {
      toast({
        title: 'Recordatorio descargado',
        description: 'Tu recordatorio del pozo está listo en tu galería.',
        duration: 5000,
      });
      params.delete('souvenir');
      dirty = true;
    }

    const hasGatokensRevealParam = params.get('gatokens') === 'reveal';
    const pendingGatokensReveal = consumeBienvenidaGatokensRevealPending();

    if (hasGatokensRevealParam || pendingGatokensReveal) {
      // Peek at bienvenida recommendation before opening modal so both state updates
      // land in the same React batch — avoids a render with recommendedShowcaseId = null.
      let nextIsUmbralReveal = Boolean(hasGatokensRevealParam || pendingGatokensReveal?.isUmbral);
      let recommendedAppId = extractRecommendedAppId(pendingGatokensReveal);
      try {
        const raw = safeGetItem('bienvenida:transmedia-intent');
        if (raw) {
          const intent = JSON.parse(raw);
          recommendedAppId = extractRecommendedAppId(intent) || recommendedAppId;
          if (intent?.isUmbral) nextIsUmbralReveal = true;
        }
      } catch {}
      const showcaseId = resolveShowcaseFromAppId(recommendedAppId, showcaseDefinitions);
      if (showcaseId) {
        setRecommendedVitranaId(showcaseId);
        safeSetItem(ORACULO_RECOMMENDED_SHOWCASE_KEY, showcaseId);
      }
      if (pendingGatokensReveal?.source?.startsWith?.('bienvenida')) {
        nextIsUmbralReveal = true;
      }
      setIsUmbralReveal(nextIsUmbralReveal);
      if (nextIsUmbralReveal) {
        // Desde el 30 oct 2026 la talega ya no se abre aquí. La frase («Quizás
        // haya un gato encerrado también en ti…») y «Libera su energía» los
        // dice el gato de la cabina, en el pozo, antes de volver; repetirlos
        // en la portada era el doble «continuar» que Carlos señaló. Lo que el
        // cierre del modal hacía por debajo se conserva: el pozo de la portada
        // se da por revelado y el viewport baja a la galería, donde la vitrina
        // recomendada ya quedó marcada arriba.
        if (!user) {
          safeSetItem(POZO_HERO_REVEAL_KEY, '1');
          window.dispatchEvent(new CustomEvent('gatoencerrado:pozo-hero-revealed'));
        }
        if (showcaseId) {
          window.setTimeout(() => {
            // Con la tarjeta del recuerdo, la llegada es a ella (8 dic 2026;
            // ver Transmedia, sostenerLaLlegada).
            const recuerdo = leerRecuerdoDelPrimerActo() ? document.querySelector('#bienvenida-creador .tarjeta-recuerdo') : null;
            if (recuerdo) recuerdo.scrollIntoView({ behavior: 'smooth', block: 'center' });
            else document.querySelector('#transmedia')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 600);
        }
      } else {
        // Panel de energía (sin pasar por la Bienvenida): sigue abriéndose.
        setIsGatokensModalOpen(true);
      }
      if (typeof window !== 'undefined') {
        // Al siguiente tick: en una carga desde cero este efecto corre antes
        // de que App registre su oyente (los efectos del hijo van primero) y
        // el evento se perdía; en el regreso normal, por navegación interna,
        // el oyente ya existe y no cambia nada.
        window.setTimeout(() => {
          window.dispatchEvent(new CustomEvent('gatoencerrado:tercera-llamada-completed'));
        }, 0);
      }
      if (hasGatokensRevealParam) {
        params.delete('gatokens');
        dirty = true;
      }
    }

    if (dirty) {
      const cleanSearch = params.toString();
      const cleanUrl = location.pathname + (cleanSearch ? `?${cleanSearch}` : '') + location.hash;
      // navigate(..., {replace:true}) en vez de window.history.replaceState
      // directo: la API cruda del navegador no siempre sincroniza el
      // location interno de React Router con lo que muestra la barra de
      // direcciones. Si no sincroniza, este mismo efecto (que reacciona a
      // location.hash) puede volver a leer location.search con
      // ?gatokens=reveal "fantasma" la próxima vez que el hash cambie —
      // p.ej. al tocar "Gastar energía", que navega a #transmedia?focus=... —
      // reabriendo el salvaguarda entero. Sospecha fuerte del bug "se
      // reabre bienvenida al gastar GAT en datos celulares" reportado
      // 2026-08-18, sin confirmar en dispositivo real todavía.
      navigate(cleanUrl, { replace: true });
    }
  }, [location.hash, location.pathname, location.search, navigate, toast]);

  // Reanuda exactamente la acción que originó el login. La recomendación
  // durable y esta intención de una sola ejecución son datos distintos: un
  // login genérico no debe disparar videos inesperados.
  useEffect(() => {
    if (!user) return;
    const continuation = consumePendingContinuation();
    if (!continuation?.showcaseId) return;
    // Si entró desde el cuaderno del vestíbulo sideral, se queda ahí: el
    // bloque de la forma ya deja interpretarla, con su transición.
    if (document.documentElement.hasAttribute('data-vestibulo')) return;
    try {
      localStorage.removeItem('gatoencerrado:pending-vitrana-skip-modal');
    } catch {}
    setAutoVideoFormatId(continuation.showcaseId);
    setIsAutoVideoOpen(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    const handleOpenNarrativeContinuation = (event) => {
      const showcaseId = event?.detail?.showcaseId;
      if (typeof showcaseId !== 'string' || !showcaseId) return;
      setAutoVideoFormatId(showcaseId);
      setIsAutoVideoOpen(true);
    };
    window.addEventListener(
      'gatoencerrado:open-narrative-continuation',
      handleOpenNarrativeContinuation
    );
    return () =>
      window.removeEventListener(
        'gatoencerrado:open-narrative-continuation',
        handleOpenNarrativeContinuation
      );
  }, []);

  const getTargetVolumeByHeroPosition = useCallback(() => {
    const hero = heroSectionRef.current;
    if (!hero) return 0;
    const rect = hero.getBoundingClientRect();
    // El fundido termina 80 px antes de que la Tercera llamada quede encuadrada
    // bajo la barra (la sección queda a 80 px del borde). Con el 90 % de la
    // altura, en el iPhone SE el Primer acto encuadrado dejaba la música sonando
    // y había que seguir bajando (Carlos, 12 dic 2026).
    const travel = Math.max(rect.height - 160, rect.height * 0.5, 1);
    const progress = Math.min(Math.max((-rect.top) / travel, 0), 1);
    return HERO_LOGGED_IN_AUDIO_VOLUME * (1 - progress);
  }, []);

  const scrollToSection = useCallback((sectionId) => {
    const section = document.querySelector(sectionId);
    section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const scrollToNextHeroSection = useCallback(() => {
    const target = ['#bienvenida-creador', '#transmedia', '#provoca', '#contact']
      .map((selector) => document.querySelector(selector))
      .find(Boolean);
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleOpenMiniverseList = useCallback((tabId = null, contextLabel = null) => {
    if (typeof window !== 'undefined') {
      if (!user) {
        document.documentElement.dataset.bienvenidaFade = 'true';
        setBienvenidaReturnPath(`${location.pathname}${location.search}${location.hash}`);
        pauseHeroAmbient();
        window.setTimeout(() => {
          navigate('/primeracto', { replace: true });
        }, 450);
        return;
      }
      window.dispatchEvent(
        new CustomEvent('gatoencerrado:open-miniverse-list', {
          detail: {
            tabId: typeof tabId === 'string' ? tabId : null,
            contextLabel: typeof contextLabel === 'string' ? contextLabel : null,
          },
        })
      );
    }
  }, [location.hash, location.pathname, location.search, navigate, user]);

  // El chevron contesta los toques sin acción (Carlos, 12 dic 2026). Dos
  // personas que probaron el sitio en el teléfono tocaban la orbe y el gato,
  // que no hacen nada, y no veían el chevron. Un toque con el dedo en el hero
  // que no cae en un botón ni en un enlace enciende el eco del chevron, en
  // cascada hacia abajo: no pasa nada donde tocó, pero se señala adónde ir.
  // Solo con el dedo (teléfono y tableta; el mouse no), solo si fue un toque
  // y no un arrastre para bajar, y con una pausa entre una llamada y otra.
  const [chevronLlama, setChevronLlama] = useState(false);
  useEffect(() => {
    const hero = heroSectionRef.current;
    if (!hasActivatedAudio || !hero) return undefined;
    let inicio = null;
    let ultima = 0;
    let apagar = 0;
    const alBajar = (event) => {
      inicio = event.pointerType === 'touch'
        ? { x: event.clientX, y: event.clientY, t: performance.now() }
        : null;
    };
    const alSubir = (event) => {
      const desde = inicio;
      inicio = null;
      if (!desde || event.pointerType !== 'touch') return;
      if (Math.hypot(event.clientX - desde.x, event.clientY - desde.y) > 10) return;
      if (performance.now() - desde.t > 600) return;
      const objetivo = event.target instanceof Element ? event.target : null;
      if (objetivo?.closest('button, a, input, textarea, select, label, [role="button"], [data-con-accion]')) return;
      const ahora = performance.now();
      if (ahora - ultima < 2500) return;
      ultima = ahora;
      setChevronLlama(true);
      window.clearTimeout(apagar);
      apagar = window.setTimeout(() => setChevronLlama(false), 1400);
    };
    const alCancelar = () => { inicio = null; };
    hero.addEventListener('pointerdown', alBajar, { passive: true });
    hero.addEventListener('pointerup', alSubir, { passive: true });
    hero.addEventListener('pointercancel', alCancelar, { passive: true });
    return () => {
      hero.removeEventListener('pointerdown', alBajar);
      hero.removeEventListener('pointerup', alSubir);
      hero.removeEventListener('pointercancel', alCancelar);
      window.clearTimeout(apagar);
    };
  }, [hasActivatedAudio]);

  const handleOpenHeroWelcome = useCallback(() => {
    handleOpenMiniverseList(null, 'Explora los miniversos');
  }, [handleOpenMiniverseList]);

  const handleHeroWelcomeKeyDown = useCallback((event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    handleOpenHeroWelcome();
  }, [handleOpenHeroWelcome]);

  const handleCloseTicket = useCallback(() => {
    setIsTicketModalOpen(false);
  }, []);

  useEffect(() => {
    if (!hasActivatedAudio) return undefined;
    const GHOST_PROBABILITY = 0.28;
    const rotate = () => {
      if (Math.random() < GHOST_PROBABILITY) {
        const idx = Math.floor(Math.random() * HERO_GHOST_SUBTITLES.length);
        setHeroGhostSubtitle(HERO_GHOST_SUBTITLES[idx]);
      } else {
        setHeroGhostSubtitle(null);
        setHeroSubtitleIndex((prev) => (prev + 1) % HERO_ROTATING_SUBTITLES.length);
      }
    };

    let intervalId;
    const firstTimeoutId = window.setTimeout(() => {
      rotate();
      intervalId = window.setInterval(rotate, HERO_SUBTITLE_ROTATION_MS);
    }, HERO_SUBTITLE_ROTATION_MS + HERO_SUBTITLE_FIRST_ROTATION_EXTRA_MS);

    return () => {
      window.clearTimeout(firstTimeoutId);
      if (intervalId) window.clearInterval(intervalId);
    };
  }, [hasActivatedAudio]);


  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }

    const mediaQuery = window.matchMedia('(max-width: 768px)');
    const handleChange = (event) => setIsMobileViewport(event.matches);
    setIsMobileViewport(mediaQuery.matches);

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }

    mediaQuery.addListener(handleChange);
    return () => mediaQuery.removeListener(handleChange);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.IntersectionObserver !== 'function') {
      setIsHeroInViewport(true);
      return undefined;
    }
    const section = heroSectionRef.current;
    if (!section) return undefined;
    const observer = new window.IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const isIntersecting = Boolean(entry?.isIntersecting);
        setIsHeroInViewport(isIntersecting);
        if (!isIntersecting) {
          // Apaga el aro pulsante del # del Header (ver Header.jsx) — una vez
          // que el Hero sale de pantalla, ya no hace falta seguir llamando la
          // atención hacia ese destino.
          window.dispatchEvent(new CustomEvent('gatoencerrado:hero-left-viewport'));
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  // La portada fuera de la vista no anima (auditoría de eficiencia, 4 dic
  // 2026). Sus estrellas, el pulso del [#] y la cinta seguían corriendo con la
  // persona ya en el Segundo acto; la cinta, además, se desplaza sobre su
  // curva y eso obligaba a recalcular la página en cada cuadro. Aquí solo se
  // marca la sección: el CSS pausa las animaciones (`#hero[data-fuera-de-vista]`)
  // y el desplazamiento de la cinta se pausa en su propio reloj. Se pausa, no
  // se reinicia: al volver, todo sigue donde iba. El margen la despierta un
  // poco antes de que asome.
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.IntersectionObserver !== 'function') return undefined;
    const section = heroSectionRef.current;
    if (!section) return undefined;
    const marcar = (fuera) => {
      if (fuera) section.setAttribute('data-fuera-de-vista', '');
      else section.removeAttribute('data-fuera-de-vista');
      section.querySelectorAll('svg.hero-inactive-signal__svg').forEach((svg) => {
        try {
          if (fuera) svg.pauseAnimations();
          else svg.unpauseAnimations();
        } catch { /* sin SMIL: nada que pausar */ }
      });
    };
    const observer = new window.IntersectionObserver(
      (entries) => marcar(!entries[entries.length - 1]?.isIntersecting),
      { rootMargin: '200px 0px' },
    );
    observer.observe(section);
    return () => {
      observer.disconnect();
      marcar(false);
    };
  }, []);

  useEffect(() => {
    heroAudioMutedRef.current = isHeroAudioMuted;
  }, [isHeroAudioMuted]);

  useEffect(() => {
    if (isAuthLoading) {
      return undefined;
    }

    const preferredEnabled = readHeroAudioEnabledPreference();
    const nextMuted = preferredEnabled == null
      ? isMobileViewport
      : !preferredEnabled;

    if (preferredEnabled == null) {
      writeHeroAudioEnabledPreference(!nextMuted);
    }

    heroAudioMutedRef.current = nextMuted;
    setIsHeroAudioMuted(nextMuted);
    setIsHeroAudioPlaying(false);

    const audio = getHeroAmbientAudio();
    if (audio) {
      audio.muted = nextMuted;
      audio.volume = nextMuted ? 0 : HERO_LOGGED_IN_AUDIO_VOLUME;
      if (nextMuted && !audio.paused) {
        audio.pause();
      } else if (!nextMuted && hasActivatedAudio && audio.paused) {
        void resumeHeroAmbientPlayback({ targetVolume: HERO_LOGGED_IN_AUDIO_VOLUME });
      }
    }
    return undefined;
  }, [hasActivatedAudio, isAuthLoading, isMobileViewport]);

  // Sincroniza heroAudioMutedRef con el estado compartido de la lib
  // para que el idle-retry no intente reproducir audio muteado desde Header
  useEffect(() => {
    return subscribeHeroAmbient(() => {
      const { isMuted } = getHeroAmbientState();
      heroAudioMutedRef.current = isMuted;
      setIsHeroAudioMuted(isMuted);
    });
  }, []);

  const captureTransmigrationOrigin = useCallback(() => {
    const sourceEl = hashtagAnchorRef.current;
    const destEl = typeof document !== 'undefined'
      ? document.getElementById(HEADER_INDEX_HASHTAG_ID)
      : null;
    if (!sourceEl || !destEl) {
      setTransmigrationOrigin(null);
      return;
    }
    const sourceRect = sourceEl.getBoundingClientRect();
    const destRect = destEl.getBoundingClientRect();
    if (!destRect.width || !destRect.height) {
      setTransmigrationOrigin(null);
      return;
    }
    const sourceCenterX = sourceRect.left + sourceRect.width / 2;
    const sourceCenterY = sourceRect.top + sourceRect.height / 2;
    const destCenterX = destRect.left + destRect.width / 2;
    const destCenterY = destRect.top + destRect.height / 2;
    const scaleRatio = sourceRect.height / destRect.height;
    // El [#] que vuela llega con la letra del [#] real de la esquina (Carlos,
    // 12 dic 2026): antes volaba en text-2xl y el del Header es text-3xl
    // (text-4xl en pantallas anchas), así que al llegar «crecía» de golpe.
    const destMark = destEl.matches?.('.header-hashtag-mark')
      ? destEl
      : destEl.querySelector?.('.header-hashtag-mark');
    const destFontSize = destMark ? window.getComputedStyle(destMark).fontSize : null;
    setTransmigrationOrigin({
      x: sourceCenterX - destCenterX,
      y: sourceCenterY - destCenterY,
      scale: Math.min(Math.max(scaleRatio, 1.6), 3.4),
      // Coordenadas fijas del destino real: el clon vuela renderizado en un
      // portal a document.body, posicionado ahí de reposo (ver JSX abajo).
      destTop: destRect.top,
      destLeft: destRect.left,
      destWidth: destRect.width,
      destHeight: destRect.height,
      destFontSize,
    });
  }, []);

  const revealHeaderIndexCueFromHero = useCallback(() => {
    if (typeof window === 'undefined') return;
    setHasUsedIndexCue(true);
    writeIndexCueUsedToSession();
    window.dispatchEvent(new CustomEvent('gatoencerrado:hero-index-cue-used'));
  }, []);

  const handleIsotipoClick = useCallback(() => {
    if (!userActivatedRef.current) {
      // Primera activación
      userActivatedRef.current = true;
      writeHeroActivatedToSession(true);
      if (prefersReducedMotion) {
        revealHeaderIndexCueFromHero();
      } else {
        captureTransmigrationOrigin();
      }
      setHasActivatedAudio(true);
      if (!audioActivatedOnceRef.current) {
        audioActivatedOnceRef.current = true;
        window.dispatchEvent(new CustomEvent('gatoencerrado:audio-activated'));
      }
      if (umbral && irAlMomentoRef.current) pedirElMomento(umbral);
      if (isHeroAudioMuted) {
        toggleHeroAmbientMuted();
      } else {
        // La escena y el scroll no dependen de que el elemento de audio ya
        // exista. En PWA puede inicializarse unas décimas después; la función
        // compartida reanuda el sonido cuando está disponible sin cancelar la
        // activación narrativa.
        void resumeHeroAmbientPlayback({ targetVolume: HERO_LOGGED_IN_AUDIO_VOLUME });
      }
      return;
    }

    // Toggle de escena: ON ↔ OFF
    if (hasActivatedAudio) {
      writeHeroActivatedToSession(false);
      setHasActivatedAudio(false);
      setHeroAmbientMuted(true);
      window.dispatchEvent(new CustomEvent('gatoencerrado:audio-deactivated'));
    } else {
      writeHeroActivatedToSession(true);
      if (prefersReducedMotion) {
        revealHeaderIndexCueFromHero();
      } else {
        captureTransmigrationOrigin();
      }
      setHasActivatedAudio(true);
      setHeroAmbientMuted(false, { targetVolume: HERO_LOGGED_IN_AUDIO_VOLUME });
      window.dispatchEvent(new CustomEvent('gatoencerrado:audio-activated'));
    }
  }, [isHeroAudioMuted, hasActivatedAudio, captureTransmigrationOrigin, prefersReducedMotion, revealHeaderIndexCueFromHero, umbral]);

  // Header y Hero son hermanos — cerrar el HUB de accesos rápidos vive en
  // Header.jsx, pero activar la escena (audio + índice) es lógica de Hero.
  // Mismo gesto que ya existe al cerrar PWAInstructionsOverlay
  // (handleDeclineHeroPwaInstall → handleIsotipoClick), coordinado aquí por
  // evento global en vez de subir todo ese estado de audio a un padre común.
  useEffect(() => {
    const handleActivateSceneRequest = () => {
      if (!hasActivatedAudio) handleIsotipoClick();
    };
    window.addEventListener('gatoencerrado:activate-scene-request', handleActivateSceneRequest);
    return () => window.removeEventListener('gatoencerrado:activate-scene-request', handleActivateSceneRequest);
  }, [hasActivatedAudio, handleIsotipoClick]);

  const shouldInterceptHeroActivationForPwa = useCallback(() => (
    isMobileViewport &&
    !user &&
    !isInstalledPwa &&
    !hasActivatedAudio &&
    !readHeroPwaPromptRecentlyDeclined()
  ), [hasActivatedAudio, isInstalledPwa, isMobileViewport, user]);

  // El último pulso del [#] despierta «Quizá más tarde» (Carlos, 12 dic 2026:
  // «el último pulso tiene que despertar el quizá más tarde… de lo contrario
  // el usuario va a querer clicar el hashtag dado que sigue pulsando»). El
  // [#] da un pulso más brillante; en su cima aparece «Quizá más tarde» y el
  // [#] se queda quieto. Con el tiempo, espera a que termine el pulso en curso
  // para que el último arranque donde termina el anterior (nada brinca); con
  // el toque, empieza ya.
  const [ultimoPulsoDelIndice, setUltimoPulsoDelIndice] = useState(false);
  const ultimoPulsoTimersRef = useRef([]);
  const despertarMasTarde = useCallback(({ alTerminarElPulso = false } = {}) => {
    ultimoPulsoTimersRef.current.forEach((id) => window.clearTimeout(id));
    ultimoPulsoTimersRef.current = [];
    if (prefersReducedMotion) {
      setPwaInstallStep(PWA_INSTALL_STEP_COUNT);
      return;
    }
    let espera = 0;
    if (alTerminarElPulso) {
      const marca = document.querySelector('.hero-threshold-index-mark');
      const pulso = marca?.getAnimations?.().find((a) => a.animationName === 'hero-threshold-index-pulse');
      const tiempo = Number(pulso?.currentTime);
      if (Number.isFinite(tiempo)) espera = (2400 - (tiempo % 2400)) % 2400;
    }
    ultimoPulsoTimersRef.current.push(window.setTimeout(() => {
      setUltimoPulsoDelIndice(true);
      ultimoPulsoTimersRef.current.push(window.setTimeout(() => {
        setPwaInstallStep(PWA_INSTALL_STEP_COUNT);
      }, alTerminarElPulso ? 1200 : 0));
    }, espera));
  }, [prefersReducedMotion]);
  useEffect(() => () => ultimoPulsoTimersRef.current.forEach((id) => window.clearTimeout(id)), []);
  useEffect(() => {
    if (!isHeroPwaInstructionsOpen) {
      setUltimoPulsoDelIndice(false);
      return undefined;
    }
    if (pwaInstallStep >= PWA_INSTALL_STEP_COUNT) return undefined;
    const id = window.setTimeout(
      () => despertarMasTarde({ alTerminarElPulso: true }),
      masTardeLlegaEn(PWA_INSTALL_STEP_COUNT, prefersReducedMotion),
    );
    return () => window.clearTimeout(id);
  }, [isHeroPwaInstructionsOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const advancePwaInstallGuide = useCallback(() => {
    const now = Date.now();
    if (now - lastPwaStepAtRef.current < 350) return;
    lastPwaStepAtRef.current = now;
    // Todas las instrucciones salen de golpe (Carlos, 12 dic 2026): el toque
    // ya no avanza de una en una; trae «Quizá más tarde» con el último pulso.
    if (pwaInstallStep >= PWA_INSTALL_STEP_COUNT) return;
    despertarMasTarde();
  }, [despertarMasTarde, pwaInstallStep]);

  useEffect(() => {
    writePwaInstallStep(pwaInstallFlow.id, pwaInstallStep);
  }, [pwaInstallFlow.id, pwaInstallStep]);

  const handleHeroHashClick = useCallback(() => {
    // En Estado Cero la espiral debe completar el viaje antes de que el gato
    // responda. Sin este guard, un clic temprano rompería la causalidad de la
    // coreografía aunque el símbolo todavía no se hubiera encendido.
    if (!isHeroThresholdReady) return;
    // Mismo trato que PWAInstructionsOverlay: mientras el HUB de accesos
    // rápidos (Header.jsx) está abierto, el # 3D no activa la escena por su
    // cuenta — solo la × del HUB lo hace. Lectura síncrona vía dataset
    // porque este estado vive en un componente hermano, no en un padre.
    if (typeof document !== 'undefined' && document.body?.dataset.gatHubOpen === 'true') {
      return;
    }
    if (isHeroPwaInstructionsOpen) {
      advancePwaInstallGuide();
      return;
    }
    if (shouldInterceptHeroActivationForPwa()) {
      setPwaInstallStep((step) => Math.max(1, step));
      setIsHeroPwaInstructionsOpen(true);
      return;
    }
    handleIsotipoClick();
  }, [
    handleIsotipoClick,
    isHeroThresholdReady,
    isHeroPwaInstructionsOpen,
    shouldInterceptHeroActivationForPwa,
    advancePwaInstallGuide,
  ]);

  // «Quizá más tarde» continúa a la escena y conserva el paso de la guía.
  const handleDeclineHeroPwaInstall = useCallback(() => {
    safeSetItem(HERO_PWA_PROMPT_DECLINED_KEY, String(Date.now()));
    setIsHeroPwaInstructionsOpen(false);
    handleIsotipoClick();
  }, [handleIsotipoClick]);

  // «Explorar el universo» (umbral del regreso, 21 nov 2026): el mismo gesto
  // que pulsar el gato, sin el salto a la parte pendiente. Solo se puede tocar
  // cuando el gato ya despertó, así que el gesto nunca se queda a medias.
  const handleExplorarUniverso = useCallback(() => {
    irAlMomentoRef.current = false;
    handleHeroHashClick();
  }, [handleHeroHashClick]);

  const handleHeroHashKeyDown = useCallback((event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    handleHeroHashClick();
  }, [handleHeroHashClick]);

  useEffect(() => {
    if (!hasActivatedAudio || hasUsedIndexCue || isHeroInViewport) return;
    revealHeaderIndexCueFromHero();
  }, [hasActivatedAudio, hasUsedIndexCue, isHeroInViewport, revealHeaderIndexCueFromHero]);

  useEffect(() => {
    if (isAuthLoading) {
      return undefined;
    }

    const audio = getHeroAmbientAudio();
    if (!audio) {
      setIsHeroAudioPlaying(false);
      return undefined;
    }

    let rafId = 0;
    let idleRetryId = 0;
    let mounted = true;
    let shouldResumeAfterVisibility = false;
    let fallbackApplied = false;
    let requiresInteractionAfterBackground = false;
    let isInBackground = false;
    let isShowcaseForeground =
      typeof document !== 'undefined' &&
      (document.documentElement.dataset.gatoShowcaseOpen === 'true' ||
        document.documentElement.dataset.miniverseOpen === 'true');
    let isExternalAmbientHold =
      typeof document !== 'undefined' &&
      document.documentElement.dataset.gatoHeroAmbientHold === 'true';

    audioGestureUnlockRef.current = false;
    lastHeroAudioPlayAttemptRef.current = 0;

    const isShowcaseForegroundActive = () => {
      if (isHeroInViewport) return false;
      const showcaseOpen =
        isShowcaseForeground ||
        (typeof document !== 'undefined' &&
          (document.documentElement.dataset.gatoShowcaseOpen === 'true' ||
            document.documentElement.dataset.miniverseOpen === 'true'));
      if (typeof document === 'undefined') {
        return showcaseOpen || isExternalAmbientHold;
      }
      return (
        showcaseOpen ||
        document.documentElement.dataset.gatoHeroAmbientHold === 'true'
      );
    };

    const attemptPlay = async ({ fromUserGesture = false } = {}) => {
      if (!mounted) return;
      // Ninguna audiencia descarga audio antes de activar la escena.
      if (!userActivatedRef.current) return;
      if (isInBackground) return;
      if (!fromUserGesture && document.visibilityState !== 'visible') return;
      if (isShowcaseForegroundActive()) return;
      if (heroAudioMutedRef.current) return;
      if (!fromUserGesture && requiresInteractionAfterBackground) return;
      const now = performance.now();
      if (!fromUserGesture && now - lastHeroAudioPlayAttemptRef.current < HERO_AUDIO_PLAY_RETRY_MS) return;

      lastHeroAudioPlayAttemptRef.current = now;
      const playbackStarted = await resumeHeroAmbientPlayback({
        targetVolume: audio.volume > HERO_AUDIO_MIN_AUDIBLE_VOLUME
          ? audio.volume
          : HERO_LOGGED_IN_AUDIO_VOLUME,
        allowMutedWarmup: !fromUserGesture,
      });
      audioGestureUnlockRef.current = playbackStarted;
    };

    const updateAudioByScroll = () => {
      if (!audio) return;
      if (isShowcaseForegroundActive()) {
        if (!audio.paused) {
          audio.pause();
        }
        return;
      }
      if (heroAudioMutedRef.current) {
        if (!audio.paused) {
          audio.pause();
        }
        audio.muted = true;
        audio.volume = 0;
        return;
      }
      const targetVolume = getTargetVolumeByHeroPosition();
      audio.muted = false;
      audio.volume = targetVolume;

      if (targetVolume <= HERO_AUDIO_MIN_AUDIBLE_VOLUME) {
        if (!audio.paused) {
          audio.pause();
        }
        return;
      }

      if (audio.paused) {
        void attemptPlay();
      }
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(updateAudioByScroll);
    };

    const onFirstInteraction = () => {
      if (heroAudioMutedRef.current) return;
      requiresInteractionAfterBackground = false;
      if (!audio.paused) return;
      const targetVolume = getTargetVolumeByHeroPosition();
      if (targetVolume <= HERO_AUDIO_MIN_AUDIBLE_VOLUME) return;
      audio.muted = false;
      audio.volume = targetVolume;
      void attemptPlay({ fromUserGesture: true });
    };

    const pauseForBackground = ({ forceInteractionToResume = false } = {}) => {
      shouldResumeAfterVisibility = !audio.paused && audio.volume > HERO_AUDIO_MIN_AUDIBLE_VOLUME;
      if (forceInteractionToResume) {
        requiresInteractionAfterBackground = true;
      }
      audio.pause();
      audio.muted = heroAudioMutedRef.current;
      audio.volume = HERO_LOGGED_IN_AUDIO_VOLUME;
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        pauseForBackground();
        return;
      }

      updateAudioByScroll();
      if (shouldResumeAfterVisibility) {
        void attemptPlay();
      }
      shouldResumeAfterVisibility = false;
    };

    const onWindowBlur = () => {
      isInBackground = true;
      pauseForBackground();
    };

    const onWindowFocus = () => {
      isInBackground = false;
      if (document.visibilityState !== 'visible') return;
      updateAudioByScroll();
      if (shouldResumeAfterVisibility) {
        void attemptPlay();
      }
      shouldResumeAfterVisibility = false;
    };

    const onPageHide = () => {
      pauseForBackground({ forceInteractionToResume: true });
    };

    const onPageFreeze = () => {
      pauseForBackground({ forceInteractionToResume: true });
    };

    const onAudioError = () => {
      if (fallbackApplied) return;
      fallbackApplied = true;
      audio.src = HERO_LOGGED_IN_AUDIO_FALLBACK_URL;
      audio.load();
      void attemptPlay();
    };

    const onAudioPlay = () => {
      setIsHeroAudioPlaying(true);
    };
    const onAudioPause = () => {
      setIsHeroAudioPlaying(false);
    };

    const onShowcaseVisibility = (event) => {
      const open = Boolean(event?.detail?.open);
      isShowcaseForeground = open;
      if (open) {
        if (isHeroInViewport) return;
        shouldResumeAfterVisibility = !audio.paused && audio.volume > HERO_AUDIO_MIN_AUDIBLE_VOLUME;
        audio.pause();
        return;
      }
      updateAudioByScroll();
      if (!requiresInteractionAfterBackground) {
        void attemptPlay();
      }
    };

    const onExternalAmbientHold = (event) => {
      const hold = Boolean(event?.detail?.hold);
      isExternalAmbientHold = hold;
      if (typeof document !== 'undefined') {
        if (hold) {
          document.documentElement.dataset.gatoHeroAmbientHold = 'true';
        } else {
          delete document.documentElement.dataset.gatoHeroAmbientHold;
        }
      }
      if (hold) {
        if (isHeroInViewport) return;
        shouldResumeAfterVisibility = !audio.paused && audio.volume > HERO_AUDIO_MIN_AUDIBLE_VOLUME;
        audio.pause();
        return;
      }
      updateAudioByScroll();
      if (!requiresInteractionAfterBackground) {
        void attemptPlay();
      }
    };

    audio.muted = heroAudioMutedRef.current;
    audio.volume = heroAudioMutedRef.current ? 0 : HERO_LOGGED_IN_AUDIO_VOLUME;
    setIsHeroAudioPlaying(!audio.paused && !heroAudioMutedRef.current);

    void attemptPlay();
    updateAudioByScroll();
    idleRetryId = window.setInterval(() => {
      if (isInBackground || !document.hasFocus() || document.visibilityState !== 'visible') {
        if (!audio.paused) audio.pause();
        return;
      }
      if (requiresInteractionAfterBackground) return;
      if (!audio.paused) return;
      const targetVolume = getTargetVolumeByHeroPosition();
      if (targetVolume <= HERO_AUDIO_MIN_AUDIBLE_VOLUME) return;
      audio.volume = targetVolume;
      void attemptPlay();
    }, HERO_AUDIO_IDLE_RETRY_MS);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scroll', onFirstInteraction, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('pointerdown', onFirstInteraction, { passive: true });
    window.addEventListener('click', onFirstInteraction, { passive: true });
    window.addEventListener('mousedown', onFirstInteraction, { passive: true });
    window.addEventListener('touchstart', onFirstInteraction, { passive: true });
    window.addEventListener('wheel', onFirstInteraction, { passive: true });
    window.addEventListener('keydown', onFirstInteraction);
    window.addEventListener('blur', onWindowBlur);
    window.addEventListener('focus', onWindowFocus);
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('freeze', onPageFreeze);

    audio.addEventListener('play', onAudioPlay);
    audio.addEventListener('pause', onAudioPause);
    audio.addEventListener('ended', onAudioPause);
    audio.addEventListener('error', onAudioError);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('gatoencerrado:showcase-visibility', onShowcaseVisibility);
    window.addEventListener('gatoencerrado:hero-ambient-hold', onExternalAmbientHold);

    return () => {
      mounted = false;
      cancelAnimationFrame(rafId);
      window.clearInterval(idleRetryId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('scroll', onFirstInteraction);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('pointerdown', onFirstInteraction);
      window.removeEventListener('click', onFirstInteraction);
      window.removeEventListener('mousedown', onFirstInteraction);
      window.removeEventListener('touchstart', onFirstInteraction);
      window.removeEventListener('wheel', onFirstInteraction);
      window.removeEventListener('keydown', onFirstInteraction);
      window.removeEventListener('blur', onWindowBlur);
      window.removeEventListener('focus', onWindowFocus);
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('freeze', onPageFreeze);
      audio.removeEventListener('play', onAudioPlay);
      audio.removeEventListener('pause', onAudioPause);
      audio.removeEventListener('ended', onAudioPause);
      audio.removeEventListener('error', onAudioError);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('gatoencerrado:showcase-visibility', onShowcaseVisibility);
      window.removeEventListener('gatoencerrado:hero-ambient-hold', onExternalAmbientHold);
      if (typeof document !== 'undefined') {
        delete document.documentElement.dataset.gatoHeroAmbientHold;
      }
    };
  }, [getTargetVolumeByHeroPosition, isAuthLoading, isHeroInViewport]);

  return (
    <>
      <section
        id="hero"
        ref={heroSectionRef}
        className="min-h-screen relative overflow-hidden flex flex-col"
      >
        <AnimatePresence>
          {/* El entorno del ritual se retira al activar o abrir el HUB. */}
          {!isHeroRitualRetired && (
              <motion.div
                key="hero-starfield"
                aria-hidden="true"
                className="hero-starfield"
                initial={false}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 1.3, ease: 'easeOut' } }}
              >
                {heroStars.map((star) => (
                  <span
                    key={star.id}
                    className={`hero-star hero-star--${star.tier}${star.twinkle ? ' hero-star--twinkle' : ''}`}
                    style={{
                      top: `${star.y}%`,
                      left: `${star.x}%`,
                      width: `calc(${star.size}px * var(--hero-star-size-scale, 1))`,
                      height: `calc(${star.size}px * var(--hero-star-size-scale, 1))`,
                      opacity: star.opacity,
                      '--star-glow': star.glow,
                      '--star-opacity': star.opacity,
                      '--twinkle-delay': `${star.twinkleDelay}s`,
                      '--twinkle-duration': `${star.twinkleDuration}s`,
                    }}
                  />
                ))}
                {heroShootingStars.map((shootingStar) => (
                  <span
                    key={`shooting-${shootingStar.id}`}
                    className="hero-shooting-star"
                    style={{
                      top: `${shootingStar.y}%`,
                      left: `${shootingStar.x}%`,
                      '--shoot-delay': `${shootingStar.delay}s`,
                      '--shoot-duration': `${shootingStar.duration}s`,
                    }}
                  />
                ))}
                {gestureShootingStars.map((star) => (
                  <span
                    key={`gesture-shooting-${star.id}`}
                    className="hero-shooting-star hero-shooting-star--instant"
                    style={{ top: `${star.y}%`, left: `${star.x}%` }}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        {/* Contenido */}
          <div
            ref={heroContentRef}
            className="container mx-auto px-6 text-center relative z-10 flex-1 flex flex-col"
          >

              <AnimatePresence>
                {shouldShowHeroInactiveHint ? (
                  <HeroInactiveSignal
                    key="hero-inactive-signal"
                    prefersReducedMotion={prefersReducedMotion}
                    centerY={heroSignalCenterY}
                    onReachThreshold={handleHeroSignalReachedThreshold}
                    frase={umbral?.frase}
                  />
                ) : null}
              </AnimatePresence>

              {/* TOP HALF — hash fijo de marca hasta la línea central */}
              <div className="relative flex flex-1 items-end justify-center">
                <div className="flex flex-col items-center">
                  <motion.div
                    ref={heroLogoAnchorRef}
                    aria-hidden="true"
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: hasActivatedAudio ? 1 : 0, y: 0 }}
                    transition={{ duration: hasActivatedAudio ? 0.9 : 1, delay: hasActivatedAudio ? 0 : 0.8 }}
                    className="hero-logo hero-logo--portal"
                    style={{
                      width: 'var(--hero-portal-logo-size)',
                      marginBottom: 'clamp(1.05rem, 2.6vh, 1.7rem)',
                      pointerEvents: 'none',
                      visibility: hasActivatedAudio ? 'visible' : 'hidden',
                    }}
                  >
                    <div className="hero-logo-visual">
                      {/* La orbe de escritorio (retocada con Codex, 22 nov 2026)
                          solo en pantallas con mouse; teléfono y tableta
                          conservan la suya. */}
                      <picture style={{ display: 'contents' }}>
                        <source media={HERO_ESCRITORIO_QUERY} srcSet={isotipoGatoDesktopWebp} />
                        <img
                          src={isotipoGatoWebp}
                          alt=""
                          className="hero-logo-img"
                          fetchpriority="high"
                        />
                      </picture>
                      {hasActivatedAudio ? (
                        <span className="hero-logo-orb-reflection" />
                      ) : null}
                    </div>
                  </motion.div>
                </div>
              </div>

              {/* LÍNEA CENTRAL — GATOENCERRADO ancla el 50vh */}
              <div className="hero-title-viewport mx-auto w-full">
                {/* Mientras el sheet de instalación está abierto, el título se
                    retira casi del todo: es el único elemento del Hero que
                    compite de verdad con los pasos —el ícono del paso 4 aterriza
                    justo encima de sus letras—. Las estrellas y el # se quedan,
                    porque son textura y no se leen (Carlos, 21 sep 2026). */}
                <h1
                  className="hero-title-stage text-center w-full break-words transition-opacity duration-700"
                  style={{ opacity: isHeroPwaInstructionsOpen ? 0.12 : 1 }}
                  aria-label={HERO_BRAND_LABEL}
                >
                  {/* Esta capa invisible reserva siempre las mismas métricas. Las
                      dos pinturas visibles se funden encima sin cambiar layout. */}
                  <span className="hero-title hero-title--measure" aria-hidden="true">
                    <span>{HERO_TITLE}</span>
                  </span>

                  <span
                    className="hero-title hero-title--pre-scene hero-title-layer hero-title-layer--pre"
                    style={{
                      // La antesala no repite la marca: el nombre aparece al
                      // abrir la escena. La capa de medida evita saltos.
                      opacity: 0,
                      filter: 'brightness(0.84) contrast(1.08)',
                    }}
                    aria-hidden="true"
                  >
                    <span>{HERO_TITLE}</span>
                  </span>

                  <span
                    className="hero-title hero-title--scene-active hero-title-layer hero-title-layer--active"
                    style={{
                      opacity: hasActivatedAudio ? (isMobileViewport ? 1 : 0.96) : 0,
                      filter: isMobileViewport
                        ? 'brightness(1.12) contrast(1.08)'
                        : 'brightness(1) contrast(1.05)',
                    }}
                    aria-hidden="true"
                  >
                    <span>{heroTitleDisplay}</span>
                  </span>
                </h1>
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: hasActivatedAudio ? 1.1 : 0.8, ease: 'easeOut', delay: hasActivatedAudio ? 0 : 0.25 }}
                  className="hero-subtitle-row mt-2 flex justify-center px-8"
                >
                  <span className="hero-subtitle-track relative inline-flex min-h-[2.8rem] max-w-[42rem] items-center justify-center text-center text-[0.78rem] leading-snug tracking-[0.18em] text-slate-200/70 sm:min-h-[1.8rem] sm:text-sm">
                    <span className="invisible">{HERO_ROTATING_SUBTITLE_PLACEHOLDER}</span>
                    <AnimatePresence mode="sync" initial={false}>
                      {hasActivatedAudio ? (
                        <motion.span
                          key={currentHeroSubtitle}
                          initial={{ opacity: 0, filter: 'blur(14px)' }}
                          animate={{
                            opacity: 1,
                            filter: 'blur(0px)',
                            transition: {
                              duration: 1.8,
                              ease: [0.2, 1, 0.2, 1],
                              delay: 0,
                            },
                          }}
                          exit={{
                            opacity: 0,
                            filter: 'blur(14px)',
                            transition: {
                              duration: 1.8,
                              ease: [0.2, 1, 0.2, 1],
                              delay: 0,
                            },
                          }}
                          className={`hero-subtitle-copy absolute inset-0 inline-flex items-center justify-center ${isHeroGhostSubtitle ? 'italic' : 'not-italic'}`}
                        >
                          {currentHeroSubtitle}
                        </motion.span>
                      ) : null}
                    </AnimatePresence>
                  </span>
                </motion.div>
                <div className="hero-central-spacer relative mt-5 h-12 sm:mt-2" aria-hidden="true" />
              </div>

              {/* BOTTOM HALF — objeto de obsidiana (gatillo de activación) */}
              <div className="flex-1 flex flex-col items-center justify-start pt-2">

              {/* Hash prerenderizado — al activarse se desvanece rápido para
                  dar paso al # plano que "transmigra" hacia el botón de índice, sin que
                  ambos coexistan visiblemente */}
              <motion.div
                ref={hashtagAnchorRef}
                initial={{ opacity: hasActivatedAudio ? 0 : HERO_HASH_INSINUATED_OPACITY, scale: 0.94 }}
                animate={{
                  opacity: hasActivatedAudio
                    ? 0
                    : shouldHoldHashtagInsinuated
                      ? HERO_HASH_INSINUATED_OPACITY
                      : 1,
                  scale: 1,
                }}
                transition={{
                  ease: 'easeOut',
                  // La escala se asienta tras la cascada de ecos, como siempre:
                  // el # se acomoda en el espacio sin encenderse.
                  scale: {
                    duration: hasActivatedAudio ? 0.18 : 1,
                    delay: hasActivatedAudio
                      ? 0
                      : prefersReducedMotion
                        ? 0.12
                        : HERO_INACTIVE_SIGNAL_REVEAL_MS / 1000,
                  },
                  // La opacidad plena florece cuando la última capa alcanza el
                  // umbral; no lleva un segundo retardo porque el temporizador
                  // del eco ya marca ese instante.
                  opacity: {
                    duration: hasActivatedAudio ? 0.18 : 1,
                    delay:
                      hasActivatedAudio || shouldShowHeroInactiveHint
                        ? 0
                        : HERO_INACTIVE_SIGNAL_REVEAL_MS / 1000,
                  },
                }}
                className="hero-title-mark-slot mt-8 -translate-y-[7vh] sm:mt-10 sm:translate-y-0 md:mt-12"
                style={{
                  pointerEvents:
                    hasActivatedAudio || !isHeroThresholdReady ? 'none' : 'auto',
                }}
                role="button"
                tabIndex={hasActivatedAudio || !isHeroThresholdReady ? -1 : 0}
                onKeyDown={handleHeroHashKeyDown}
                aria-hidden={hasActivatedAudio}
                aria-label={isHeroPwaInstructionsOpen
                  ? (pwaInstallStep < PWA_INSTALL_STEP_COUNT ? 'Mostrar la opción de seguir sin instalar' : 'Guía de instalación completa')
                  : 'Activar escena'}
                aria-describedby={isHeroPwaInstructionsOpen ? 'pwa-install-title pwa-install-current-step' : undefined}
                aria-disabled={!isHeroThresholdReady}
                onClick={handleHeroHashClick}
              >
                <div ref={pwaInstructionsAnchorRef} className="hero-pwa-hash-whisper-anchor" />
                {/* El mismo [#] tipográfico del Programa de mano sustituye al
                    objeto 3D sin alterar la coreografía original del Hero. */}
                <span
                  aria-hidden="true"
                  className={`hero-hashtag-prerendered header-hashtag-mark hero-threshold-index-mark ${hasEchoReachedThreshold || isHeroPwaInstructionsOpen ? 'hero-hashtag-prerendered--awake' : ''}${isHeroPwaInstructionsOpen && pwaInstallStep === PWA_INSTALL_STEP_COUNT ? ' hero-threshold-index-mark--install-complete' : ''}${isHeroPwaInstructionsOpen && ultimoPulsoDelIndice ? ' hero-threshold-index-mark--ultimo-pulso' : ''}`}
                >
                  [#]
                </span>
              </motion.div>

              {/* Umbral del regreso: «Explorar el universo», pequeño y apagado,
                  abajo al centro (maqueta aprobada el 21 nov 2026). Solo con
                  algo pendiente; en la primera visita no existe. Va en un
                  portal porque se fija a la pantalla mientras la portada
                  todavía no deja bajar. */}
              {umbral && typeof document !== 'undefined'
                ? createPortal(
                    <AnimatePresence>
                      {shouldShowHeroInactiveHint ? (
                        <motion.button
                          key="hero-explorar-universo"
                          type="button"
                          data-umbral-explorar
                          onClick={handleExplorarUniverso}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: isHeroThresholdReady ? 1 : 0 }}
                          exit={{ opacity: 0, transition: { duration: 0.2 } }}
                          transition={{ duration: 0.9, ease: 'easeOut' }}
                          tabIndex={isHeroThresholdReady ? 0 : -1}
                          aria-hidden={!isHeroThresholdReady}
                          className="fixed left-1/2 z-[60] -translate-x-1/2 whitespace-nowrap border-b border-slate-300/20 pb-1.5 font-sans text-xs font-medium uppercase tracking-[0.22em] text-slate-300/60 transition-colors hover:border-slate-200/40 hover:text-slate-100 focus-visible:text-slate-100 focus-visible:outline-none"
                          style={{
                            bottom: 'calc(env(safe-area-inset-bottom, 0px) + 34px)',
                            pointerEvents: isHeroThresholdReady ? 'auto' : 'none',
                          }}
                        >
                          Explorar el universo
                        </motion.button>
                      ) : null}
                    </AnimatePresence>,
                    document.body,
                  )
                : null}

              {/* El mismo # del gatillo de activación "transmigra" directo a su
                  destino final: el # real del Header (esquina superior
                  izquierda, ver Header.jsx#header-index-hashtag). Se renderiza
                  en un portal a document.body porque el Header vive fijo
                  (position: fixed) fuera del flujo del Hero. Al llegar, revela
                  ese # real (revealHeaderIndexCueFromHero) y se desvanece. */}
              {hasActivatedAudio && typeof document !== 'undefined'
                ? createPortal(
                    <AnimatePresence>
                      {!hasUsedIndexCue && transmigrationOrigin ? (
                        <motion.span
                          key="hero-hashtag-transmigrated"
                          initial={{
                            x: transmigrationOrigin.x,
                            y: transmigrationOrigin.y,
                            scale: transmigrationOrigin.scale,
                            opacity: 0.9,
                          }}
                          animate={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                          exit={{ opacity: 0, transition: { duration: 0.4, ease: 'easeOut' } }}
                          transition={{
                            opacity: { duration: 0.22, ease: 'easeOut' },
                            x: { duration: 0.85, ease: [0.45, 0, 0.15, 1] },
                            y: { duration: 0.85, ease: [0.45, 0, 0.15, 1] },
                            scale: { duration: 0.85, ease: [0.45, 0, 0.15, 1] },
                          }}
                          onAnimationComplete={() => revealHeaderIndexCueFromHero()}
                          className="header-hashtag-mark text-2xl inline-flex fixed pointer-events-none"
                          style={{
                            top: transmigrationOrigin.destTop,
                            left: transmigrationOrigin.destLeft,
                            width: transmigrationOrigin.destWidth,
                            height: transmigrationOrigin.destHeight,
                            ...(transmigrationOrigin.destFontSize ? { fontSize: transmigrationOrigin.destFontSize } : {}),
                            zIndex: 60,
                          }}
                          aria-hidden="true"
                        >
                          [#]
                        </motion.span>
                      ) : null}
                    </AnimatePresence>,
                    document.body,
                  )
                : null}

              </div>{/* /bottom half */}

          </div>
          <AnimatePresence>
            {hasActivatedAudio ? (
              <motion.button
                key="hero-scroll-cue"
                type="button"
                initial={{ opacity: 0, y: -4, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -4, filter: 'blur(8px)' }}
                transition={{ duration: 0.7, ease: 'easeOut', delay: 0.35 }}
                onClick={scrollToNextHeroSection}
                className={`hero-scroll-cue hero-scroll-cue--hero-bottom${chevronLlama ? ' hero-scroll-cue--llamada' : ''}`}
                aria-label="Continuar hacia la siguiente sección"
              >
                <svg
                  className="hero-scroll-cue__glyph"
                  viewBox="0 0 32 34"
                  fill="none"
                  aria-hidden="true"
                >
                  <path className="hero-scroll-cue__echo hero-scroll-cue__echo--far" d="M8 6.5 16 14l8-7.5" />
                  <path className="hero-scroll-cue__echo hero-scroll-cue__echo--near" d="M8 13.5 16 21l8-7.5" />
                  <path className="hero-scroll-cue__echo hero-scroll-cue__echo--primary" d="M8 20.5 16 28l8-7.5" />
                </svg>
              </motion.button>
            ) : null}
          </AnimatePresence>
      </section>
      <Suspense fallback={null}>
        <TicketPurchaseModal open={isTicketModalOpen} onClose={handleCloseTicket} />
        <VideoNarrativeAutoplay
          key={`${autoVideoFormatId ?? 'none'}-${isAutoVideoOpen ? 'open' : 'closed'}-${isMobileViewport ? 'mobile' : 'desktop'}`}
          open={isAutoVideoOpen}
          onClose={() => setIsAutoVideoOpen(false)}
          formatId={autoVideoFormatId}
          isMobileViewport={isMobileViewport}
          videoUrl={narrativeVideoUrl}
          enabled={RESONANCE_BRIDGE_VIDEO_ENABLED}
        />
        <GatokensRevealModal
          open={isGatokensModalOpen}
          isUmbral={isUmbralReveal}
          onDecline={() => {
            setIsGatokensModalOpen(false);
            setIsUmbralReveal(false);
            if (!user) {
              safeSetItem(POZO_HERO_REVEAL_KEY, '1');
              window.dispatchEvent(new CustomEvent('gatoencerrado:pozo-hero-revealed'));
            }
          }}
          onProvoca={() => {
            setIsGatokensModalOpen(false);
            try {
              const raw = localStorage.getItem('gatoencerrado:provoca-draft');
              const quote = raw ? JSON.parse(raw)?.quote ?? '' : '';
              window.dispatchEvent(
                new CustomEvent('gatoencerrado:provoca-draft', { detail: { quote } })
              );
            } catch {}
            scrollToSection('#provoca');
          }}
          onClose={() => {
            setIsGatokensModalOpen(false);
            setIsUmbralReveal(false);
            if (!user) {
              safeSetItem(POZO_HERO_REVEAL_KEY, '1');
              window.dispatchEvent(new CustomEvent('gatoencerrado:pozo-hero-revealed'));
            }
            // Continuidad: si había un miniverso recomendado, el viewport
            // llega a la vitrina en vez de dejar al usuario donde sea que
            // esté — ORACULO_RECOMMENDED_SHOWCASE_KEY ya se guardó arriba,
            // así que Transmedia.jsx lo resalta solo al montar/re-renderizar.
            if (recommendedVitranaId) {
              window.setTimeout(() => scrollToSection('#transmedia'), 60);
            }
          }}
        />
      </Suspense>
      <PWAInstructionsOverlay
        isOpen={isHeroPwaInstructionsOpen}
        onClose={handleDeclineHeroPwaInstall}
        subtitle={PWA_INSTRUCTIONS_SUBTITLE}
        steps={pwaInstallFlow.steps}
        currentStep={pwaInstallStep}
        anchorRef={pwaInstructionsAnchorRef}
      />
      {/* La app instalada entra directo a la escena; esto sólo se ve la
          primera vez que se abre desde la pantalla de inicio, y el toque que
          lo cierra es el que deja sonar la música. */}
      <PWAFirstLaunchWelcome />
    </>
  );
};

export default Hero;
