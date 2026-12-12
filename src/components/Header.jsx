import React, { useState, useEffect, useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Armchair, ArrowLeft, Coffee, Info, Sparkles, LogIn, Orbit, BookOpen, MessageCircle, UserCircle2, DoorOpen, Lock } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { supabase } from '@/lib/supabaseClient';
import LoginOverlay from '@/components/ContributionModal/LoginOverlay';
import MobileMenuOverlay from '@/components/MobileMenuOverlay';
import { createPortalLaunchState } from '@/lib/portalNavigation';
import { INITIAL_GAT_BALANCE, readStoredInt } from '@/components/transmedia/transmediaConstants';
import {
  readIndexCueUsedFromSession,
  readIndexStartsRevealed,
  readUmbralPendiente,
  writeMiniverseInlineOpenToSession,
  GAT_LINKTREE_DISMISSED_SESSION_KEY,
} from '@/lib/heroActivation';
import useActiveSectionHref from '@/hooks/useActiveSectionHref';
import { fetchTransmediaCreditEvents } from '@/services/transmediaCreditsService';
import useActiveSubscription from '@/hooks/useActiveSubscription';
import { isInstalledPWA } from '@/lib/pwaDetection';
import {
  readBienvenidaRecommendedShowcase,
  findLatestRecommendedPortal,
  findLatestSpendTarget,
  readOraculoRecommendedShowcase,
} from '@/lib/transmediaCreditEventLabels';
import { CATALOG, readGlobalConsent, writeGlobalConsent } from '@/lib/bitacoraShared';
import { ensureAnonId } from '@/lib/identity';
import { createHeroStars } from '@/lib/heroStars';
import { abrirContacto } from '@/lib/contacto';
import { leerCarril } from '@/lib/carril';
import { apagarPantallita, encenderPantallita } from '@/lib/pantallita';
import FormasDelProtagonista from '@/components/FormasDelProtagonista';
import { writePendingContinuation } from '@/lib/pendingContinuation';
import { irALaReplica } from '@/lib/llegadaALaReplica';

// El Programa de mano va en la barra de arriba en escritorio con mouse y en
// las tabletas grandes acostadas (desde 1024 px de ancho la fila cabe sin
// tocar el [#]; Carlos, 23 nov 2026). En vertical y en teléfono, el menú de
// pantalla completa.
const PROGRAMA_EN_BARRA_QUERY =
  '(min-width: 1024px) and (hover: hover) and (pointer: fine), (min-width: 1024px) and (orientation: landscape)';
const BITACORA_API_BASE = (import.meta.env.VITE_OBRA_API_URL ?? 'https://api.gatoencerrado.ai').replace(/\/+$/, '');

const GAT_BALANCE_STORAGE_KEY = 'gatoencerrado:gatokens-available';
const GATOKENS_REVEAL_PULSE_EVENT = 'gatoencerrado:gatokens-reveal-pulse';
const GATOKENS_REVEAL_ACK_EVENT = 'gatoencerrado:gatokens-reveal-ack';
const GATOKEN_COIN_SRC =
  'https://ytubybkoucltwnselbhc.supabase.co/storage/v1/object/public/oraculo/gato-moneda.png';
const readGatBalance = () => {
  const v = readStoredInt(GAT_BALANCE_STORAGE_KEY, INITIAL_GAT_BALANCE);
  return Number.isFinite(v) ? Math.max(Math.trunc(v), 0) : INITIAL_GAT_BALANCE;
};

// hasCompletedRealProgress decide si la tile "Memoria holográfica" existe en
// el HUB — antes arrancaba en false y solo se sabía la verdad después de un
// fetch async (fetchTransmediaCreditEvents), así que el HUB siempre nacía
// con 5 tiles y saltaba a 6 en cuanto la red respondía (visible en CUALQUIER
// apertura, no solo hard refresh). Cachear el último valor conocido en
// localStorage elimina el salto para quien ya abrió el HUB antes — el fetch
// sigue corriendo para mantenerlo actualizado, solo ya no parte de cero.
const GAT_REAL_PROGRESS_STORAGE_KEY = 'gatoencerrado:gat-hub-has-real-progress';
const readHasCompletedRealProgress = () => {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(GAT_REAL_PROGRESS_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
};
const writeHasCompletedRealProgress = (value) => {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(GAT_REAL_PROGRESS_STORAGE_KEY, value ? '1' : '0');
  } catch {
    // Silencioso
  }
};


// El HUB y la bandeja comparten el mismo vocabulario visual que el programa de
// mano: vidrio oscuro, borde fino y color reservado para estados reales.
const GatLinktreeTile = ({ icon: TileIcon, label, onClick, statusDotClass: dotClass, tone = 'neutral' }) => {
  const isAccountTile = tone === 'cyan';
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative z-10 flex min-w-0 flex-col items-center justify-start gap-2 py-1 text-center transition duration-200"
    >
      <span
        className={`relative flex box-border shrink-0 items-center justify-center rounded-xl border transition ${
          isAccountTile
            ? 'border-cyan-300/35 bg-cyan-300/[0.06] text-cyan-100'
            : 'border-white/20 bg-white/[0.04] text-slate-200 group-hover:border-white/35 group-hover:text-white'
        }`}
        style={{
          width: 'clamp(4.75rem, 20vw, 5.5rem)',
          height: 'clamp(4.75rem, 20vw, 5.5rem)',
          minWidth: 'clamp(4.75rem, 20vw, 5.5rem)',
          minHeight: 'clamp(4.75rem, 20vw, 5.5rem)',
          maxWidth: 'clamp(4.75rem, 20vw, 5.5rem)',
          maxHeight: 'clamp(4.75rem, 20vw, 5.5rem)',
        }}
      >
        <TileIcon
          strokeWidth={1.55}
          style={{
            width: 'clamp(2rem, 8.5vw, 2.5rem)',
            height: 'clamp(2rem, 8.5vw, 2.5rem)',
          }}
        />
        {dotClass ? (
          <span className={`absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full border-2 border-[#08090d] ${dotClass}`} />
        ) : null}
      </span>
      <p
        className="font-display max-w-[9rem] text-[clamp(0.72rem,3.3vw,0.82rem)] leading-[1.15] text-slate-100"
      >
        {label}
      </p>
    </button>
  );
};

const MOBILE_FULLSCREEN_MENU_PHASE_A_ENABLED = true;
const TRANSMEDIA_SECONDARY_ITEMS = [
  { label: 'El drama', href: '#transmedia?focus=miniversos', showcaseId: 'miniversos' },
  { label: 'El objeto', href: '#transmedia?focus=lataza', showcaseId: 'lataza' },
  { label: 'La escritura', href: '#transmedia?focus=miniversoNovela', showcaseId: 'miniversoNovela' },
  { label: 'La imagen', href: '#transmedia?focus=miniversoGrafico', showcaseId: 'miniversoGrafico' },
  { label: 'La proyección', href: '#transmedia?focus=copycats', showcaseId: 'copycats' },
  { label: 'La vibración', href: '#transmedia?focus=miniversoSonoro', showcaseId: 'miniversoSonoro' },
  { label: 'El cuerpo', href: '#transmedia?focus=miniversoMovimiento', showcaseId: 'miniversoMovimiento' },
  { label: 'El riesgo', href: '#transmedia?focus=apps', showcaseId: 'apps' },
  { label: 'La pregunta', href: '#transmedia?focus=oraculo', showcaseId: 'oraculo' },
];

const Header = ({
  showAllianceNav = true,
  showCuradoriaNav = true,
  showIntermedioNav = false,
  showTransmediaNav = true,
  showPerspectivasNav = false,
  showObraDestacadaNav = false,
  showBeforeLeavingNav = false,
  showTerceraLlamadaNav = false,
  showGatChip = true,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrollTier, setScrollTier] = useState(0);
  const [isCompactHeaderViewport, setIsCompactHeaderViewport] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches
  );
  const [isHeaderHidden, setIsHeaderHidden] = useState(false);
  const lastHeaderScrollYRef = useRef(0);
  const headerIdleTimerRef = useRef(null);
  // La PWA instalada que ya aprendió el [#] arranca con la escena ya activada
  // (ver Hero.jsx y heroActivation.js) — el # del Header debe estar disponible
  // desde el primer render, no oculto esperando un clic ritual que en esa
  // entrada nunca va a ocurrir.
  const [hasUsedHeroIndexCue, setHasUsedHeroIndexCue] = useState(
    () => readIndexStartsRevealed()
  );
  // Referencia para saber si el # ya estaba revelado en un montaje previo de
  // esta misma sesión — evita repetir el aro pulsante cada vez que Header se
  // remonta (p. ej. al navegar y volver a "/").
  const wasIndexCueAlreadyUsedAtMountRef = useRef(readIndexCueUsedFromSession() && !readUmbralPendiente());
  const [hasOpenedIndexOnce, setHasOpenedIndexOnce] = useState(false);
  const [hasHeroLeftViewportOnce, setHasHeroLeftViewportOnce] = useState(false);
  const [showLoginOverlay, setShowLoginOverlay] = useState(false);
  // Abierta desde «Iniciar sesión» del programa de mano: la ventana dice la
  // invitación (Carlos, 1 dic 2026, noche: «quiero que el copy diga pues las
  // ventajas… lo que ya hemos dicho, la invitación»).
  const [loginDesdeElPrograma, setLoginDesdeElPrograma] = useState(false);
  const [isGatInfoOpen, setIsGatInfoOpen] = useState(false);
  const [gatInfoPanelStyle, setGatInfoPanelStyle] = useState({});
  const [gatSpendRecommendation, setGatSpendRecommendation] = useState(null);
  const [gatWelcomeRecommendation, setGatWelcomeRecommendation] = useState(
    () => readBienvenidaRecommendedShowcase() || readOraculoRecommendedShowcase(),
  );
  // true solo cuando hay un L3 completado de verdad en algún miniverso (no
  // una mera sugerencia del Oráculo). Distingue "Siguiente acto" del acceso
  // inicial y evita ofrecer el Cuaderno antes de que exista algo que cerrar.
  const [hasCompletedRealProgress, setHasCompletedRealProgress] = useState(readHasCompletedRealProgress);
  const [isGatSpendRecommendationLoading, setIsGatSpendRecommendationLoading] = useState(false);
  const [showGatWhatsappInput, setShowGatWhatsappInput] = useState(false);
  const [gatWhatsappPhone, setGatWhatsappPhone] = useState('');
  const [gatWhatsappSubmitting, setGatWhatsappSubmitting] = useState(false);
  const [gatWhatsappDone, setGatWhatsappDone] = useState(() => readGlobalConsent());
  const [gatInlinePrompt, setGatInlinePrompt] = useState(null);
  const gatChipRootRef = useRef(null);
  const gatInfoPanelRef = useRef(null);
  const gatTrayStars = useMemo(() => createHeroStars(72), []);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, session, signOut } = useAuth();
  const { toast: showToast } = useToast();
  const prefersReducedMotion = useReducedMotion();
  const { hasActiveSubscription } = useActiveSubscription(user?.id, session);
  const [gatBalance, setGatBalance] = useState(readGatBalance);
  const isSubscriber = Boolean(
    user?.user_metadata?.isSubscriber === true ||
      user?.user_metadata?.isSubscriber === 'true' ||
      hasActiveSubscription
  );
  // La instalación de la PWA o una sesión iniciada no bastan para sustituir
  // el Estado Cero del Hero, y tampoco basta tener saldo — mostrar el saldo
  // todo el tiempo es justo la mecánica de enganche que no queremos usar sin
  // elegir el momento (Carlos, 2026-08-18). El HUB grande solo pertenece a
  // quien YA fue premiado de nuevo con GAT al completar la fase 3 de
  // Resonancia Colectiva (hasCompletedRealProgress) — antes de eso, el
  // ritual de entrada + el # dorado transformado en # plano ya cumplen la
  // misión narrativa del chip, sin necesidad de mostrar cifras.
  const isGatLinktreeAudience =
    hasCompletedRealProgress && (Boolean(user) || isInstalledPWA());
  // La entrada desde navegador depende solo de la vigencia del ritual.
  // Conserva la autoapertura anterior exclusivamente dentro de la PWA.
  // Con un umbral pendiente, lo principal es la cinta (21 nov 2026): el HUB
  // no se abre solo encima de ella.
  const shouldAutoOpenGatHub = isInstalledPWA() && isGatLinktreeAudience && !readUmbralPendiente();
  const [isGatLinktreeOpen, setIsGatLinktreeOpen] = useState(
    () => shouldAutoOpenGatHub && typeof window !== 'undefined' && !window.sessionStorage.getItem(GAT_LINKTREE_DISMISSED_SESSION_KEY)
  );
  const [gatOrbitLayer, setGatOrbitLayer] = useState({
    clip: null,
    points: [],
  });
  // Header y Hero son hermanos — Hero necesita saber, de forma síncrona y
  // dentro de un click handler (no un re-render), si el HUB sigue abierto,
  // para que el # 3D no active la escena por su cuenta mientras tanto
  // (mismo comportamiento que ya existe para PWAInstructionsOverlay). Un
  // dataset en <body> es más simple aquí que subir este estado a un padre
  // común solo para esta lectura puntual.
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    document.body.dataset.gatHubOpen = isGatLinktreeOpen ? 'true' : 'false';
    // Además del dataset (lectura puntual dentro de handlers), un evento para
    // que Hero pueda reaccionar en vivo — lo usa para no montar el #3D
    // mientras el HUB lo tapa por completo (ver HashtagButton3D, gasta un
    // contexto WebGL real aunque esté oculto), y para saber si le toca
    // revelar GatokensRevealModal al cerrarse (ver gatHubCloseReasonRef: no
    // le toca si el cierre fue por "Retomar la proyección" — ahí la escena ya se
    // abre directo, sin pasar por el reveal).
    window.dispatchEvent(
      new CustomEvent('gatoencerrado:gat-hub-open-changed', {
        detail: {
          open: isGatLinktreeOpen,
          reason: isGatLinktreeOpen ? null : gatHubCloseReasonRef.current,
        },
      })
    );
    return () => {
      delete document.body.dataset.gatHubOpen;
    };
  }, [isGatLinktreeOpen]);
  useLayoutEffect(() => {
    if (!isGatLinktreeOpen || typeof document === 'undefined') return undefined;
    const html = document.documentElement;
    const body = document.body;
    const lockedScrollY = window.scrollY;
    const previousStyles = {
      htmlOverflow: html.style.overflow,
      htmlOverscroll: html.style.overscrollBehavior,
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyLeft: body.style.left,
      bodyRight: body.style.right,
      bodyWidth: body.style.width,
      bodyOverflow: body.style.overflow,
      bodyOverscroll: body.style.overscrollBehavior,
    };

    html.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';
    body.style.position = 'fixed';
    body.style.top = `-${lockedScrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
    body.style.overflow = 'hidden';
    body.style.overscrollBehavior = 'none';

    const preventBackgroundGesture = (event) => {
      if (event.target?.closest?.('[data-gat-hub-scroll]')) return;
      event.preventDefault();
    };
    document.addEventListener('touchmove', preventBackgroundGesture, { passive: false });
    document.addEventListener('wheel', preventBackgroundGesture, { passive: false });

    return () => {
      document.removeEventListener('touchmove', preventBackgroundGesture);
      document.removeEventListener('wheel', preventBackgroundGesture);
      html.style.overflow = previousStyles.htmlOverflow;
      html.style.overscrollBehavior = previousStyles.htmlOverscroll;
      body.style.position = previousStyles.bodyPosition;
      body.style.top = previousStyles.bodyTop;
      body.style.left = previousStyles.bodyLeft;
      body.style.right = previousStyles.bodyRight;
      body.style.width = previousStyles.bodyWidth;
      body.style.overflow = previousStyles.bodyOverflow;
      body.style.overscrollBehavior = previousStyles.bodyOverscroll;
      window.scrollTo(0, lockedScrollY);
    };
  }, [isGatLinktreeOpen]);
  const [isLinktreeSessionExpanded, setIsLinktreeSessionExpanded] = useState(false);
  // Leído por el efecto de arriba en el mismo tick en que isGatLinktreeOpen
  // pasa a false, para que el evento gat-hub-open-changed lleve la razón del
  // cierre — 'dismiss' (X, Escape, click afuera) vs 'scene-activate'
  // (Retomar la proyección / Proscenio / Backstage).
  const gatHubCloseReasonRef = useRef('dismiss');
  // Escape cierra el contenedor sin activar la escena (dismiss puro).
  // Cualquier tile que navegue a otra vista (Proscenio, Backstage, Memoria
  // holográfico, Gastar energía, Café/merch, Iniciar sesión) debe pasar por
  // activateSceneAfterGatDismiss, no por esta función directo — si no, al
  // volver de esa vista el usuario se encuentra un Hero nunca activado
  // ("limbo", encontrado 2026-08-18).
  const dismissGatPanels = useCallback((reason = 'dismiss') => {
    gatHubCloseReasonRef.current = reason;
    setIsGatInfoOpen(false);
    setIsGatLinktreeOpen(false);
    setGatInlinePrompt(null);
    setShowGatWhatsappInput(false);
    setIsLinktreeSessionExpanded(false);
    // Sin la bandera, el efecto de auto-apertura de abajo ve isGatLinktreeOpen
    // en false (sin registro de "ya lo cerraste") y lo vuelve a abrir de
    // inmediato — por eso antes el HUB "no cerraba" al navegar desde un tile.
    try {
      window.sessionStorage.setItem(GAT_LINKTREE_DISMISSED_SESSION_KEY, '1');
    } catch {
      // Silencioso
    }
  }, []);

  const activateSceneAfterGatDismiss = useCallback((source, { allowHubReopen = false } = {}) => {
    dismissGatPanels('scene-activate');
    if (allowHubReopen) {
      // dismissGatPanels marca GAT_LINKTREE_DISMISSED_SESSION_KEY para que el
      // HUB no se reabra solo al cerrarse por cualquier motivo — pero irse a
      // loguear es distinto: si el login funciona, isGatLinktreeAudience pasa
      // a true y el HUB debe reaparecer solo al regresar ("lo congruente
      // sería que vea el HUB", Carlos 2026-08-18). Limpiar la bandera aquí
      // deja que el efecto de auto-apertura reaccione normal.
      try {
        window.sessionStorage.removeItem(GAT_LINKTREE_DISMISSED_SESSION_KEY);
      } catch {
        // Silencioso
      }
    }
    // Mientras el HUB está abierto, el # destino del Header no está montado.
    // Dos frames permiten que React lo restaure antes de que Hero mida los
    // extremos y ejecute la transmigración desde el #3D.
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        window.dispatchEvent(
          new CustomEvent('gatoencerrado:activate-scene-request', {
            detail: {
              source,
              preserveIndexTransmigration: true,
            },
          })
        );
      });
    });
  }, [dismissGatPanels]);

  const enterFirstRow = useCallback(() => {
    activateSceneAfterGatDismiss('gat-hub-first-row');
  }, [activateSceneAfterGatDismiss]);

  useEffect(() => {
    if (!isGatLinktreeOpen) return undefined;
    const handleEscape = (event) => {
      if (event.key === 'Escape') dismissGatPanels();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [dismissGatPanels, isGatLinktreeOpen]);
  useEffect(() => {
    if (!shouldAutoOpenGatHub || isGatLinktreeOpen) return;
    try {
      if (window.sessionStorage.getItem(GAT_LINKTREE_DISMISSED_SESSION_KEY)) return;
    } catch {
      // Silencioso
    }
    setIsGatLinktreeOpen(true);
  }, [shouldAutoOpenGatHub, isGatLinktreeOpen]);
  const handleOpenBackstage = useCallback(async () => {
    if (!isSubscriber) {
      setGatInlinePrompt({ kind: 'backstage' });
      return;
    }
    // Si el usuario vuelve a esta pestaña después del handoff, no debe
    // encontrar el Hero todavía bloqueado en Estado Cero.
    activateSceneAfterGatDismiss('gat-hub-backstage');
    const base = 'https://gatoencerrado.org';
    const win = window.open(`${base}/mi-cuenta/acceso`, '_blank', 'noopener,noreferrer');
    const { data: { session: currentSession } } = await supabase.auth.getSession();
    if (currentSession?.access_token && win && !win.closed) {
      const params = new URLSearchParams({ token: currentSession.access_token });
      if (currentSession.refresh_token) params.set('refresh', currentSession.refresh_token);
      win.location.replace(`${base}/api/auth/handoff?${params}`);
    }
  }, [activateSceneAfterGatDismiss, isSubscriber]);

  const profileName =
    user?.user_metadata?.alias ||
    user?.user_metadata?.full_name ||
    (user?.email ? user.email.split('@')[0] : '');
  const simplifiedName = profileName ? profileName.trim().split(/\s+/)[0] : '';
  // «Protagonista» en vez de «Bajo el foco» (Carlos, 24 nov 2026). En la barra
  // de escritorio la caja solo saluda («Hola, nombre») y «Protagonista» va
  // dentro de su panel; el foquito se queda como está.
  const greetingLabel = user ? `Protagonista: ${simplifiedName || 'gato'}` : '';
  const saludoDeBarra = user ? `Hola, ${simplifiedName || 'gato'}` : '';
  const statusDotClass = user ? 'bg-emerald-400' : 'bg-slate-600';
  // Mientras el # del Hero siga presente sin usarse, el toggle # del Header
  // se mantiene oculto: solo debe haber un # clicable en pantalla a la vez.
  const shouldGateIndexUntilHeroReveal = location.pathname === '/' && !hasUsedHeroIndexCue;
  // Resplandor que guía la vista hacia el [#] recién revelado — se apaga en
  // cuanto el usuario lo usa, el Hero sale del viewport, o si ya se había
  // revelado en un montaje previo de esta sesión (ver wasIndexCueAlreadyUsedAtMountRef).
  const showIndexGuidePulse =
    hasUsedHeroIndexCue &&
    !wasIndexCueAlreadyUsedAtMountRef.current &&
    !hasOpenedIndexOnce &&
    !hasHeroLeftViewportOnce;


  const [gatRevealPulse, setGatRevealPulse] = useState(null);
  useEffect(() => {
    const sync = (event) => {
      const eventBalance = Number(event?.detail?.balance);
      setGatBalance(
        Number.isFinite(eventBalance)
          ? Math.max(Math.trunc(eventBalance), 0)
          : readGatBalance()
      );
    };
    window.addEventListener('gatoencerrado:gatokens-balance-update', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('gatoencerrado:gatokens-balance-update', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    if (isGatLinktreeAudience) return;
    // Antes se retiraba con solo gastar el saldo a 0 — pero quien ya
    // calificó (completó fase 3 de Resonancia Colectiva) conserva su acceso
    // aunque gaste todo su GAT; gastarlo es el punto, no un castigo
    // (Carlos, 2026-08-18). Esto ya solo protege el caso real: alguien que
    // nunca calificó y de algún modo tiene una bandeja abierta.
    setIsGatLinktreeOpen(false);
    setIsGatInfoOpen(false);
    setGatInlinePrompt(null);
    setShowGatWhatsappInput(false);
    setIsLinktreeSessionExpanded(false);
  }, [isGatLinktreeAudience]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    // Este primer clic en el # del Hero solo revela el # del Header —
    // a propósito NO abre el menú (eso requiere un segundo clic explícito
    // en el # ya revelado, ver handleToggleIndex).
    const handleIndexCueUsed = () => setHasUsedHeroIndexCue(true);
    const handleSceneDeactivated = () => {
      if (isInstalledPWA()) return;
      setHasUsedHeroIndexCue(false);
      setIsGatLinktreeOpen(false);
      setIsGatInfoOpen(false);
      wasIndexCueAlreadyUsedAtMountRef.current = false;
      setHasOpenedIndexOnce(false);
      setHasHeroLeftViewportOnce(false);
    };

    window.addEventListener('gatoencerrado:hero-index-cue-used', handleIndexCueUsed);
    window.addEventListener('gatoencerrado:audio-deactivated', handleSceneDeactivated);
    return () => {
      window.removeEventListener('gatoencerrado:hero-index-cue-used', handleIndexCueUsed);
      window.removeEventListener('gatoencerrado:audio-deactivated', handleSceneDeactivated);
    };
  }, []);

  // Apaga el resplandor pulsante del [#] (ver showIndexGuidePulse) en cuanto el Hero
  // sale del viewport — a partir de ahí el # ya es el foco natural de la
  // pantalla y no necesita seguir llamando la atención.
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleHeroLeftViewport = () => setHasHeroLeftViewportOnce(true);
    window.addEventListener('gatoencerrado:hero-left-viewport', handleHeroLeftViewport);
    return () => {
      window.removeEventListener('gatoencerrado:hero-left-viewport', handleHeroLeftViewport);
    };
  }, []);

  // En escritorio con mouse el Programa de mano se despliega en la barra de
  // arriba, junto al [#], y el [#] lo vuelve a plegar (Carlos, 23 nov 2026).
  // En teléfono y tableta sigue el menú de pantalla completa.
  const [esBarraDeEscritorio, setEsBarraDeEscritorio] = useState(() => (
    typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia(PROGRAMA_EN_BARRA_QUERY).matches
  ));
  const [isBarraAbierta, setIsBarraAbierta] = useState(false);
  const [enCarril] = useState(leerCarril);
  // La caja del saludo en la barra despliega «Protagonista», el correo y «Cerrar sesión».
  const [isSesionDeBarraAbierta, setIsSesionDeBarraAbierta] = useState(false);
  useEffect(() => {
    if (!isBarraAbierta) setIsSesionDeBarraAbierta(false);
  }, [isBarraAbierta]);
  // El panel se enciende y se apaga como la pantallita de la cabina
  // (lib/pantallita.js; Carlos, 24 nov 2026). Se apaga al tocar «Hola» otra
  // vez, con un clic fuera o con Esc; «Cerrar sesión» lo cierra de golpe.
  const cajaDeSesionRef = useRef(null);
  const panelDeSesionRef = useRef(null);
  const apagandoSesionRef = useRef(false);
  const encenderPanelDeSesion = useCallback((el) => {
    panelDeSesionRef.current = el;
    if (el && !el.dataset.encendida) {
      el.dataset.encendida = '1';
      encenderPantallita(el);
    }
  }, []);
  const apagarPanelDeSesion = useCallback(async () => {
    if (apagandoSesionRef.current) return;
    apagandoSesionRef.current = true;
    await apagarPantallita(panelDeSesionRef.current);
    setIsSesionDeBarraAbierta(false);
    apagandoSesionRef.current = false;
  }, []);
  useEffect(() => {
    if (!isSesionDeBarraAbierta) return undefined;
    const alTocar = (evento) => {
      if (cajaDeSesionRef.current?.contains(evento.target)) return;
      apagarPanelDeSesion();
    };
    const alTeclear = (evento) => {
      if (evento.key === 'Escape') apagarPanelDeSesion();
    };
    document.addEventListener('pointerdown', alTocar);
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('pointerdown', alTocar);
      document.removeEventListener('keydown', alTeclear);
    };
  }, [isSesionDeBarraAbierta, apagarPanelDeSesion]);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const consulta = window.matchMedia(PROGRAMA_EN_BARRA_QUERY);
    const alCambiar = (evento) => {
      setEsBarraDeEscritorio(evento.matches);
      if (!evento.matches) setIsBarraAbierta(false);
    };
    consulta.addEventListener?.('change', alCambiar);
    return () => consulta.removeEventListener?.('change', alCambiar);
  }, []);

  useEffect(() => {
    if (shouldGateIndexUntilHeroReveal) {
      setIsMenuOpen(false);
      setIsBarraAbierta(false);
    }
  }, [shouldGateIndexUntilHeroReveal]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleOpenIndex = () => {
      if (shouldGateIndexUntilHeroReveal) return;
      if (esBarraDeEscritorio) setIsBarraAbierta(true);
      else setIsMenuOpen(true);
    };
    window.addEventListener('gatoencerrado:open-index', handleOpenIndex);
    return () => window.removeEventListener('gatoencerrado:open-index', handleOpenIndex);
  }, [shouldGateIndexUntilHeroReveal, esBarraDeEscritorio]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handleRevealPulse = (event) => {
      const nextBalance = Number(event?.detail?.balance);
      const safeNextBalance = Number.isFinite(nextBalance) ? Math.max(Math.trunc(nextBalance), 0) : gatBalance;

      if (safeNextBalance <= 0) {
        setGatRevealPulse(null);
        return;
      }

      setGatBalance(safeNextBalance);
      setGatRevealPulse({ id: Date.now() });
    };

    const handleRevealAck = () => {
      setGatRevealPulse(null);
    };

    window.addEventListener(GATOKENS_REVEAL_PULSE_EVENT, handleRevealPulse);
    window.addEventListener(GATOKENS_REVEAL_ACK_EVENT, handleRevealAck);
    return () => {
      window.removeEventListener(GATOKENS_REVEAL_PULSE_EVENT, handleRevealPulse);
      window.removeEventListener(GATOKENS_REVEAL_ACK_EVENT, handleRevealAck);
    };
  }, [gatBalance]);

  const handleCloseOverlay = useCallback(() => {
    setShowLoginOverlay(false);
    setLoginDesdeElPrograma(false);
  }, []);
  // «Iniciar sesión» en el programa de mano, para quien no tiene sesión
  // (Carlos, 1 dic 2026, noche: «Ponlo»). Deja atrás la decisión del 4 nov: su
  // razón (una cuenta abría el Segundo acto) se fue el 30 nov.
  const abrirLoginDesdeElPrograma = useCallback(() => {
    setIsMenuOpen(false);
    setLoginDesdeElPrograma(true);
    setShowLoginOverlay(true);
  }, []);

  const handleLogout = useCallback(async () => {
    if (!user) {
      return;
    }
    const { error } = await signOut();
    if (error) {
      showToast({
        description: error.message || 'No pudimos cerrar sesión. Intenta más tarde.',
      });
      return;
    }
    showToast({
      description: 'Sesión cerrada correctamente.',
    });
  }, [signOut, showToast, user]);

  const handleOpenLoginFromGatTooltip = useCallback(() => {
    if (!hasCompletedRealProgress && gatWelcomeRecommendation?.showcaseId) {
      writePendingContinuation({
        source: gatWelcomeRecommendation.source || 'oracle-welcome',
        showcaseId: gatWelcomeRecommendation.showcaseId,
        forma: gatWelcomeRecommendation.forma,
        presentation: 'narrative-video',
      });
    }
    activateSceneAfterGatDismiss('gat-hub-login', { allowHubReopen: true });
    setShowLoginOverlay(true);
  }, [
    activateSceneAfterGatDismiss,
    gatWelcomeRecommendation,
    hasCompletedRealProgress,
  ]);

  // Atajo al cuaderno holográfico desde el tooltip de GAT — reusa la misma
  // recomendación que ya calcula el bloque de arriba como punto de entrada.
  // Una vez adentro, cambiar de miniverso es trivial (constelación de
  // CuadernoHolografico), así que no hace falta que la elección sea perfecta.
  const handleOpenHolograficoFromGatTooltip = useCallback(() => {
    // La tile ahora es siempre visible (ver gatTileConfigs) para no saltar de
    // 5 a 6 tiles mientras hasCompletedRealProgress sigue cargando — el gate
    // real vive aquí: sin progreso real todavía no hay nada que mostrar en el
    // cuaderno, así que se explica en vez de navegar a una vista vacía.
    if (!hasCompletedRealProgress) {
      setGatInlinePrompt({ kind: 'holografico' });
      return;
    }
    const entry = CATALOG.find((c) => c.showcase === gatSpendRecommendation?.showcaseId);
    const portalKey = entry?.key ?? 'oraculo';
    // dismissGatPanels solo cierra el HUB — sin activateSceneAfterGatDismiss,
    // al cerrar la Memoria y volver a "/" el Hero nunca se activó, dejando al
    // usuario en limbo (ver conversación 2026-08-18).
    activateSceneAfterGatDismiss('gat-hub-libreto');
    navigate(`/bitacora?t=${encodeURIComponent(ensureAnonId())}&m=${portalKey}`);
  }, [hasCompletedRealProgress, gatSpendRecommendation, navigate, activateSceneAfterGatDismiss]);

  // Atajo para dejar el WhatsApp desde el tooltip, para quien dejó pasar la
  // primera oportunidad en el cierre de L3 (ResonanceModal). El consentimiento
  // es global por anon_id, no por miniverso — cualquier miniverso_id vale.
  const handleSubmitGatWhatsapp = useCallback(async () => {
    if (gatWhatsappPhone.trim().length < 8) return;
    setGatWhatsappSubmitting(true);
    try {
      const entry = CATALOG.find((c) => c.showcase === gatSpendRecommendation?.showcaseId);
      await fetch(`${BITACORA_API_BASE}/api/bitacora/consent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          anon_id: ensureAnonId(),
          miniverso_id: entry?.key ?? 'oraculo',
          canal: 'whatsapp',
          phone_number: gatWhatsappPhone.trim(),
        }),
      });
      writeGlobalConsent();
      setGatWhatsappDone(true);
    } catch {
      // Silencioso, mismo criterio que usePushSubscription — no interrumpir.
    } finally {
      setGatWhatsappSubmitting(false);
    }
  }, [gatWhatsappPhone, gatSpendRecommendation]);

  useEffect(() => {
    const mobileHeaderQuery = window.matchMedia('(max-width: 768px)');
    const handleViewportChange = (event) => {
      setIsCompactHeaderViewport(event.matches);
      if (!event.matches) setIsHeaderHidden(false);
    };

    handleViewportChange(mobileHeaderQuery);
    mobileHeaderQuery.addEventListener('change', handleViewportChange);
    return () => mobileHeaderQuery.removeEventListener('change', handleViewportChange);
  }, []);

  useEffect(() => {
    const SCROLL_DIRECTION_THRESHOLD = 10;
    const HEADER_IDLE_REVEAL_DELAY = 1050;

    const revealAfterScrollPause = () => {
      window.clearTimeout(headerIdleTimerRef.current);
      headerIdleTimerRef.current = window.setTimeout(() => {
        setIsHeaderHidden(false);
      }, HEADER_IDLE_REVEAL_DELAY);
    };

    const handleScroll = () => {
      // iOS puede reportar valores negativos durante el rubber-band del borde.
      const y = Math.max(0, window.scrollY || window.pageYOffset || 0);
      const delta = y - lastHeaderScrollYRef.current;

      if (y > 180) {
        setScrollTier(2);
      } else if (y > 20) {
        setScrollTier(1);
      } else {
        setScrollTier(0);
      }

      if (!isCompactHeaderViewport || isMenuOpen || y <= 20) {
        setIsHeaderHidden(false);
      } else if (delta > SCROLL_DIRECTION_THRESHOLD) {
        setIsHeaderHidden(true);
      } else if (delta < -SCROLL_DIRECTION_THRESHOLD) {
        setIsHeaderHidden(false);
      }

      lastHeaderScrollYRef.current = y;
      if (isCompactHeaderViewport) revealAfterScrollPause();
    };

    lastHeaderScrollYRef.current = Math.max(0, window.scrollY || window.pageYOffset || 0);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.clearTimeout(headerIdleTimerRef.current);
    };
  }, [isCompactHeaderViewport, isMenuOpen]);

  useEffect(() => {
    if (isMenuOpen) setIsHeaderHidden(false);
  }, [isMenuOpen]);

  const headerToneClass = isCompactHeaderViewport
    ? scrollTier === 2
      ? 'bg-gradient-to-b from-slate-950/90 via-slate-950/40 to-transparent'
      : scrollTier === 1
        ? 'bg-gradient-to-b from-slate-950/70 via-slate-950/35 to-transparent'
        : 'bg-transparent'
    : scrollTier === 2
      ? 'bg-gradient-to-b from-slate-900/90 to-slate-950/88 backdrop-blur-xl border-b border-white/15 shadow-[0_14px_36px_rgba(2,6,23,0.5),inset_0_1px_0_rgba(255,255,255,0.08)]'
      : scrollTier === 1
        ? 'bg-gradient-to-b from-slate-900/72 to-slate-950/68 backdrop-blur-lg border-b border-white/10 shadow-[0_10px_26px_rgba(2,6,23,0.38),inset_0_1px_0_rgba(255,255,255,0.06)]'
        : 'bg-transparent';

  const indexSurfaceClass =
    isCompactHeaderViewport && scrollTier > 0
      ? 'border border-transparent bg-transparent'
      : 'border border-transparent bg-transparent';

  useEffect(() => {
    if (!isMenuOpen) return undefined;
    const handleClickAway = (event) => {
      if (event.target?.closest?.('[data-site-index-root]')) {
        return;
      }
      setIsMenuOpen(false);
    };
    window.addEventListener('pointerdown', handleClickAway);
    return () => window.removeEventListener('pointerdown', handleClickAway);
  }, [isMenuOpen]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleOpenFromToast = () => setShowLoginOverlay(true);
    window.addEventListener('open-login-modal', handleOpenFromToast);
    return () => window.removeEventListener('open-login-modal', handleOpenFromToast);
  }, []);

  const menuItems = [
    { name: 'El proscenio', href: '#hero' },
    ...(showTerceraLlamadaNav ? [{ name: 'Primer acto', href: '#bienvenida-creador' }] : []),
    ...(showTransmediaNav ? [{ name: 'Segundo acto', href: '#transmedia' }] : []),
    ...(showAllianceNav ? [{ name: 'Alianza', href: '#apoya' }] : []),
    ...(showIntermedioNav ? [{ name: 'El camerino', href: '#blog-contribuye' }] : []),
    ...(showPerspectivasNav ? [{ name: 'Tercer acto', href: '#provoca' }] : []),
    ...(showIntermedioNav ? [{ name: 'Bajar el telón', href: '#next-show' }] : []),
    ...(showObraDestacadaNav ? [{ name: 'El origen', href: '#about' }] : []),
    ...(showObraDestacadaNav ? [{ name: 'Créditos', href: '#team' }] : []),
    ...(showObraDestacadaNav ? [{ name: 'Galería fractal', href: '#instagram' }] : []),
    ...(showBeforeLeavingNav ? [{ name: 'La salida', href: '#conoce-sistema' }] : []),
    { name: 'Contacto', href: '#contact' },
  ];
  // Un programa de mano anuncia la función completa, incluidos los actos que
  // todavía no ocurren. Antes, las estaciones no disponibles simplemente no se
  // dibujaban, así que al activar la escena el programa prometía un intermedio
  // sin nada en medio y un acto final sin acto previo (Carlos, 9 sep 2026).
  // Ahora se listan siempre; las que aún no están abiertas van bloqueadas, y
  // una estación bloqueada no despliega sus sub-secciones.
  const station = (isOpen, item) => (
    isOpen ? item : { ...item, locked: true, secondary: undefined }
  );

  // 23 nov 2026 (Carlos): «El proscenio», «El intermedio», «Tercer acto» (la
  // cuenta pareja; antes «Acto final») y «Bajar el telón» con #ElComienzo
  // (antes «El aplauso»): el final de la obra es el comienzo del universo.
  // Nombres de las estaciones (Carlos, 9 nov 2026): «Proscenio» en vez de «Primera
  // fila», porque la persona deja la butaca y pasa al borde del escenario; «Primer
  // acto» en vez de «Tercera llamada», porque la llamada es la voz que se oye dentro
  // de la escena («Tercera llamada, tercera... ¿Comenzamos?»), no el nombre del lugar.
  const mobileMenuItems = [
    { name: 'El proscenio', href: '#hero', description: '#AnteLaDuda' },
    station(showTerceraLlamadaNav, {
      name: 'Primer acto',
      href: '#bienvenida-creador',
      description: '#Comenzamos?',
    }),
    station(showTransmediaNav, {
      name: 'Segundo acto',
      href: '#transmedia',
      description: '#LaObraTomaForma',
      // Con el carril de las vitrinas, sin el índice de las nueve formas
      // (Carlos, 24 nov 2026): «Segundo acto» lleva al botón y ya.
      secondary: enCarril ? undefined : TRANSMEDIA_SECONDARY_ITEMS,
    }),
    // «El camerino» con #UnaPausa (Carlos, 11 dic 2026): la estación deja de
    // llamarse «El intermedio». «Entre bambalinas» queda solo para los tres
    // días de cada forma (D-42): una palabra por cosa.
    station(showIntermedioNav, {
      name: 'El camerino',
      href: '#blog-contribuye',
      description: '#UnaPausa',
      ...(showCuradoriaNav
        ? {
            secondary: [
              { label: 'Entra al Camerino', href: '#dialogo-critico', action: 'show-buscador' },
              { label: 'Curaduría Reflexiva', href: '#dialogo-critico?focus=curaduria' },
              { label: 'Expansiones Narrativas', href: '#dialogo-critico?focus=expansiones' },
              { label: 'Procesos Creativos', href: '#dialogo-critico?focus=backstage' },
            ],
          }
        : {}),
    }),
    station(showPerspectivasNav, {
      name: 'Tercer acto',
      href: '#provoca',
      description: '#LaRéplica',
    }),
    station(showIntermedioNav, {
      name: 'Bajar el telón',
      href: '#next-show',
      description: '#ElComienzo',
      ...(showObraDestacadaNav
        ? {
            secondary: [
              { label: 'El origen', href: '#about' },
              { label: 'Créditos del estreno escénico', href: '#team' },
              { label: 'Galería fractal', href: '#instagram' },
            ],
          }
        : {}),
    }),
    // "Antes de irte" no es una estación de la función, es un apéndice: se
    // mantiene condicional en vez de aparecer bloqueado para todos.
    ...(showBeforeLeavingNav
      ? [{ name: 'La salida', href: '#conoce-sistema', description: '#AntesDeIrte' }]
      : []),
    { name: 'Contacto', href: '#contact', description: '#CuriosidadGatuna' },
  ];

  const activeSectionHref = useActiveSectionHref(mobileMenuItems.map((item) => item.href));

  const handleNavClick = useCallback((href) => {
    setIsMenuOpen(false);
    if (typeof href !== 'string' || !href) return;
    // Proscenio lleva hasta arriba del todo, no al borde del hero bajo la
    // cabecera: el hero empieza unos píxeles más abajo que ella, y como la
    // cabina es fija la orbe quedaba 16 px arriba de la esfera al volver
    // (Carlos, 23 nov 2026).
    if (href === '#hero') {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      return;
    }
    const revealFractalGallery = () => {
      window.dispatchEvent(new CustomEvent('gatoencerrado:reveal-fractal-gallery'));
    };
    if (href.startsWith('#') && href.includes('?')) {
      const [hashAnchor] = href.split('?');
      const isEditorialFocusLink = hashAnchor === '#dialogo-critico'
        && new URLSearchParams(href.split('?')[1] || '').has('focus');
      navigate(
        {
          pathname: location.pathname,
          search: location.search,
          hash: href,
        },
        { replace: false }
      );
      // Las líneas editoriales necesitan esperar a que Blog actualice sus
      // artículos. Blog es el único dueño de ese desplazamiento para evitar
      // que el menú y el ancla global compitan en móvil.
      if (!isEditorialFocusLink) {
        const anchorEl = document.querySelector(hashAnchor);
        if (anchorEl) {
          anchorEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
      return;
    }
    // Contacto y Créditos están escondidos hasta que se abren (el recorrido
    // corto, 23 nov 2026): si aún no existen, el Programa de mano los abre y
    // baja a ellos cuando ya están montados.
    if (href === '#contact') {
      abrirContacto();
      return;
    }
    // La Réplica llega siempre a la misma altura (1 dic 2026).
    if (href === '#provoca' && irALaReplica()) return;
    const element = document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (href === '#team') {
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
      return;
    }
    if (href === '#instagram') {
      revealFractalGallery();
    }
  }, [location.pathname, location.search, navigate, prefersReducedMotion]);

  const handleOpenSupportHub = useCallback(() => {
    if (!user) return;
    setIsMenuOpen(false);
    activateSceneAfterGatDismiss('gat-hub-merch');
    navigate('/portal-encuentros', {
      state: createPortalLaunchState(location, 'header-encuentros'),
    });
  }, [location, navigate, user, activateSceneAfterGatDismiss]);

  const handleToggleIndex = useCallback(() => {
    if (shouldGateIndexUntilHeroReveal) return;
    setIsGatInfoOpen(false);
    setHasOpenedIndexOnce(true);
    if (esBarraDeEscritorio) {
      setIsBarraAbierta((prev) => !prev);
      return;
    }
    setIsMenuOpen((prev) => !prev);
  }, [shouldGateIndexUntilHeroReveal, esBarraDeEscritorio]);

  const acknowledgeGatRevealPulse = useCallback((source = 'header-chip') => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent(GATOKENS_REVEAL_ACK_EVENT, {
        detail: { source },
      })
    );
  }, []);

  const handleGatChipClick = useCallback(() => {
    if (isGatLinktreeOpen) {
      // El chip visible sobre el HUB es su tirador: cerrar desde ahí también
      // cruza el umbral narrativo. Así no aparece una fase intermedia que
      // obligue a volver a pulsar el #3D para desbloquear el sitio.
      activateSceneAfterGatDismiss('gat-chip-close-hub');
      return;
    }

    if (gatRevealPulse) {
      acknowledgeGatRevealPulse('header-chip');
    }

    setIsMenuOpen(false);

    // Para quien ya califica para el HUB completo (isGatLinktreeAudience),
    // el chip siempre debe llevar ahí directo, con su transición de pantalla
    // completa — antes, si el HUB ya se había cerrado una vez en la sesión,
    // el chip caía al mini-tooltip en su lugar, dando una experiencia
    // inconsistente del mismo botón. El mini-tooltip queda solo para quien
    // no califica (0 GAT: "conserva intacto el ritual de entrada").
    if (isGatLinktreeAudience) {
      setIsGatLinktreeOpen(true);
      return;
    }

    setIsGatInfoOpen((prev) => !prev);
  }, [
    acknowledgeGatRevealPulse,
    activateSceneAfterGatDismiss,
    gatRevealPulse,
    isGatLinktreeAudience,
    isGatLinktreeOpen,
  ]);

  const isGatChipPulsing = Boolean(gatRevealPulse);
  const shouldAnimateGatChipReveal =
    isGatChipPulsing && !isGatLinktreeOpen && !isGatInfoOpen;
  // El chip (y el HUB) solo existen para quien ya calificó como
  // isGatLinktreeAudience (progreso real de L3 + user/PWA) — mismo criterio
  // en los dos lugares, para no tener dos reglas distintas de "cuándo
  // aparece esto" flotando en el archivo.
  const shouldShowGatChip = Boolean(
    !shouldGateIndexUntilHeroReveal && (isGatLinktreeOpen || (showGatChip && isGatLinktreeAudience))
  );
  const gatChipPulseAnimate = prefersReducedMotion
    ? { opacity: 1, scale: 1 }
    : {
        opacity: 1,
        scale: [1, 1.08, 1],
        boxShadow: [
          '0 0 18px rgba(34,211,238,0.14)',
          '0 0 34px rgba(251,191,36,0.44)',
          '0 0 18px rgba(34,211,238,0.14)',
        ],
      };
  const gatChipPulseTransition = prefersReducedMotion
    ? { duration: 0.2, ease: 'easeOut' }
    : { duration: 1.25, ease: 'easeInOut', repeat: Infinity };
  const gatCoinPulseAnimate = prefersReducedMotion
    ? { scale: 1 }
    : {
        scale: [1, 1.18, 1],
        filter: [
          'drop-shadow(0 0 6px rgba(251,191,36,0.28))',
          'drop-shadow(0 0 12px rgba(251,191,36,0.7))',
          'drop-shadow(0 0 6px rgba(251,191,36,0.28))',
        ],
      };

  useEffect(() => {
    if (!shouldShowGatChip && isGatInfoOpen) {
      setIsGatInfoOpen(false);
    }
  }, [isGatInfoOpen, shouldShowGatChip]);

  useEffect(() => {
    if (gatBalance <= 0 && gatRevealPulse) {
      setGatRevealPulse(null);
    }
  }, [gatBalance, gatRevealPulse]);

  // Bandeja del tooltip de GATokens: nace debajo del chip y permanece anclada
  // al header. En móvil ocupa casi todo el ancho; en desktop conserva un ancho
  // compacto alineado con el borde derecho del chip.
  const calcGatInfoPosition = useCallback(() => {
    if (!gatChipRootRef.current || typeof window === 'undefined') return;
    const rect = gatChipRootRef.current.getBoundingClientRect();
    const isMobileViewport = window.innerWidth < 640;
    const viewportGutter = isMobileViewport ? 12 : 24;
    const visualViewportHeight = window.visualViewport?.height ?? window.innerHeight;
    const visualViewportTop = window.visualViewport?.offsetTop ?? 0;
    const availableWidth = Math.max(window.innerWidth - viewportGutter * 2, 0);
    const panelW = isMobileViewport
      ? availableWidth
      : Math.min(440, availableWidth);
    const desiredRight = window.innerWidth - rect.right;
    const rightFromEdge = Math.min(
      Math.max(desiredRight, viewportGutter),
      Math.max(window.innerWidth - panelW - viewportGutter, viewportGutter)
    );

    setGatInfoPanelStyle({
      position: 'fixed',
      width: panelW,
      right: rightFromEdge,
      top: rect.bottom,
      bottom: 'auto',
      maxHeight: isMobileViewport
        ? Math.max(
            visualViewportHeight - (rect.bottom - visualViewportTop) - viewportGutter,
            240
          )
        : '60dvh',
      // Por encima del fondo glass del Header (z-50): así la bandeja conserva
      // el mismo punto de nacimiento tanto en el Hero negro como al hacer
      // scroll. Su borde superior sigue debajo del chip, por lo que los
      // controles del Header permanecen libres.
      zIndex: 60,
    });
  }, []);

  useLayoutEffect(() => {
    if (!isGatInfoOpen) return undefined;
    calcGatInfoPosition();
    window.addEventListener('resize', calcGatInfoPosition);
    document.addEventListener('scroll', calcGatInfoPosition, true);
    window.visualViewport?.addEventListener('resize', calcGatInfoPosition);
    window.visualViewport?.addEventListener('scroll', calcGatInfoPosition);
    return () => {
      window.removeEventListener('resize', calcGatInfoPosition);
      document.removeEventListener('scroll', calcGatInfoPosition, true);
      window.visualViewport?.removeEventListener('resize', calcGatInfoPosition);
      window.visualViewport?.removeEventListener('scroll', calcGatInfoPosition);
    };
  }, [isGatInfoOpen, calcGatInfoPosition]);

  // El contenido inline nace debajo del grid. En pantallas pequeñas puede
  // quedar correctamente renderizado pero fuera del recorte visible del
  // scroller, dando la impresión de que el tap no funcionó. Al expandirse,
  // lo acercamos suavemente sin mover el header ni la bandeja anclada.
  useLayoutEffect(() => {
    if (
      !isGatInfoOpen ||
      (!gatInlinePrompt && !showGatWhatsappInput && !isLinktreeSessionExpanded)
    ) {
      return undefined;
    }
    let secondFrame = null;
    const firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => {
        const scroller = gatInfoPanelRef.current?.querySelector(
          '[data-gat-mini-scroll="true"]'
        );
        const inlinePanels = gatInfoPanelRef.current?.querySelectorAll(
          '[data-gat-inline-panel="true"]'
        );
        const inlinePanel = inlinePanels?.[inlinePanels.length - 1];
        if (!scroller || !inlinePanel) return;
        const scrollerRect = scroller.getBoundingClientRect();
        const inlineRect = inlinePanel.getBoundingClientRect();
        const overflowBelow = inlineRect.bottom - scrollerRect.bottom;
        if (overflowBelow <= 0) return;
        scroller.scrollTo({
          top: scroller.scrollTop + overflowBelow + 12,
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
        });
      });
    });
    return () => {
      window.cancelAnimationFrame(firstFrame);
      if (secondFrame !== null) window.cancelAnimationFrame(secondFrame);
    };
  }, [
    gatInlinePrompt,
    isGatInfoOpen,
    isLinktreeSessionExpanded,
    prefersReducedMotion,
    showGatWhatsappInput,
  ]);

  // Al abrir el tooltip: ¿dónde conviene ir a gastar/seguir gastando los GAT?
  // Prioridad:
  // 1) el metadata.recommended del resonance:l3-reward más reciente (ya
  //    terminaste algo y el sistema sugiere el siguiente paso);
  // 2) si no hay L3 completado, el evento más reciente de CUALQUIER tipo que
  //    apunte a una vitrina — "sigues con crédito gastado/en curso ahí";
  // 3) si nunca hay historial, la recomendación de primera vez del Oráculo.
  useEffect(() => {
    // Antes solo corría si isGatInfoOpen/isGatLinktreeOpen ya estaban
    // abiertos — pero ahora hasCompletedRealProgress (el resultado de este
    // fetch) decide si el HUB y el chip EXISTEN siquiera (ver
    // isGatLinktreeAudience abajo), así que esperar a que algo ya visible se
    // abra es circular: nada se abriría nunca. Corre proactivo desde el
    // montaje; sigue re-corriendo cuando los paneles abren, para refrescar
    // si hubo progreso nuevo durante la sesión.
    let cancelled = false;
    setIsGatSpendRecommendationLoading(true);
    (async () => {
      const { events } = await fetchTransmediaCreditEvents(20);
      if (cancelled) return;
      const completedRecommendation = findLatestRecommendedPortal(events);
      const welcomeRecommendation =
        readBienvenidaRecommendedShowcase() ||
        readOraculoRecommendedShowcase();
      const recommendation =
        completedRecommendation ||
        findLatestSpendTarget(events) ||
        welcomeRecommendation;
      setGatSpendRecommendation(recommendation);
      setGatWelcomeRecommendation(welcomeRecommendation);
      setHasCompletedRealProgress(Boolean(completedRecommendation));
      writeHasCompletedRealProgress(Boolean(completedRecommendation));
      setIsGatSpendRecommendationLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [isGatInfoOpen, isGatLinktreeOpen]);

  // La recomendación inicial puede nacer después de montar el Header, al
  // terminar la bienvenida. Sólo refresca el indicador del Programa de mano.
  useEffect(() => {
    const refreshWelcomeRecommendation = () => {
      setGatWelcomeRecommendation(
        readBienvenidaRecommendedShowcase() || readOraculoRecommendedShowcase(),
      );
    };
    window.addEventListener('storage', refreshWelcomeRecommendation);
    window.addEventListener('gatoencerrado:tercera-llamada-completed', refreshWelcomeRecommendation);
    return () => {
      window.removeEventListener('storage', refreshWelcomeRecommendation);
      window.removeEventListener('gatoencerrado:tercera-llamada-completed', refreshWelcomeRecommendation);
    };
  }, []);

  useEffect(() => {
    if (!isGatInfoOpen) return undefined;
    const onPointerDown = (event) => {
      if (
        gatChipRootRef.current && !gatChipRootRef.current.contains(event.target) &&
        gatInfoPanelRef.current && !gatInfoPanelRef.current.contains(event.target)
      ) {
        setIsGatInfoOpen(false);
      }
    };
    const onEscape = (event) => {
      if (event.key === 'Escape') setIsGatInfoOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onEscape);
    };
  }, [isGatInfoOpen]);

  const openNarrativeContinuation = useCallback((recommendation) => {
    if (!recommendation?.showcaseId) return;
    activateSceneAfterGatDismiss('gat-hub-next-act');
    window.requestAnimationFrame(() => {
      window.dispatchEvent(
        new CustomEvent('gatoencerrado:open-narrative-continuation', {
          detail: {
            showcaseId: recommendation.showcaseId,
            source: recommendation.source,
            forma: recommendation.forma,
          },
        })
      );
    });
  }, [activateSceneAfterGatDismiss]);

  const handleRecommendationTile = useCallback(() => {
    if (!gatSpendRecommendation?.showcaseId) {
      setGatInlinePrompt({ kind: 'discover' });
      return;
    }
    if (gatSpendRecommendation.kind === 'next-act') {
      if (!user) {
        setGatInlinePrompt({
          kind: 'next-act',
          recommendation: gatSpendRecommendation,
        });
        return;
      }
      openNarrativeContinuation(gatSpendRecommendation);
      return;
    }
    activateSceneAfterGatDismiss('gat-hub-resume');
    handleNavClick(
      `#transmedia?focus=${gatSpendRecommendation.showcaseId}&source=gat-recommendation`
    );
  }, [
    activateSceneAfterGatDismiss,
    gatSpendRecommendation,
    handleNavClick,
    openNarrativeContinuation,
    user,
  ]);

  const handleContinueNextActWithLogin = useCallback(() => {
    const recommendation = gatInlinePrompt?.recommendation;
    if (!recommendation?.showcaseId) return;
    writePendingContinuation({
      source: recommendation.source || 'l3-next-act',
      showcaseId: recommendation.showcaseId,
      forma: recommendation.forma,
      presentation: 'narrative-video',
    });
    activateSceneAfterGatDismiss('gat-hub-continue-next-act-login', { allowHubReopen: true });
    setShowLoginOverlay(true);
  }, [activateSceneAfterGatDismiss, gatInlinePrompt]);

  const handleOpenMiniverseExplorer = useCallback(() => {
    activateSceneAfterGatDismiss('gat-hub-explore-miniverses');
    window.dispatchEvent(new CustomEvent('gatoencerrado:request-transmedia-unlock'));
    const openExplorer = () => {
      window.dispatchEvent(
        new CustomEvent('gatoencerrado:open-miniverse-list', {
          detail: {
            tabId: 'escaparate',
            contextLabel: 'Explora los miniversos',
          },
        })
      );
    };
    // El primer evento cubre Transmedia ya montado; los siguientes cubren
    // Suspense y el montaje diferido después del desbloqueo anónimo.
    [120, 320, 700, 1200].forEach((delay) => {
      window.setTimeout(openExplorer, delay);
    });
  }, [activateSceneAfterGatDismiss]);

  const handleOpenAllianceFromGatHub = useCallback(() => {
    writeMiniverseInlineOpenToSession();
    activateSceneAfterGatDismiss('gat-hub-backstage-alliance');
    window.dispatchEvent(new CustomEvent('gatoencerrado:reveal-before-leaving'));
    window.dispatchEvent(new CustomEvent('gatoencerrado:request-transmedia-unlock'));

    let attempts = 0;
    const maxAttempts = 40;
    const scrollWhenReady = () => {
      attempts += 1;
      const alliance = document.getElementById('apoya');
      if (alliance) {
        alliance.scrollIntoView({ behavior: 'smooth', block: 'start' });
        window.clearInterval(timerId);
        return;
      }
      if (attempts >= maxAttempts) window.clearInterval(timerId);
    };
    const timerId = window.setInterval(scrollWhenReady, 100);
    scrollWhenReady();
  }, [activateSceneAfterGatDismiss]);

  // Contenido compartido por el tooltip (clic en el chip) y el HUB (se abre
  // solo para autenticados/PWA) — mismos accesos, mismo estilo, para no
  // mantener dos diseños distintos de lo mismo.
  const gatTileConfigs = [
    !user
      ? { key: 'login', icon: LogIn, label: 'Iniciar sesión', onClick: handleOpenLoginFromGatTooltip, tone: 'neutral' }
      : null,
    {
      key: 'recommendation',
      icon: Orbit,
      label: 'Gastar energía',
      onClick: handleRecommendationTile,
      tone: 'violet',
    },
    {
      // Siempre visible (antes: hasCompletedRealProgress ? {...} : null) —
      // eso era justo la tile que aparecía/desaparecía mientras el fetch de
      // progreso seguía en curso. Ahora el gate vive en el onClick: si aún
      // no aplica, muestra el prompt inline "holografico" en vez de navegar
      // (mismo patrón que 'discover'/'backstage' más abajo) — seis tiles
      // desde el primer render, sin salto de layout.
      key: 'holografico',
      icon: BookOpen,
      label: 'Memoria holográfica',
      onClick: handleOpenHolograficoFromGatTooltip,
      tone: 'amber',
    },
    user
      ? { key: 'merch', icon: Coffee, label: 'Café, charla y merch', onClick: handleOpenSupportHub, tone: 'amber' }
      : null,
    user
      ? {
          key: 'session',
          icon: UserCircle2,
          label: greetingLabel,
          statusDotClass,
          onClick: () => setIsLinktreeSessionExpanded((prev) => !prev),
          tone: 'cyan',
        }
      : null,
    hasCompletedRealProgress && !gatWhatsappDone
      ? {
          key: 'whatsapp',
          icon: MessageCircle,
          label: 'Recibir avisos',
          onClick: () => setShowGatWhatsappInput((prev) => !prev),
          tone: 'green',
        }
      : null,
    {
      key: 'backstage',
      icon: DoorOpen,
      label: 'Ir tras bambalinas',
      onClick: handleOpenBackstage,
      tone: 'violet',
    },
  ].filter(Boolean);
  const gatTileRows = Array.from(
    { length: Math.ceil(gatTileConfigs.length / 2) },
    (_, rowIndex) => gatTileConfigs.slice(rowIndex * 2, rowIndex * 2 + 2)
  );
  const gatHubTileConfigs = [
    {
      key: 'first-row',
      icon: Armchair,
      label: 'Proscenio',
      onClick: enterFirstRow,
      tone: 'neutral',
    },
    ...gatTileConfigs,
  ];
  const gatHubTileRows = Array.from(
    { length: Math.ceil(gatHubTileConfigs.length / 2) },
    (_, rowIndex) => gatHubTileConfigs.slice(rowIndex * 2, rowIndex * 2 + 2)
  );

  useLayoutEffect(() => {
    if (!isGatLinktreeOpen || typeof document === 'undefined') {
      setGatOrbitLayer({ clip: null, points: [] });
      return undefined;
    }

    let scroller = null;
    let resizeObserver = null;
    let introFrameId = null;
    let setupFrameId = null;
    const introStartedAt = performance.now();

    const measureOrbitLayer = () => {
      const controlsLayer = document.querySelector('[data-gat-hub-controls="true"]');
      const nextScroller = controlsLayer?.querySelector('[data-gat-hub-scroll]');
      const rowElements = controlsLayer
        ? Array.from(controlsLayer.querySelectorAll('[data-gat-orbit-row]'))
        : [];

      if (!nextScroller || rowElements.length === 0) return;

      const clipRect = nextScroller.getBoundingClientRect();
      const nextLayer = {
        clip: {
          left: clipRect.left,
          top: clipRect.top,
          width: clipRect.width,
          height: clipRect.height,
        },
        points: rowElements.map((rowElement, rowIndex) => {
          const rowRect = rowElement.getBoundingClientRect();
          return {
            id: rowElement.dataset.gatOrbitRow || String(rowIndex),
            x: rowRect.left + rowRect.width / 2 - clipRect.left,
            y: rowRect.top + rowRect.height / 2 - clipRect.top,
            delay: rowIndex * -1.2,
          };
        }),
      };

      setGatOrbitLayer(nextLayer);
    };

    const followOpeningMotion = (timestamp) => {
      measureOrbitLayer();
      if (timestamp - introStartedAt < 420) {
        introFrameId = window.requestAnimationFrame(followOpeningMotion);
      }
    };

    setupFrameId = window.requestAnimationFrame(() => {
      const controlsLayer = document.querySelector('[data-gat-hub-controls="true"]');
      const panel = controlsLayer?.querySelector('[data-gat-hub-panel]');
      scroller = controlsLayer?.querySelector('[data-gat-hub-scroll]') || null;
      const rowElements = controlsLayer
        ? Array.from(controlsLayer.querySelectorAll('[data-gat-orbit-row]'))
        : [];

      if (typeof ResizeObserver !== 'undefined' && controlsLayer && scroller) {
        resizeObserver = new ResizeObserver(measureOrbitLayer);
        resizeObserver.observe(controlsLayer);
        if (panel) resizeObserver.observe(panel);
        resizeObserver.observe(scroller);
        rowElements.forEach((rowElement) => resizeObserver.observe(rowElement));
      }

      scroller?.addEventListener('scroll', measureOrbitLayer, { passive: true });
      window.addEventListener('resize', measureOrbitLayer);
      introFrameId = window.requestAnimationFrame(followOpeningMotion);
    });

    return () => {
      if (setupFrameId !== null) window.cancelAnimationFrame(setupFrameId);
      if (introFrameId !== null) window.cancelAnimationFrame(introFrameId);
      resizeObserver?.disconnect();
      scroller?.removeEventListener('scroll', measureOrbitLayer);
      window.removeEventListener('resize', measureOrbitLayer);
    };
  }, [
    gatHubTileRows.length,
    gatInlinePrompt,
    isGatLinktreeOpen,
    isLinktreeSessionExpanded,
    showGatWhatsappInput,
  ]);

  const renderGatAccessGridContent = (tileRows) => (
    <>
      <div className="relative mx-auto flex w-full max-w-[22rem] flex-col gap-4">
        {tileRows.map((row, rowIndex) => (
          <div
            key={`gat-row-${rowIndex}`}
            className="relative grid grid-cols-2 items-start gap-x-5"
            data-gat-orbit-row={rowIndex}
          >
            {row.map((tile) => (
              <GatLinktreeTile key={tile.key} {...tile} />
            ))}
            {row.length === 1 ? (
              <span
                aria-hidden="true"
                className="pointer-events-none"
              />
            ) : null}
          </div>
        ))}
      </div>

      {isLinktreeSessionExpanded && user ? (
        <div
          data-gat-inline-panel="true"
          className="mx-auto mt-3 w-full max-w-[21rem] rounded-xl border border-white/10 bg-black/25 p-3 text-center text-slate-100"
        >
          <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Sesión activa</p>
          <p className="mt-1 break-all text-xs text-slate-200/90">{user?.email || 'correo no disponible'}</p>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-2 w-full rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-white/5"
          >
            Cerrar sesión
          </button>
        </div>
      ) : null}

      {showGatWhatsappInput && !gatWhatsappDone ? (
        <div
          data-gat-inline-panel="true"
          className="mx-auto mt-3 w-full max-w-[21rem] space-y-1.5 rounded-xl border border-white/10 bg-black/25 p-3"
        >
          <p className="text-center text-[0.7rem] text-slate-400">¿A qué número te avisamos?</p>
          <div className="flex gap-1.5">
            <input
              type="tel"
              value={gatWhatsappPhone}
              onChange={(e) => setGatWhatsappPhone(e.target.value)}
              placeholder="+52 55 0000 0000"
              disabled={gatWhatsappSubmitting}
              className="min-w-0 flex-1 rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-white/40"
            />
            <button
              type="button"
              onClick={handleSubmitGatWhatsapp}
              disabled={gatWhatsappSubmitting || gatWhatsappPhone.trim().length < 8}
              className="shrink-0 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-100 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {gatWhatsappSubmitting ? '…' : 'Enviar'}
            </button>
          </div>
        </div>
      ) : null}

      {gatInlinePrompt?.kind === 'next-act' ? (
        <div
          data-gat-inline-panel="true"
          className="mx-auto mt-3 w-full max-w-[21rem] rounded-xl border border-violet-300/20 bg-violet-300/[0.055] p-3 text-center"
          role="status"
        >
          <p className="font-display text-sm text-slate-100">
            Tu siguiente acto ya está elegido
          </p>
          <p className="mx-auto mt-1.5 max-w-[18rem] text-[0.7rem] leading-relaxed text-slate-400">
            Esta forma apareció al completar tu recorrido anterior. Inicia sesión para conservarla y continuar con la función.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setGatInlinePrompt(null)}
              className="flex-1 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-400 transition hover:bg-white/5 hover:text-slate-200"
            >
              Ahora no
            </button>
            <button
              type="button"
              onClick={handleContinueNextActWithLogin}
              className="flex-1 rounded-lg border border-violet-300/30 bg-violet-300/10 px-3 py-2 text-xs font-semibold text-violet-100 transition hover:bg-violet-300/15"
            >
              Iniciar sesión
            </button>
          </div>
        </div>
      ) : null}

      {gatInlinePrompt?.kind === 'discover' ? (
        <div
          data-gat-inline-panel="true"
          className="mx-auto mt-3 w-full max-w-[21rem] rounded-xl border border-white/10 bg-black/25 p-3 text-center"
          role="status"
        >
          <p className="font-display text-sm text-slate-100">Explora las formas de la obra</p>
          <p className="mx-auto mt-1.5 max-w-[18rem] text-[0.7rem] leading-relaxed text-slate-400">
            No necesitas conocer niveles ni instrucciones previas. Entra a los miniversos y el universo irá encontrando tu siguiente acto.
          </p>
          <button
            type="button"
            onClick={handleOpenMiniverseExplorer}
            className="mt-3 w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-100 transition hover:bg-white/10"
          >
            Abrir Explora
          </button>
        </div>
      ) : null}

      {gatInlinePrompt?.kind === 'holografico' ? (
        <div
          data-gat-inline-panel="true"
          className="mx-auto mt-3 w-full max-w-[21rem] rounded-xl border border-amber-300/20 bg-amber-300/[0.055] p-3 text-center"
          role="status"
        >
          <p className="font-display text-sm text-slate-100">
            El cuaderno todavía está en blanco
          </p>
          <p className="mx-auto mt-1.5 max-w-[18rem] text-[0.7rem] leading-relaxed text-slate-400">
            Se llena solo cuando completas un miniverso. Gasta tu energía en uno y el cuaderno empezará a tener algo que mostrar.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setGatInlinePrompt(null)}
              className="flex-1 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-400 transition hover:bg-white/5 hover:text-slate-200"
            >
              Ahora no
            </button>
            <button
              type="button"
              onClick={handleRecommendationTile}
              className="flex-1 rounded-lg border border-amber-300/30 bg-amber-300/10 px-3 py-2 text-xs font-semibold text-amber-100 transition hover:bg-amber-300/15"
            >
              Gastar energía
            </button>
          </div>
        </div>
      ) : null}

      {gatInlinePrompt?.kind === 'backstage' ? (
        <div
          data-gat-inline-panel="true"
          className="mx-auto mt-3 w-full max-w-[21rem] rounded-xl border border-violet-300/20 bg-violet-300/[0.055] p-3 text-center"
          role="status"
        >
          <p className="font-display text-sm text-slate-100">
            El Backstage necesita una huella
          </p>
          <p className="mx-auto mt-1.5 max-w-[18rem] text-[0.7rem] leading-relaxed text-slate-400">
            Conoce la alianza que sostiene esta parte de la obra y descubre cómo dejar la tuya.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => setGatInlinePrompt(null)}
              className="flex-1 rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-400 transition hover:bg-white/5 hover:text-slate-200"
            >
              Ahora no
            </button>
            <button
              type="button"
              onClick={handleOpenAllianceFromGatHub}
              className="flex-1 rounded-lg border border-violet-300/30 bg-violet-300/10 px-3 py-2 text-xs font-semibold text-violet-100 transition hover:bg-violet-300/15"
            >
              Ver la alianza
            </button>
          </div>
        </div>
      ) : null}
    </>
  );

  return (
    <>
      <motion.header
        initial={{ y: -100 }}
        animate={{ y: isCompactHeaderViewport && isHeaderHidden && !isMenuOpen ? '-100%' : 0 }}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : {
                duration: isHeaderHidden ? 0.28 : 0.55,
                ease: isHeaderHidden ? [0.22, 1, 0.36, 1] : [0.4, 0, 0.2, 1],
              }
        }
        className={`fixed left-0 right-0 top-0 transition-colors duration-500 ${
          isGatLinktreeOpen
            ? 'pointer-events-none z-[100]'
            : shouldAnimateGatChipReveal
              ? 'pointer-events-none z-[650]'
              : 'z-50'
        } ${headerToneClass}`}
      >
        <nav
          className="container mx-auto px-6 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] max-[375px]:px-4"
          data-site-index-root
        >
          <div className="relative flex items-center justify-between">
          {/* El Programa de mano en la barra de escritorio, al centro y sin
              rótulo (Carlos, 23 nov 2026: «que aparezca cinematográficamente y
              bien centrado»): las estaciones entran una tras otra, de borrosas
              a nítidas, y se van en orden inverso al plegarlas con el [#]. */}
          <AnimatePresence>
            {esBarraDeEscritorio && isBarraAbierta && !isGatLinktreeOpen ? (
              <motion.div
                key="programa-de-mano-barra"
                id="programa-de-mano-barra"
                role="navigation"
                aria-label="Programa de mano"
                initial="oculto"
                animate="visible"
                exit="oculto"
                variants={{
                  visible: { transition: { staggerChildren: prefersReducedMotion ? 0 : 0.07 } },
                  oculto: { transition: { staggerChildren: prefersReducedMotion ? 0 : 0.04, staggerDirection: -1 } },
                }}
                className="programa-de-mano-barra programa-de-mano-barra--con-sesion"
              >
                {mobileMenuItems
                  // Con sesión, Contacto deja la fila: su lugar en la orilla
                  // derecha es la caja «Bajo el foco» (Carlos, 23 nov 2026).
                  .filter((item) => !(user && item.href === '#contact'))
                  .map((item) => {
                  const isHere = activeSectionHref === item.href;
                  const entrada = {
                    oculto: prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -4, filter: 'blur(6px)' },
                    visible: {
                      opacity: 1,
                      y: 0,
                      filter: 'blur(0px)',
                      transition: { duration: prefersReducedMotion ? 0.1 : 0.55, ease: [0.22, 1, 0.36, 1] },
                    },
                  };
                  return item.locked ? (
                    <motion.span
                      key={item.href}
                      variants={entrada}
                      aria-disabled="true"
                      className="relative inline-flex items-center gap-1.5 font-display text-[1.02rem] leading-tight text-slate-100/45"
                    >
                      {item.name}
                      <Lock size={12} className="text-slate-400/45" aria-label="Todavía no disponible" />
                    </motion.span>
                  ) : (
                    <motion.button
                      key={item.href}
                      variants={entrada}
                      type="button"
                      onClick={() => handleNavClick(item.href)}
                      aria-current={isHere ? 'location' : undefined}
                      className={`relative font-display text-[1.02rem] leading-tight transition-colors hover:text-white ${isHere ? 'text-white' : 'text-slate-100/80'}`}
                    >
                      {item.name}
                      {isHere && item.description ? (
                        <span className="pointer-events-none absolute left-1/2 top-full mt-1 -translate-x-1/2 whitespace-nowrap font-sans text-[10px] uppercase tracking-[0.2em] text-slate-400/85">
                          {item.description}
                        </span>
                      ) : null}
                    </motion.button>
                  );
                })}
              </motion.div>
            ) : null}
          </AnimatePresence>
          {/* Con sesión, la orilla derecha de la barra lleva el saludo,
              en espejo del [#] (Carlos, 23 nov 2026): el foquito, el saludo y,
              al tocarla, el correo y «Cerrar sesión», como en el Programa de
              mano del teléfono (MobileMenuOverlay). */}
          <AnimatePresence>
            {esBarraDeEscritorio && isBarraAbierta && !isGatLinktreeOpen && user ? (
              <motion.div
                key="programa-de-mano-sesion"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, filter: 'blur(6px)' }}
                animate={{ opacity: 1, filter: 'blur(0px)', transition: { duration: prefersReducedMotion ? 0.1 : 0.55, delay: prefersReducedMotion ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] } }}
                exit={{ opacity: 0, filter: 'blur(6px)', transition: { duration: 0.25 } }}
                ref={cajaDeSesionRef}
                className="absolute right-0 top-1/2 z-10 -translate-y-1/2"
              >
                <button
                  type="button"
                  onClick={() => (isSesionDeBarraAbierta ? apagarPanelDeSesion() : setIsSesionDeBarraAbierta(true))}
                  aria-expanded={isSesionDeBarraAbierta}
                  className="pantallita-de-la-cabina flex items-center gap-2 rounded-md border px-3 py-1.5 font-display text-[1.02rem] leading-tight text-slate-50/95 transition-colors"
                >
                  <span className="h-2 w-2 shrink-0 rounded-full bg-teal-300 shadow-[0_0_8px_rgba(94,234,212,0.65)]" aria-hidden="true" />
                  {saludoDeBarra}
                </button>
                {isSesionDeBarraAbierta ? (
                    <div
                      ref={encenderPanelDeSesion}
                      className="pantallita-de-la-cabina pantallita-de-la-cabina--panel absolute right-0 top-full mt-2 flex min-w-full flex-col items-start gap-2 rounded-xl border px-4 py-3 backdrop-blur-md"
                    >
                      <p className="text-[10px] uppercase tracking-[0.3em] text-slate-300/80">Protagonista</p>
                      <FormasDelProtagonista variante="barra" className="my-0.5" />
                      {user?.email ? (
                        <p className="whitespace-nowrap text-[11px] text-slate-400/85">{user.email}</p>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => {
                          setIsSesionDeBarraAbierta(false);
                          handleLogout();
                        }}
                        className="text-xs text-slate-400 underline-offset-4 transition hover:text-slate-100 hover:underline focus-visible:text-slate-100 focus-visible:underline focus-visible:outline-none"
                      >
                        Cerrar sesión
                      </button>
                    </div>
                ) : null}
              </motion.div>
            ) : null}
            {/* Sin sesión, en el mismo lugar de la caja «Bajo el foco»:
                «Iniciar sesión», sin foquito (el punto esmeralda es solo
                sesión). Abre la ventana de siempre con la invitación. */}
            {esBarraDeEscritorio && isBarraAbierta && !isGatLinktreeOpen && !user ? (
              <motion.div
                key="programa-de-mano-entrar"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, filter: 'blur(6px)' }}
                animate={{ opacity: 1, filter: 'blur(0px)', transition: { duration: prefersReducedMotion ? 0.1 : 0.55, delay: prefersReducedMotion ? 0 : 0.5, ease: [0.22, 1, 0.36, 1] } }}
                exit={{ opacity: 0, filter: 'blur(6px)', transition: { duration: 0.25 } }}
                className="absolute right-0 top-1/2 z-10 -translate-y-1/2"
              >
                <button
                  type="button"
                  onClick={abrirLoginDesdeElPrograma}
                  className="pantallita-de-la-cabina flex items-center gap-2 rounded-md border px-3 py-1.5 font-display text-[1.02rem] leading-tight text-slate-50/95 transition-colors"
                  data-iniciar-sesion-programa
                >
                  <LogIn size={15} aria-hidden="true" className="shrink-0" />
                  Iniciar sesión
                </button>
              </motion.div>
            ) : null}
          </AnimatePresence>
            <div className="flex items-center gap-3 text-white">
              {!isGatLinktreeOpen ? (
              <motion.button
                id="header-index-hashtag"
                type="button"
                whileHover={{ scale: 1.05, textShadow: '0 0 8px rgba(233, 213, 255, 0.5)' }}
                className={`relative flex shrink-0 cursor-pointer items-center gap-3 p-1 transition ${indexSurfaceClass} ${
                  isMenuOpen ? 'drop-shadow-[0_0_14px_rgba(255,255,255,0.22)]' : ''
                }`}
                animate={{ opacity: shouldGateIndexUntilHeroReveal ? 0 : 1 }}
                transition={{ duration: 0.65, ease: 'easeOut' }}
                style={{
                  pointerEvents: shouldGateIndexUntilHeroReveal ? 'none' : 'auto',
                  visibility: shouldGateIndexUntilHeroReveal ? 'hidden' : 'visible',
                }}
                onClick={handleToggleIndex}
                aria-controls={esBarraDeEscritorio ? 'programa-de-mano-barra' : 'site-index-menu'}
                aria-expanded={esBarraDeEscritorio ? isBarraAbierta : isMenuOpen}
                aria-label={`${(esBarraDeEscritorio ? isBarraAbierta : isMenuOpen) ? 'Cerrar' : 'Abrir'} el Programa de mano${user ? ' · sesión iniciada' : ''}`}
                tabIndex={shouldGateIndexUntilHeroReveal ? -1 : 0}
              >
                <span
                  className={`header-hashtag-mark h-10 w-10 text-3xl sm:h-11 sm:w-11 sm:text-4xl transition-opacity duration-300 ${showIndexGuidePulse ? 'header-index-cue-pulse' : ''} ${esBarraDeEscritorio && isBarraAbierta ? 'opacity-40' : ''}`}
                  aria-hidden="true"
                >
                  [#]
                </span>
                {/* Foquito de sesión (Carlos, 4 nov 2026): el punto esmeralda
                    significa una sola cosa en todo el sitio, sesión encendida.
                    Sin sesión no hay punto; el [#] sigue siendo el botón.
                    Desde el 12 nov 2026 va al costado izquierdo, a media altura,
                    y no empuja al [#] (Carlos). */}
                {/* 13 nov 2026 (Carlos): turquesa, porque el esmeralda parecía un
                    indicador de hardware; y se apaga mientras el programa de
                    mano está abierto, que trae su propio foquito, para que no
                    haya dos a la vez. */}
                {/* Lo mismo con la barra de escritorio abierta: ahí el foquito
                    va en el saludo de la orilla derecha (Carlos, 23 nov 2026). */}
                {user && !isMenuOpen && !(esBarraDeEscritorio && isBarraAbierta) ? (
                  <span
                    className="pointer-events-none absolute -left-2.5 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-teal-300 shadow-[0_0_8px_rgba(94,234,212,0.65)]"
                    aria-hidden="true"
                  />
                ) : null}
              </motion.button>
              ) : null}
            </div>

            <div className="flex items-center gap-3">
              {/* Oculto por completo mientras isGatLinktreeOpen: dentro del HUB ya
                  estás en el Vestíbulo Sideral (y su saldo vive en el footer del
                  propio panel) — el chip aquí arriba era un botón redundante
                  flotando sobre su propio destino. Afuera, el chip pasa a ser
                  invitación de regreso ("← Vestíbulo Sideral"), no un indicador
                  de saldo. */}
              {shouldShowGatChip && !isGatLinktreeOpen ? (
                <motion.button
                  ref={gatChipRootRef}
                  type="button"
                  onClick={handleGatChipClick}
                  aria-controls={isGatLinktreeAudience ? 'gat-personal-hub' : 'gat-energy-info-panel'}
                  aria-expanded={isGatInfoOpen}
                  aria-label={
                    isGatLinktreeAudience
                      ? 'Ir al Vestíbulo Sideral'
                      : isGatInfoOpen
                        ? 'Cerrar información de energía'
                        : 'Abrir información de energía'
                  }
                  title={
                    isGatLinktreeAudience
                      ? 'Ir al Vestíbulo Sideral'
                      : isGatInfoOpen
                        ? 'Cerrar información de energía'
                        : 'Abrir información de energía'
                  }
                  className={`${shouldAnimateGatChipReveal ? 'pointer-events-none' : 'pointer-events-auto'} inline-flex items-center gap-1 whitespace-nowrap rounded-full border pl-2.5 pr-1 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.16em] backdrop-blur-sm transition-colors sm:gap-1.5 sm:pl-3 sm:pr-1.5 sm:text-[0.68rem] sm:tracking-[0.24em] ${
                    isGatInfoOpen
                        ? 'border-cyan-200/45 bg-cyan-300/[0.12] text-cyan-50 shadow-[0_0_24px_rgba(34,211,238,0.24)]'
                      : isGatChipPulsing
                        ? 'border-amber-300/45 bg-amber-500/15 text-amber-100 shadow-[0_0_22px_rgba(251,191,36,0.28)]'
                      : 'border-cyan-300/25 bg-cyan-400/10 text-cyan-100/90 shadow-[0_0_18px_rgba(34,211,238,0.14)]'
                  }`}
                  animate={shouldAnimateGatChipReveal ? gatChipPulseAnimate : { opacity: 1, scale: 1 }}
                  transition={
                    shouldAnimateGatChipReveal
                      ? gatChipPulseTransition
                      : { duration: 0.5, ease: 'easeOut' }
                  }
                >
                  {isGatLinktreeAudience ? (
                    <>
                      <ArrowLeft size={12} className="text-cyan-200" />
                      <span className="ml-0.5">Vestíbulo Sideral</span>
                    </>
                  ) : shouldAnimateGatChipReveal ? (
                    <>
                      <motion.img
                        src={GATOKEN_COIN_SRC}
                        alt=""
                        className="h-3.5 w-3.5"
                        animate={gatCoinPulseAnimate}
                        transition={gatChipPulseTransition}
                      />
                      <span className="ml-0.5">Energía</span>
                      <span className="tabular-nums text-white">{gatBalance.toLocaleString('es-MX')} GAT</span>
                      <span
                        aria-hidden="true"
                        className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full text-current/60 normal-case"
                      >
                        <Info size={11} />
                      </span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={12} className="text-cyan-200" />
                      <span className="ml-0.5">Energía</span>
                      <span className="tabular-nums text-white">{gatBalance.toLocaleString('es-MX')} GAT</span>
                      <span
                        aria-hidden="true"
                        className="ml-0.5 flex h-4 w-4 items-center justify-center rounded-full text-current/60 normal-case"
                      >
                        <Info size={11} />
                      </span>
                    </>
                  )}
                </motion.button>
              ) : null}
              {shouldShowGatChip && isGatInfoOpen && typeof document !== 'undefined' && createPortal(
                <>
                  <button
                    type="button"
                    aria-label="Cerrar información de GATokens"
                    onClick={() => setIsGatInfoOpen(false)}
                    className="hero-scene-glass-overlay fixed inset-0 z-30 cursor-default"
                  />
                  <motion.div
                    id="gat-energy-info-panel"
                    ref={gatInfoPanelRef}
                    style={gatInfoPanelStyle}
                    initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: prefersReducedMotion ? 0.12 : 0.24, ease: 'easeOut' }}
                    role="dialog"
                    aria-modal="false"
                    aria-label="Tu energía GAT"
                    className="hero-scene-glass-panel relative flex flex-col overflow-hidden rounded-b-[1.4rem] border-x border-b border-white/10"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-7 top-0 z-20 h-px w-20 bg-gradient-to-r from-transparent via-cyan-200/45 to-transparent"
                    />
                    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
                      {gatTrayStars.map((star) => (
                        <span
                          key={`gat-tray-star-${star.id}`}
                          className={`hero-star${star.twinkle ? ' hero-star--twinkle' : ''}`}
                          style={{
                            top: `${star.y}%`,
                            left: `${star.x}%`,
                            width: `${star.size}px`,
                            height: `${star.size}px`,
                            opacity: star.opacity,
                            '--star-glow': star.glow,
                            '--star-opacity': star.opacity,
                            '--twinkle-delay': `${star.twinkleDelay}s`,
                            '--twinkle-duration': `${star.twinkleDuration}s`,
                          }}
                        />
                      ))}
                    </div>
                    <div
                      data-gat-mini-scroll="true"
                      className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain"
                    >
                      <div className="border-b border-white/[0.075] px-5 pb-4 pt-5 text-center sm:px-6">
                        <p className="text-[0.62rem] font-semibold uppercase tracking-[0.34em] text-amber-300/90">
                          Tu energía
                        </p>
                        <p className="mx-auto mt-2 max-w-[18rem] text-[0.7rem] leading-relaxed text-slate-400">
                          Los GATokens son el valor que le ponemos a tu atención en #GatoEncerrado
                        </p>

                        {isGatSpendRecommendationLoading ? (
                          <p className="mt-2 text-[0.68rem] text-slate-500">Buscando dónde conviene gastarlos…</p>
                        ) : !gatSpendRecommendation ? (
                          <p className="mx-auto mt-2 max-w-[18rem] text-center text-[0.66rem] text-slate-500">
                            Representan la energía simbólica que este universo necesita para activar experiencias dentro de los miniversos.
                          </p>
                        ) : null}
                      </div>
                      <div className="w-full px-3 py-3 sm:px-4">
                        {renderGatAccessGridContent(gatTileRows)}
                      </div>
                    </div>
                    <div className="relative z-10 shrink-0 border-t border-white/[0.085] bg-white/[0.025] px-4 py-2.5">
                      <p className="text-center text-[0.66rem] uppercase tracking-[0.12em] text-slate-500">
                        Energía disponible:{' '}
                        <span className="font-semibold tracking-normal text-amber-300">
                          {gatBalance.toLocaleString('es-MX')} GAT
                        </span>
                      </p>
                    </div>
                  </motion.div>
                </>,
                document.body
              )}
            </div>
          </div>

          {isGatLinktreeOpen && isGatLinktreeAudience && typeof document !== 'undefined' && createPortal(
            <>
              <motion.aside
                id="gat-personal-hub"
                data-gat-hub-controls="true"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: prefersReducedMotion ? 0.12 : 0.28, ease: 'easeOut' }}
                className="fixed inset-0 z-[90] overflow-hidden overscroll-none bg-[#04020f]/92 backdrop-blur-xl px-3 py-[calc(env(safe-area-inset-top)+12px)] sm:flex sm:items-start sm:justify-center sm:px-6 sm:py-8"
                role="dialog"
                aria-modal="true"
                aria-label="Hub personal de GATokens"
              >
                {/* Antes vivía en una capa aparte detrás del panel (z-[5], el
                    panel z-[90] la tapaba por completo) — ahora es el primer
                    hijo DENTRO del panel: encima del fondo sólido (por eso ya
                    no hay bleed-through del contenido de la página), debajo
                    de las tarjetas por orden natural del DOM (sin necesitar
                    z-index propio). Así las estrellas quedan visibles todo el
                    tiempo, no solo en el instante antes de que el fondo
                    opaco termine de pintar. */}
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                  {gatOrbitLayer.clip ? (
                    <div
                      className="absolute overflow-hidden"
                      style={{
                        left: gatOrbitLayer.clip.left,
                        top: gatOrbitLayer.clip.top,
                        width: gatOrbitLayer.clip.width,
                        height: gatOrbitLayer.clip.height,
                      }}
                    >
                      {gatOrbitLayer.points.map((point) => (
                        <span
                          key={point.id}
                          className="absolute h-0 w-0"
                          style={{
                            left: point.x,
                            top: point.y,
                            '--gat-orbit-delay': `${point.delay}s`,
                          }}
                        >
                          <span className="gat-hub-orbit-pleca" />
                          <span className="gat-hub-orbit-star" />
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div
                  data-gat-hub-panel
                  className="relative mx-auto flex w-full max-w-[28rem] flex-col"
                  style={{
                    maxHeight: 'calc(100dvh - env(safe-area-inset-top) - 24px)',
                  }}
                >
                  <div className="flex shrink-0 items-start px-5 pb-4 pt-5 sm:px-6">
                    <div>
                      <p className="text-[0.62rem] font-semibold uppercase tracking-[0.34em] text-amber-300/90">
                        #LaObraContinúa
                      </p>
                      <div
                        aria-hidden="true"
                        className="mt-1 min-h-[2.45rem] w-full max-w-[17rem]"
                      />
                    </div>
                  </div>

                  <div
                    data-gat-hub-scroll
                    className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3 pt-1 sm:px-4"
                  >
                    {renderGatAccessGridContent(gatHubTileRows)}
                  </div>
                </div>
              </motion.aside>
            </>,
            document.body
          )}

          {isMenuOpen && !MOBILE_FULLSCREEN_MENU_PHASE_A_ENABLED ? (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="xl:hidden mt-4 bg-black/80 backdrop-blur-md rounded-lg p-4 border border-slate-100/10"
            >
              {menuItems.map((item) => (
                <button
                  key={item.name}
                  onClick={() => handleNavClick(item.href)}
                  className="block w-full text-left py-3 text-slate-200 hover:text-white transition-colors"
                >
                  {item.name}
                </button>
              ))}
            </motion.div>
          ) : null}
        </nav>
      </motion.header>

      {isMenuOpen && MOBILE_FULLSCREEN_MENU_PHASE_A_ENABLED ? (
        <MobileMenuOverlay
          isOpen={isMenuOpen}
          menuItems={mobileMenuItems}
          recommendedShowcaseId={gatWelcomeRecommendation?.showcaseId ?? null}
          activeSectionHref={activeSectionHref}
          onNavigate={handleNavClick}
          onClose={() => setIsMenuOpen(false)}
          sessionGreeting={user ? greetingLabel : null}
          sessionEmail={user?.email ?? null}
          onSignOut={handleLogout}
          onSignIn={user ? null : abrirLoginDesdeElPrograma}
        />
      ) : null}

      {showLoginOverlay ? (
        <LoginOverlay
          onClose={handleCloseOverlay}
          /* Desde el programa de mano, la ventana original («Para continuar,
             hay que cruzar»), con Google y Apple lado a lado: la invitación
             de «Tu texto» ahí quedaba fuera de contexto (Carlos, 2 dic 2026). */
          compacto={loginDesdeElPrograma}
        />
      ) : null}
    </>
  );
};

export default Header;
