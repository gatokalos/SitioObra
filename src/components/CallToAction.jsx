// SitioObra/src/components/CallToAction.jsx
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { Drama, HeartHandshake, Info, Palette, PawPrint, Smartphone, Volume2, VolumeX, X } from 'lucide-react';
import { apiFetch } from '@/lib/apiClient';
import { supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { ConfettiBurst, useConfettiBursts } from '@/components/Confetti';
import HuellaEmbeddedCheckout from '@/components/HuellaEmbeddedCheckout';
import {
  claimPendingSubscription,
  createEmbeddedSubscription,
  startCheckoutFallback,
} from '@/lib/huellaCheckout';
import { clearBienvenidaFlowGoal, clearBienvenidaForceOnLogin } from '@/lib/bienvenida';
import { safeGetItem, safeRemoveItem, safeSetItem } from '@/lib/safeStorage';
import { revelarAlianza } from '@/lib/revelarAlianza';
import { canQuerySubscriptionTableFromClient, warnUnsupportedClientRole } from '@/lib/supabaseSessionRole';

const SUBSCRIPTION_PRICE_ID = import.meta.env.VITE_STRIPE_SUBSCRIPTION_PRICE_ID;
const SESSIONS_PER_SUB = 6;
const THERAPY_TRAMO_HUELLAS = 17; // 1-17
const RESIDENCY_TRAMO_HUELLAS = 51; // 3 residencias x 17 huellas
const SCHOOL_IMPLEMENTATION_TRAMO_HUELLAS = 375; // 5 escuelas x 75 huellas
const EXPANSION_START = RESIDENCY_TRAMO_HUELLAS + SCHOOL_IMPLEMENTATION_TRAMO_HUELLAS; // 426
const EXPANSION_START_COPY = EXPANSION_START + 1; // 427
const ANNUAL_TOTAL_HUELLAS = EXPANSION_START;
const AFTERCARE_AUDIO_URL =
  'https://ytubybkoucltwnselbhc.supabase.co/storage/v1/object/public/Sonoridades/FX_folleys/wah_Payasito_HITS.cm-St.m4a';
const SYNCABLE_BAR_KEYS = new Set(['terapias', 'residencias', 'implementacionEscuelas', 'universos']);
const SHOULD_PREVIEW_AFTERCARE =
  import.meta.env.DEV &&
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('aftercare') === '1';
const COUNTER_SOUND_MILESTONES = new Set([17, 51, EXPANSION_START]);
const LOGIN_RETURN_KEY = 'gatoencerrado:login-return';
const PENDING_HUELLA_CLAIM_KEY = 'gatoencerrado:pending-huella-claim';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MERCH_BANNER_SRC =
  'https://ytubybkoucltwnselbhc.supabase.co/storage/v1/object/public/Merch/banner_cafegato_small.mp4';
const MERCH_TAZA_VIDEO_SRC =
  'https://ytubybkoucltwnselbhc.supabase.co/storage/v1/object/public/Merch/tazas_pingpong.mp4';
const MERCH_TAZA_POSTER_SRC =
  'https://ytubybkoucltwnselbhc.supabase.co/storage/v1/object/public/Merch/TazaPreventa.jpg';
const MERCH_NOVELA_VIDEO_SRC =
  'https://ytubybkoucltwnselbhc.supabase.co/storage/v1/object/public/Merch/novela_small.mp4';
const MERCH_COMBO_SRC =
  'https://ytubybkoucltwnselbhc.supabase.co/storage/v1/object/public/Merch/NovelaTazaCombo.jpg';

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function formatFirstHuellaDate(value) {
  if (!value) return null;
  try {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return new Intl.DateTimeFormat('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(date);
  } catch {
    return null;
  }
}

function deriveImpactStats(totalSupport) {
  const tramoTerapias = Math.min(Math.max(totalSupport, 0), THERAPY_TRAMO_HUELLAS);
  const tramoResidencias = Math.min(Math.max(totalSupport, 0), RESIDENCY_TRAMO_HUELLAS);
  const tramoImplementacionEscuelas = Math.min(
    Math.max(totalSupport - RESIDENCY_TRAMO_HUELLAS, 0),
    SCHOOL_IMPLEMENTATION_TRAMO_HUELLAS
  );
  const tramoExpansion = Math.max(totalSupport - EXPANSION_START, 0);
  const reinversion = tramoExpansion;
  const residenciasHitosActivos = Math.floor(tramoResidencias / 17);
  const appsHitosActivos = Math.floor(tramoImplementacionEscuelas / 75);

  return {
    totalSupport,
    totalSupportClamped: Math.min(totalSupport, ANNUAL_TOTAL_HUELLAS),
    annualFaltan: Math.max(ANNUAL_TOTAL_HUELLAS - totalSupport, 0),
    annualProg: (Math.min(totalSupport, ANNUAL_TOTAL_HUELLAS) / ANNUAL_TOTAL_HUELLAS) * 100,
    sesiones: tramoTerapias * SESSIONS_PER_SUB,
    terapiasActual: tramoTerapias,
    terapiasMeta: THERAPY_TRAMO_HUELLAS,
    terapiasFaltan: Math.max(THERAPY_TRAMO_HUELLAS - tramoTerapias, 0),
    terapiasProg: (tramoTerapias / THERAPY_TRAMO_HUELLAS) * 100,
    residenciasActual: tramoResidencias,
    residenciasMeta: RESIDENCY_TRAMO_HUELLAS,
    residenciasFaltan: Math.max(RESIDENCY_TRAMO_HUELLAS - tramoResidencias, 0),
    residenciasProg: (tramoResidencias / RESIDENCY_TRAMO_HUELLAS) * 100,
    implementacionEscuelasActual: tramoImplementacionEscuelas,
    implementacionEscuelasMeta: SCHOOL_IMPLEMENTATION_TRAMO_HUELLAS,
    implementacionEscuelasFaltan: Math.max(
      SCHOOL_IMPLEMENTATION_TRAMO_HUELLAS - tramoImplementacionEscuelas,
      0
    ),
    implementacionEscuelasProg: (tramoImplementacionEscuelas / SCHOOL_IMPLEMENTATION_TRAMO_HUELLAS) * 100,
    universosActual: tramoExpansion,
    universosMeta: null,
    universosFaltan: 0,
    universosProg: totalSupport >= EXPANSION_START ? 100 : (totalSupport / EXPANSION_START) * 100,
    residenciasHitosActivos,
    appsHitosActivos,
    reinversion,
  };
}

function ProgressBar({
  value,
  barClassName = 'bg-white/70',
  onPreviewChange,
  onRelease,
  maxValue = 100,
  currentValue = 0,
  milestones = [],
  isPreviewing = false,
  showUnlockMarker = false,
}) {
  const safeValue = Math.min(100, Math.max(0, value));
  const barRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hoverX, setHoverX] = useState(0);
  const [isHovering, setIsHovering] = useState(false);
  const activePointerIdRef = useRef(null);
  const DESKTOP_EDGE_SNAP_PX = 14;

  function emitValueFromClientX(clientX, options = {}) {
    const { desktopEdgeSnap = false } = options;
    if (!barRef.current || !onPreviewChange) return;
    const rect = barRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const relativeX = clamp(clientX - rect.left, 0, rect.width);
    let ratio = relativeX / rect.width;
    if (desktopEdgeSnap && rect.width - relativeX <= DESKTOP_EDGE_SNAP_PX) {
      ratio = 1;
    }
    const normalizedX = ratio * rect.width;
    setHoverX(normalizedX);
    onPreviewChange(Math.round(ratio * maxValue));
  }

  useEffect(() => {
    if (!isDragging) return undefined;
    function handleMouseUp() {
      setIsDragging(false);
      activePointerIdRef.current = null;
      onRelease?.();
    }
    window.addEventListener('mouseup', handleMouseUp);
    return () => window.removeEventListener('mouseup', handleMouseUp);
  }, [isDragging, onRelease]);

  return (
    <div
      ref={barRef}
      role={onPreviewChange ? 'slider' : undefined}
      tabIndex={onPreviewChange ? 0 : -1}
      className={`relative w-full h-8 rounded-[4px] border border-white/15 bg-slate-900/80 overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.12),inset_0_-10px_18px_rgba(0,0,0,0.35)] select-none ${onPreviewChange ? 'cursor-pointer' : 'cursor-default'}`}
      onMouseDown={(event) => {
        if (event.button !== 0) return;
        setIsDragging(true);
        emitValueFromClientX(event.clientX, { desktopEdgeSnap: true });
      }}
      onMouseMove={(event) => {
        if (!barRef.current) return;
        const rect = barRef.current.getBoundingClientRect();
        setHoverX(clamp(event.clientX - rect.left, 0, rect.width));
        if (isDragging) emitValueFromClientX(event.clientX, { desktopEdgeSnap: true });
      }}
      onMouseEnter={(event) => {
        if (!barRef.current) return;
        const rect = barRef.current.getBoundingClientRect();
        setHoverX(clamp(event.clientX - rect.left, 0, rect.width));
        setIsHovering(true);
      }}
      onMouseLeave={() => {
        setIsHovering(false);
        if (isDragging) {
          if (barRef.current && hoverX >= barRef.current.getBoundingClientRect().width - DESKTOP_EDGE_SNAP_PX) {
            onPreviewChange?.(maxValue);
          }
          setIsDragging(false);
          onRelease?.();
        }
      }}
      onBlur={() => onRelease?.()}
      onPointerDown={(event) => {
        if (!onPreviewChange) return;
        if (event.pointerType === 'mouse') return;
        activePointerIdRef.current = event.pointerId;
        setIsDragging(true);
        event.currentTarget.setPointerCapture?.(event.pointerId);
        emitValueFromClientX(event.clientX);
      }}
      onPointerMove={(event) => {
        if (!isDragging) return;
        if (activePointerIdRef.current !== null && event.pointerId !== activePointerIdRef.current) return;
        emitValueFromClientX(event.clientX);
      }}
      onPointerUp={(event) => {
        if (activePointerIdRef.current !== null && event.pointerId !== activePointerIdRef.current) return;
        activePointerIdRef.current = null;
        setIsDragging(false);
        onRelease?.();
      }}
      onPointerCancel={(event) => {
        if (activePointerIdRef.current !== null && event.pointerId !== activePointerIdRef.current) return;
        activePointerIdRef.current = null;
        setIsDragging(false);
        onRelease?.();
      }}
      style={{ touchAction: onPreviewChange ? 'none' : 'auto' }}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-black/30 pointer-events-none" />
      {milestones.map((milestone) => {
        const left = `${(milestone / maxValue) * 100}%`;
        const active = currentValue >= milestone;
        return (
          <div
            key={milestone}
            className={`absolute top-1/2 h-3 -translate-y-1/2 -translate-x-1/2 w-[2px] ${active ? 'bg-white/90' : 'bg-white/30'}`}
            style={{ left }}
          />
        );
      })}
      <div
        className={`relative h-full rounded-[2px] transition-[width] ${isPreviewing ? 'duration-150' : 'duration-700'} ease-out shadow-[0_0_18px_rgba(255,255,255,0.24)] ${barClassName}`}
        style={{ width: `${safeValue}%` }}
      />
      {showUnlockMarker && safeValue <= 3 ? (
        <div
          className="absolute left-[4px] top-1/2 h-5 w-2 -translate-y-1/2 rounded-[2px] bg-white/85 shadow-[0_0_12px_rgba(255,255,255,0.95)]"
          aria-hidden="true"
        />
      ) : null}
      {safeValue > 3 ? (
        <div
          className="absolute top-1/2 h-5 w-2 -translate-y-1/2 rounded-[2px] bg-white/80 shadow-[0_0_12px_rgba(255,255,255,0.9)]"
          style={{ left: `calc(${safeValue}% - 4px)` }}
        />
      ) : null}
      {isHovering && onPreviewChange ? (
        <PawPrint
          size={14}
          className="absolute -top-4 -translate-x-1/2 text-white/90 drop-shadow-[0_0_8px_rgba(255,255,255,0.6)] pointer-events-none"
          style={{ left: hoverX }}
        />
      ) : null}
    </div>
  );
}

const CallToAction = ({ barsIntroDelayMs = 0 }) => {
  const { user, session } = useAuth();
  const embeddedCheckoutRef = useRef(null);
  const guestEmailInputRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [guestCheckoutEmail, setGuestCheckoutEmail] = useState('');
  const [pendingClaimSubscriptionId, setPendingClaimSubscriptionId] = useState('');
  const [claimRetryTick, setClaimRetryTick] = useState(0);
  const [embeddedClientSecret, setEmbeddedClientSecret] = useState('');
  const [checkoutStatus, setCheckoutStatus] = useState('');
  const [pendingFallbackPayload, setPendingFallbackPayload] = useState(null);
  const [hasActiveSubscription, setHasActiveSubscription] = useState(false);
  // Para el reclamo: si la huella ya está activa, un intento de pago viejo que
  // quedó a medias en Stripe no debe decir «El pago sigue verificándose»
  // (Carlos, 15 dic 2026: con su huella activa le salía cada vez).
  const huellaActivaRef = useRef(false);
  huellaActivaRef.current = hasActiveSubscription;
  // Y si el aviso ya salió antes de saber que la huella está activa, se quita.
  useEffect(() => {
    if (!hasActiveSubscription) return;
    setCheckoutStatus((actual) => (typeof actual === 'string' && actual.startsWith('El pago sigue verificándose') ? '' : actual));
  }, [hasActiveSubscription]);
  const [isCheckingSubscription, setIsCheckingSubscription] = useState(false);
  const [localCheckoutLock, setLocalCheckoutLock] = useState(false);
  const [firstHuellaAt, setFirstHuellaAt] = useState(null);
  const [showOtherHuellaInfo, setShowOtherHuellaInfo] = useState(false);
  const [showGuestCheckoutIdentity, setShowGuestCheckoutIdentity] = useState(false);
  const [subs, setSubs] = useState(0);
  const [ticketUnits, setTicketUnits] = useState(0);
  const [canFetchStats, setCanFetchStats] = useState(Boolean(import.meta.env.VITE_API_URL));
  const [barValues, setBarValues] = useState({
    terapias: 0,
    residencias: 0,
    implementacionEscuelas: 0,
    universos: 0,
  });
  const [interactiveSupport, setInteractiveSupport] = useState(null);
  const [showAftercareOverlay, setShowAftercareOverlay] = useState(false);
  const [aftercareVariant, setAftercareVariant] = useState('expansion');
  const [isCounterSoundEnabled, setIsCounterSoundEnabled] = useState(true);
  const [isLoginPulseActive, setIsLoginPulseActive] = useState(false);
  const hasRunBarSequenceRef = useRef(false);
  const aftercareTimeoutRef = useRef(null);
  const reachedExpansionRef = useRef(false);
  const aftercareAudioRef = useRef(null);
  const accordionPushTimeoutRef = useRef(null);
  const loginPulseTimeoutRef = useRef(null);
  const pendingAutoCheckout = useRef(false);
  const claimInFlightRef = useRef(false);
  const claimRetryTimeoutRef = useRef(null);
  const claimRetryCountRef = useRef(0);
  const audioContextRef = useRef(null);
  const masterGainRef = useRef(null);
  const counterAudioPrimedRef = useRef(false);
  const lastSupportForSoundRef = useRef(null);
  const impactPanelRef = useRef(null);
  const isImpactPanelInView = useInView(impactPanelRef, { once: true, amount: 0.35 });
  const prefersReducedMotion = useReducedMotion();
  const { bursts: confettiBursts, fireConfetti } = useConfettiBursts();
  const now = new Date();
  const currentQuarter = Math.floor(now.getMonth() / 3) + 1;
  const currentYear = now.getFullYear();
  const metadataSubscriber = Boolean(
    user?.user_metadata?.isSubscriber === true ||
      user?.user_metadata?.isSubscriber === 'true' ||
      user?.user_metadata?.is_subscriber === true ||
      user?.user_metadata?.is_subscriber === 'true' ||
      user?.user_metadata?.subscription_status === 'active' ||
      user?.user_metadata?.subscription_status === 'trialing' ||
      user?.user_metadata?.stripe_subscription_status === 'active' ||
      user?.user_metadata?.stripe_subscription_status === 'trialing' ||
      user?.user_metadata?.plan === 'subscriber' ||
      user?.user_metadata?.tier === 'subscriber' ||
      user?.app_metadata?.subscription_status === 'active' ||
      user?.app_metadata?.subscription_status === 'trialing' ||
      user?.app_metadata?.stripe_subscription_status === 'active' ||
      user?.app_metadata?.stripe_subscription_status === 'trialing' ||
      user?.app_metadata?.roles?.includes?.('subscriber')
  );
  const metadataFirstHuellaAt =
    user?.user_metadata?.first_huella_at ??
    user?.user_metadata?.subscription_started_at ??
    user?.user_metadata?.stripe_subscription_created_at ??
    user?.app_metadata?.first_huella_at ??
    user?.app_metadata?.subscription_started_at ??
    user?.app_metadata?.stripe_subscription_created_at ??
    null;
  const firstHuellaDateLabel = formatFirstHuellaDate(firstHuellaAt ?? metadataFirstHuellaAt);
  const isSubscriber = metadataSubscriber || hasActiveSubscription || localCheckoutLock;
  const displayName = (
    user?.user_metadata?.name ||
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    null
  )?.split(' ')[0]?.trim() || null;

  // 1) Cargar suscriptores en tiempo real
  useEffect(() => {
    if (!import.meta.env.VITE_API_URL) {
      console.warn('VITE_API_URL no está definido, se omite la carga de stats de suscriptores.');
      return undefined;
    }

    if (!canFetchStats) return undefined;

    let active = true;
    async function fetchSubs() {
      try {
        const res = await apiFetch('/stats-suscriptores', { cache: 'no-store' });
        const data = await res.json();
        if (!active) return;
        setSubs(Number(data?.total || 0));
      } catch (e) {
        console.error('Error stats/suscriptores', e);
        setCanFetchStats(false);
      }
    }
    fetchSubs();
    const id = setInterval(fetchSubs, 15000); // refresco cada 15s
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [canFetchStats]);

  useEffect(() => {
    let active = true;
    async function fetchTicketUnits() {
      try {
        const { data, error } = await supabase.functions.invoke('stats-boletos-destinados');
        if (error) {
          throw error;
        }
        if (!active) return;
        setTicketUnits(Number(data?.total || 0));
      } catch (e) {
        console.error('Error stats/boletos_destinados', e);
        if (active) {
          setTicketUnits(0);
        }
      }
    }
    fetchTicketUnits();
    const ticketId = setInterval(fetchTicketUnits, 20000);
    return () => {
      active = false;
      clearInterval(ticketId);
    };
  }, []);

  useEffect(() => {
    if (!user?.id) {
      setHasActiveSubscription(false);
      setIsCheckingSubscription(false);
      setLocalCheckoutLock(false);
      setFirstHuellaAt(null);
      return undefined;
    }

    if (!canQuerySubscriptionTableFromClient(session)) {
      warnUnsupportedClientRole(session, 'CallToAction');
      setIsCheckingSubscription(false);
      return undefined;
    }

    let isMounted = true;
    setIsCheckingSubscription(true);

    supabase
      .from('suscriptores')
      .select('id,status,created_at')
      .eq('user_id', user.id)
      .in('status', ['active', 'trialing'])
      .order('created_at', { ascending: true })
      .limit(1)
      .then(({ data, error }) => {
        if (!isMounted) return;
        if (error) {
          console.warn('[CallToAction] No se pudo validar huella:', error);
          setHasActiveSubscription(false);
          return;
        }
        const hasSubscription = Array.isArray(data) && data.length > 0;
        setHasActiveSubscription(hasSubscription);
        if (hasSubscription) {
          setFirstHuellaAt(data[0]?.created_at ?? null);
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsCheckingSubscription(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [session, user?.id]);

  useEffect(() => {
    if (!user || typeof window === 'undefined') return;
    const pending = safeGetItem(LOGIN_RETURN_KEY);
    if (!pending) return;

    try {
      const parsed = JSON.parse(pending);
      const isHuellaLoginFlow =
        parsed?.anchor === '#cta' &&
        (parsed?.action === 'cta-huella-login' || parsed?.action === 'cta-huella-login-status');
      if (!isHuellaLoginFlow) return;

      safeRemoveItem(LOGIN_RETURN_KEY);
      setIsLoginPulseActive(false);
      pendingAutoCheckout.current = true;
      // En escritorio la alianza puede estar escondida: se revela antes de bajar.
      revelarAlianza();

      window.setTimeout(() => {
        const target = document.getElementById('cta') || embeddedCheckoutRef.current;
        target?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      }, 160);
    } catch {
      safeRemoveItem(LOGIN_RETURN_KEY);
    }
  }, [user]);

  // Dispara checkout automáticamente después de login desde CTA,
  // pero solo cuando el check de suscripción ya terminó (evita race condition).
  useEffect(() => {
    if (!pendingAutoCheckout.current || isCheckingSubscription || !user) return;
    pendingAutoCheckout.current = false;
    if (!isSubscriber) {
      handleCheckout(); // eslint-disable-line react-hooks/exhaustive-deps
    }
  }, [isCheckingSubscription, isSubscriber, user]); // eslint-disable-line react-hooks/exhaustive-deps

  // 2) Cálculos de impacto
  const stats = useMemo(() => deriveImpactStats(subs + ticketUnits), [subs, ticketUnits]);
  const displayStats = interactiveSupport === null ? stats : deriveImpactStats(interactiveSupport);
  const displayBarValues =
    interactiveSupport === null
      ? barValues
      : {
          terapias: displayStats.terapiasProg,
          residencias: displayStats.residenciasProg,
          implementacionEscuelas: displayStats.implementacionEscuelasProg,
          universos: displayStats.universosProg,
        };

  const ensureCounterAudio = useCallback(async () => {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!audioContextRef.current) {
      const context = new AudioCtx();
      const masterGain = context.createGain();
      masterGain.gain.value = 0.11;
      masterGain.connect(context.destination);
      audioContextRef.current = context;
      masterGainRef.current = masterGain;
    }

    const context = audioContextRef.current;
    if (context?.state === 'suspended') {
      try {
        await context.resume();
      } catch {
        return null;
      }
    }
    return context;
  }, []);

  const playCounterTick = useCallback(async (direction = 1) => {
    const context = await ensureCounterAudio();
    const masterGain = masterGainRef.current;
    if (!context || !masterGain) return;

    const nowTick = context.currentTime;
    const baseFreq = direction >= 0 ? 642 : 598;

    const bodyOsc = context.createOscillator();
    const bodyGain = context.createGain();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(baseFreq, nowTick);
    bodyGain.gain.setValueAtTime(0.0001, nowTick);
    bodyGain.gain.exponentialRampToValueAtTime(0.058, nowTick + 0.012);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, nowTick + 0.16);

    const shimmerOsc = context.createOscillator();
    const shimmerGain = context.createGain();
    shimmerOsc.type = 'sine';
    shimmerOsc.frequency.setValueAtTime(baseFreq * 1.92, nowTick);
    shimmerGain.gain.setValueAtTime(0.0001, nowTick);
    shimmerGain.gain.exponentialRampToValueAtTime(0.018, nowTick + 0.01);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, nowTick + 0.14);

    bodyOsc.connect(bodyGain);
    shimmerOsc.connect(shimmerGain);
    bodyGain.connect(masterGain);
    shimmerGain.connect(masterGain);

    bodyOsc.start(nowTick);
    shimmerOsc.start(nowTick);
    bodyOsc.stop(nowTick + 0.18);
    shimmerOsc.stop(nowTick + 0.16);
  }, [ensureCounterAudio]);

  const playMilestoneChime = useCallback(async () => {
    const context = await ensureCounterAudio();
    const masterGain = masterGainRef.current;
    if (!context || !masterGain) return;

    const nowChime = context.currentTime;
    const leadOsc = context.createOscillator();
    const leadGain = context.createGain();
    leadOsc.type = 'sine';
    leadOsc.frequency.setValueAtTime(986, nowChime);
    leadOsc.frequency.exponentialRampToValueAtTime(1320, nowChime + 0.12);
    leadGain.gain.setValueAtTime(0.0001, nowChime);
    leadGain.gain.exponentialRampToValueAtTime(0.07, nowChime + 0.016);
    leadGain.gain.exponentialRampToValueAtTime(0.0001, nowChime + 0.34);

    const tailOsc = context.createOscillator();
    const tailGain = context.createGain();
    tailOsc.type = 'triangle';
    tailOsc.frequency.setValueAtTime(740, nowChime);
    tailGain.gain.setValueAtTime(0.0001, nowChime);
    tailGain.gain.exponentialRampToValueAtTime(0.03, nowChime + 0.02);
    tailGain.gain.exponentialRampToValueAtTime(0.0001, nowChime + 0.42);

    leadOsc.connect(leadGain);
    tailOsc.connect(tailGain);
    leadGain.connect(masterGain);
    tailGain.connect(masterGain);

    leadOsc.start(nowChime);
    tailOsc.start(nowChime + 0.02);
    leadOsc.stop(nowChime + 0.38);
    tailOsc.stop(nowChime + 0.48);
  }, [ensureCounterAudio]);

  const primeCounterAudio = useCallback(() => {
    if (!isCounterSoundEnabled || counterAudioPrimedRef.current) return;
    void ensureCounterAudio().then((context) => {
      if (!context || context.state !== 'running') return;
      counterAudioPrimedRef.current = true;
    });
  }, [ensureCounterAudio, isCounterSoundEnabled]);

  function supportFromSlider(tramo, rawValue) {
    const value = Number(rawValue);
    if (Number.isNaN(value)) return 0;
    if (tramo === 'terapias') return clamp(value, 0, THERAPY_TRAMO_HUELLAS);
    if (tramo === 'residencias') return clamp(value, 0, RESIDENCY_TRAMO_HUELLAS);
    if (tramo === 'implementacionEscuelas') {
      return RESIDENCY_TRAMO_HUELLAS + clamp(value, 0, SCHOOL_IMPLEMENTATION_TRAMO_HUELLAS);
    }
    return clamp(value, 0, EXPANSION_START);
  }

  function handleSliderInput(tramo, value) {
    primeCounterAudio();
    setInteractiveSupport(supportFromSlider(tramo, value));
  }

  useEffect(() => {
    const realValues = {
      terapias: stats.terapiasProg,
      residencias: stats.residenciasProg,
      implementacionEscuelas: stats.implementacionEscuelasProg,
      universos: stats.universosProg,
    };

    if (!isImpactPanelInView) return undefined;

    if (prefersReducedMotion) {
      setBarValues(realValues);
      hasRunBarSequenceRef.current = true;
      return undefined;
    }

    if (hasRunBarSequenceRef.current) {
      setBarValues(realValues);
      return undefined;
    }

    hasRunBarSequenceRef.current = true;
    const timeouts = [];
    const peakValues = {
      terapias: 88,
      residencias: 85,
      implementacionEscuelas: 79,
      universos: 76,
    };
    const keys = ['terapias', 'residencias', 'implementacionEscuelas', 'universos'];

    const settledDelay = Math.max(0, Number(barsIntroDelayMs) || 0);
    const kickoffId = window.setTimeout(() => {
      keys.forEach((key, index) => {
        const id = window.setTimeout(() => {
          setBarValues((prev) => ({ ...prev, [key]: peakValues[key] }));
        }, 120 * index);
        timeouts.push(id);
      });

      keys.forEach((key, index) => {
        const id = window.setTimeout(() => {
          setBarValues((prev) => ({ ...prev, [key]: realValues[key] }));
        }, 620 + 120 * index);
        timeouts.push(id);
      });
    }, settledDelay);
    timeouts.push(kickoffId);

    return () => {
      timeouts.forEach((id) => window.clearTimeout(id));
    };
  }, [
    barsIntroDelayMs,
    isImpactPanelInView,
    prefersReducedMotion,
    stats.implementacionEscuelasProg,
    stats.terapiasProg,
    stats.residenciasProg,
    stats.universosProg,
  ]);

  useEffect(() => {
    if (!isCounterSoundEnabled) {
      lastSupportForSoundRef.current = displayStats.totalSupport;
      return;
    }
    if (interactiveSupport === null) {
      lastSupportForSoundRef.current = displayStats.totalSupport;
      return;
    }

    const previous = lastSupportForSoundRef.current;
    if (previous === null) {
      lastSupportForSoundRef.current = displayStats.totalSupport;
      return;
    }

    const current = displayStats.totalSupport;
    if (current === previous) return;

    const direction = current > previous ? 1 : -1;
    const distance = Math.abs(current - previous);
    const burstCount = Math.min(distance, 3);

    for (let step = 1; step <= burstCount; step += 1) {
      const virtualValue = previous + Math.round((distance * step) / burstCount) * direction;
      const delayMs = (step - 1) * 44;
      window.setTimeout(() => {
        playCounterTick(direction);
        if (COUNTER_SOUND_MILESTONES.has(virtualValue)) {
          playMilestoneChime();
        }
      }, delayMs);
    }

    lastSupportForSoundRef.current = current;
  }, [
    displayStats.totalSupport,
    interactiveSupport,
    isCounterSoundEnabled,
    playCounterTick,
    playMilestoneChime,
  ]);

  useEffect(() => {
    const reachedExpansion = displayStats.totalSupport >= EXPANSION_START;
    if (reachedExpansion && !reachedExpansionRef.current) {
      reachedExpansionRef.current = true;
      setAftercareVariant('expansion');
      fireConfetti();
      window.setTimeout(() => fireConfetti(), 260);
      if (aftercareTimeoutRef.current) {
        window.clearTimeout(aftercareTimeoutRef.current);
      }
      aftercareTimeoutRef.current = window.setTimeout(() => {
        setShowAftercareOverlay(true);
        aftercareTimeoutRef.current = null;
      }, 950);
    }
  }, [displayStats.totalSupport, fireConfetti]);

  useEffect(() => {
    return () => {
      if (aftercareTimeoutRef.current) {
        window.clearTimeout(aftercareTimeoutRef.current);
      }
      if (loginPulseTimeoutRef.current) {
        window.clearTimeout(loginPulseTimeoutRef.current);
      }
      if (claimRetryTimeoutRef.current) {
        window.clearTimeout(claimRetryTimeoutRef.current);
      }
      if (aftercareAudioRef.current) {
        aftercareAudioRef.current.pause();
        aftercareAudioRef.current.src = '';
        aftercareAudioRef.current = null;
      }
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
      masterGainRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!user?.id || claimInFlightRef.current) return undefined;
    const pendingRaw = safeGetItem(PENDING_HUELLA_CLAIM_KEY);
    let pendingClaim = null;
    if (pendingRaw) {
      try {
        pendingClaim = JSON.parse(pendingRaw);
      } catch {
        safeRemoveItem(PENDING_HUELLA_CLAIM_KEY);
      }
    }

    let cancelled = false;
    claimInFlightRef.current = true;
    if (pendingClaim) {
      setCheckoutStatus('Identificando tu huella con el correo verificado…');
    }

    claimPendingSubscription({
      subscriptionId: pendingClaim?.subscriptionId || undefined,
    })
      .then((result) => {
        if (cancelled) return;
        const claimedCount = Number(result?.claimed_count || 0);
        const alreadyClaimedCount = Number(result?.already_claimed_count || 0);
        const waitingCount = Number(result?.waiting_count || 0);

        if (claimedCount > 0 || alreadyClaimedCount > 0) {
          safeRemoveItem(PENDING_HUELLA_CLAIM_KEY);
          safeRemoveItem(LOGIN_RETURN_KEY);
          claimRetryCountRef.current = 0;
          setPendingClaimSubscriptionId('');
          setHasActiveSubscription(true);
          setLocalCheckoutLock(true);
          setCheckoutStatus('Tu huella ya está identificada en esta cuenta.');
          return;
        }

        // Con la huella activa y sin un pago recién hecho en esta pestaña, lo
        // que espera es un intento abandonado: no se avisa ni se reintenta.
        if (waitingCount > 0 && !pendingClaim && huellaActivaRef.current) return;

        if (waitingCount > 0 && claimRetryCountRef.current < 3) {
          claimRetryCountRef.current += 1;
          setCheckoutStatus('El pago sigue verificándose. Volveremos a comprobarlo en unos segundos.');
          claimRetryTimeoutRef.current = window.setTimeout(() => {
            claimRetryTimeoutRef.current = null;
            claimInFlightRef.current = false;
            setClaimRetryTick((value) => value + 1);
          }, 4000);
          return;
        }

        if (pendingClaim) {
          setCheckoutStatus('Tu sesión está lista, pero la huella aún no aparece confirmada por Stripe.');
        }
      })
      .catch((error) => {
        if (cancelled) return;
        console.error('[CallToAction] No se pudo reclamar la huella:', error);
        if (pendingClaim) {
          setCheckoutStatus('No pudimos identificar la huella todavía. El pago permanece protegido.');
        }
      })
      .finally(() => {
        if (!cancelled && !claimRetryTimeoutRef.current) {
          claimInFlightRef.current = false;
        }
      });

    return () => {
      cancelled = true;
      claimInFlightRef.current = false;
    };
  }, [claimRetryTick, user?.id]);

  useEffect(() => {
    if (!SHOULD_PREVIEW_AFTERCARE) return;
    setAftercareVariant('payment_success');
    setShowAftercareOverlay(true);
  }, []);

  useEffect(() => {
    if (!showAftercareOverlay || aftercareVariant !== 'expansion' || typeof window === 'undefined') return;
    let audio = aftercareAudioRef.current;
    if (!audio) {
      audio = new Audio(AFTERCARE_AUDIO_URL);
      audio.preload = 'auto';
      audio.volume = 0.82;
      aftercareAudioRef.current = audio;
    }
    audio.currentTime = 0;
    audio.play().catch(() => {});
  }, [aftercareVariant, showAftercareOverlay]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const handleAccordionToggle = (event) => {
      if (interactiveSupport !== null) return;

      const barKey = event?.detail?.barKey;
      if (!SYNCABLE_BAR_KEYS.has(barKey)) return;

      const realValues = {
        terapias: stats.terapiasProg,
        residencias: stats.residenciasProg,
        implementacionEscuelas: stats.implementacionEscuelasProg,
        universos: stats.universosProg,
      };
      if (prefersReducedMotion) {
        setBarValues(realValues);
        return;
      }
      const baseValue = realValues[barKey] ?? 0;
      const peakValue = Math.min(100, Math.max(baseValue + 16, baseValue < 70 ? 74 : baseValue + 9));

      if (accordionPushTimeoutRef.current) {
        window.clearTimeout(accordionPushTimeoutRef.current);
        accordionPushTimeoutRef.current = null;
      }

      setBarValues((prev) => ({ ...prev, [barKey]: peakValue }));
      accordionPushTimeoutRef.current = window.setTimeout(() => {
        setBarValues((prev) => ({ ...prev, [barKey]: realValues[barKey] ?? baseValue }));
        accordionPushTimeoutRef.current = null;
      }, 460);
    };

    window.addEventListener('gatoencerrado:impact-accordion-toggle', handleAccordionToggle);
    return () => {
      window.removeEventListener('gatoencerrado:impact-accordion-toggle', handleAccordionToggle);
      if (accordionPushTimeoutRef.current) {
        window.clearTimeout(accordionPushTimeoutRef.current);
        accordionPushTimeoutRef.current = null;
      }
    };
  }, [
    interactiveSupport,
    prefersReducedMotion,
    stats.implementacionEscuelasProg,
    stats.residenciasProg,
    stats.terapiasProg,
    stats.universosProg,
  ]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    // «Dejar huella» (Carlos, 12 nov 2026): en escritorio revela la alianza y
    // baja cuando ya está a la vista, para que su entrada ocurra con el gesto.
    const handleOpenHuellaActivation = () => {
      revelarAlianza();
      window.setTimeout(() => {
        document.getElementById('cta')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
      if (!user && !embeddedClientSecret) {
        setShowGuestCheckoutIdentity(true);
      }
    };

    window.addEventListener('gatoencerrado:open-huella-activation', handleOpenHuellaActivation);
    return () => window.removeEventListener('gatoencerrado:open-huella-activation', handleOpenHuellaActivation);
  }, [embeddedClientSecret, user]);

  // 3) Checkout
  async function handleCheckout() {
    if (loading) {
      return;
    }

    if (!SUBSCRIPTION_PRICE_ID) {
      setCheckoutStatus('Configura VITE_STRIPE_SUBSCRIPTION_PRICE_ID antes de continuar.');
      return;
    }

    if (isSubscriber) {
      setCheckoutStatus('Tu huella ya está activa en esta cuenta. Gracias por impulsar la causa.');
      setEmbeddedClientSecret('');
      return;
    }

    const line_items = [
      {
        price: SUBSCRIPTION_PRICE_ID,
        quantity: 1,
      },
    ];

    if (line_items.some((item) => !item.price || !item.quantity)) {
      setCheckoutStatus('Faltan datos de la activación.');
      return;
    }

    const normalizedEmail = (user?.email || guestCheckoutEmail).trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setCheckoutStatus('Escribe un correo válido para proteger y recuperar tu huella.');
      guestEmailInputRef.current?.focus();
      return;
    }
    const isGuestCheckout = !user;
    const checkoutMetadata = {
      channel: 'landing',
      event: 'suscripcion-landing',
      packages: 'subscription',
      source: 'call_to_action',
      ...(isGuestCheckout
        ? {
            claim_status: 'pending',
            claim_version: '1',
          }
        : {}),
    };
    const fallbackPayload = {
      priceId: SUBSCRIPTION_PRICE_ID,
      customerEmail: normalizedEmail,
      metadata: {
        ...checkoutMetadata,
        source: 'call_to_action_fallback',
      },
    };
    if (isGuestCheckout) {
      safeSetItem(
        PENDING_HUELLA_CLAIM_KEY,
        JSON.stringify({
          email: normalizedEmail,
          subscriptionId: null,
          createdAt: new Date().toISOString(),
        })
      );
    }
    try {
      setLoading(true);
      setMsg('');
      setCheckoutStatus('');
      setPendingFallbackPayload(null);
      const data = await createEmbeddedSubscription({
        priceId: SUBSCRIPTION_PRICE_ID,
        customerEmail: normalizedEmail,
        metadata: checkoutMetadata,
      });

      if (!data?.ok) {
        if (data?.error === 'already_subscribed') {
          setCheckoutStatus('Tu huella ya está activa en esta cuenta.');
          setHasActiveSubscription(true);
          setEmbeddedClientSecret('');
          return;
        }
        throw new Error(data?.error || 'embedded_unknown_error');
      }

      if (!data.client_secret) {
        throw new Error('missing_client_secret');
      }

      if (isGuestCheckout && data.subscription_id) {
        setPendingClaimSubscriptionId(data.subscription_id);
        safeSetItem(
          PENDING_HUELLA_CLAIM_KEY,
          JSON.stringify({
            email: normalizedEmail,
            subscriptionId: data.subscription_id,
            createdAt: new Date().toISOString(),
          })
        );
      }
      setEmbeddedClientSecret(data.client_secret);
      setCheckoutStatus('');
    } catch (e) {
      console.warn('[CallToAction] Embedded checkout error. Activando fallback.', e);
      setEmbeddedClientSecret('');
      setPendingFallbackPayload(null);
      setMsg('No se pudo abrir el formulario. Intenta de nuevo.');
      setCheckoutStatus('No se pudo abrir el formulario embebido. Redirigiendo a checkout externo…');
      try {
        await startCheckoutFallback(fallbackPayload);
        return;
      } catch (fallbackError) {
        console.error('[CallToAction] Fallback checkout error:', fallbackError);
        setMsg(fallbackError?.message || 'No se pudo iniciar el checkout externo.');
        setCheckoutStatus('No se pudo abrir el formulario embebido. Puedes intentar nuevamente o usar checkout externo.');
        setPendingFallbackPayload(fallbackPayload);
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleManualFallbackCheckout() {
    if (!pendingFallbackPayload) return;
    try {
      setLoading(true);
      await startCheckoutFallback(pendingFallbackPayload);
    } catch (fallbackError) {
      console.error('[CallToAction] Fallback checkout error:', fallbackError);
      setMsg(fallbackError?.message || 'No se pudo iniciar el checkout externo.');
    } finally {
      setLoading(false);
    }
  }

  function handlePrimaryHuellaClick() {
    if (!user && !embeddedClientSecret && !showGuestCheckoutIdentity) {
      setShowGuestCheckoutIdentity(true);
      window.requestAnimationFrame(() => guestEmailInputRef.current?.focus());
      return;
    }
    handleCheckout();
  }

  function handleEmbeddedCheckoutDone({ ok, message }) {
    if (!ok) return;
    const normalizedStatus = (message || '').toLowerCase();
    if (normalizedStatus === 'succeeded' || normalizedStatus === 'processing') {
      const isProcessing = normalizedStatus === 'processing';
      setLocalCheckoutLock(true);
      setCheckoutStatus(
        isProcessing
          ? 'Pago recibido. Estamos verificando tu huella (1-3 minutos).'
          : user
            ? 'Pago confirmado. Tu huella se activará en esta cuenta.'
            : 'Pago confirmado. Tu huella quedó protegida con el correo proporcionado.'
      );
      setEmbeddedClientSecret('');
      setAftercareVariant(isProcessing ? 'payment_processing' : 'payment_success');
      fireConfetti();
      window.setTimeout(() => fireConfetti(), 220);
      setShowAftercareOverlay(true);
      return;
    }
    setCheckoutStatus(`Estado actual del pago: ${message || 'unknown'}.`);
  }

  const handleOpenLoginFromStatus = useCallback(() => {
    setIsLoginPulseActive(false);
    clearBienvenidaFlowGoal();
    clearBienvenidaForceOnLogin();
    safeSetItem(
      LOGIN_RETURN_KEY,
      JSON.stringify({
        anchor: '#cta',
        action: 'cta-huella-login',
        source: 'call-to-action-status',
      })
    );
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('open-login-modal'));
    }
  }, []);

  const handleOpenClaimLogin = useCallback(() => {
    let storedClaim = null;
    try {
      storedClaim = JSON.parse(safeGetItem(PENDING_HUELLA_CLAIM_KEY) || 'null');
    } catch {
      storedClaim = null;
    }
    const normalizedEmail = (
      guestCheckoutEmail ||
      storedClaim?.email ||
      ''
    ).trim().toLowerCase();
    safeSetItem(
      LOGIN_RETURN_KEY,
      JSON.stringify({
        anchor: '#cta',
        action: 'cta-huella-claim',
        source: 'call-to-action-aftercare',
        email: normalizedEmail,
        subscriptionId: pendingClaimSubscriptionId || storedClaim?.subscriptionId || null,
      })
    );
    setShowAftercareOverlay(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('open-login-modal'));
    }
  }, [guestCheckoutEmail, pendingClaimSubscriptionId]);

  const handleToggleCounterSound = useCallback(() => {
    const nextValue = !isCounterSoundEnabled;
    setIsCounterSoundEnabled(nextValue);
    if (nextValue) {
      ensureCounterAudio().then((context) => {
        if (!context) return;
        counterAudioPrimedRef.current = context.state === 'running';
        playCounterTick(1);
      });
      return;
    }
    counterAudioPrimedRef.current = false;
  }, [ensureCounterAudio, isCounterSoundEnabled, playCounterTick]);

  const impactPanelHeading = (
    <p className="text-[0.85rem] uppercase tracking-[0.18em] text-slate-400/80">
      Modelo anual por tramos · Q{currentQuarter} {currentYear}
    </p>
  );

  const counterToggleButton = (
    <button
      type="button"
      onClick={handleToggleCounterSound}
      className="absolute right-3 top-3 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200/90 transition hover:border-purple-300/40 hover:text-white"
      aria-label={isCounterSoundEnabled ? 'Silenciar sonidos del simulador' : 'Activar sonidos del simulador'}
      title={isCounterSoundEnabled ? 'Silenciar simulador' : 'Activar simulador sonoro'}
    >
      {isCounterSoundEnabled ? (
        <Volume2 size={14} className="text-purple-200" />
      ) : (
        <VolumeX size={14} className="text-slate-300" />
      )}
    </button>
  );

  const otherHuellaStorePreview = (
    <div
      id="otras-huellas-preview"
      className="flex min-h-full flex-1 flex-col gap-5"
      role="region"
      aria-labelledby="otras-huellas-preview-title"
    >
      <div className="group relative min-h-52 overflow-hidden rounded-2xl border border-cyan-200/25 bg-slate-950 sm:min-h-64">
        <video
          src={MERCH_BANNER_SRC}
          className="absolute inset-0 h-full w-full object-cover"
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          aria-hidden="true"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-slate-950/55" />
        <button
          type="button"
          onClick={() => setShowOtherHuellaInfo(false)}
          className="absolute right-3 top-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/35 text-slate-100 backdrop-blur-md transition hover:border-fuchsia-200/60 hover:bg-black/55 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fuchsia-300/60"
          aria-label="Cerrar vista previa de la tienda"
        >
          <X size={20} />
        </button>
        <div className="relative flex min-h-52 flex-col items-center justify-end px-5 py-6 text-center sm:min-h-64">
          <img
            src="/assets/logoapp.webp"
            alt=""
            className="mb-2.5 h-10 w-10 rounded-full border border-white/20 bg-black/35 object-contain p-1.5 shadow-[0_0_24px_rgba(103,232,249,0.2)]"
          />
          <p className="text-[0.68rem] uppercase tracking-[0.32em] text-cyan-100/85">
            Otras huellas
          </p>
          <h3
            id="otras-huellas-preview-title"
            className="mt-1 font-serif text-3xl text-white drop-shadow-lg sm:text-4xl"
          >
            La tiendita
          </h3>
          <span className="mt-3 rounded-full border border-fuchsia-200/70 bg-black/35 px-3 py-1 text-[0.64rem] font-semibold uppercase tracking-[0.25em] text-fuchsia-100 shadow-[0_0_18px_rgba(217,70,239,0.18)] backdrop-blur-md">
            Próximamente
          </span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <p className="shrink-0 text-[0.72rem] font-semibold uppercase tracking-[0.28em] text-fuchsia-200">
          Objetos de la obra
        </p>
        <span className="h-px flex-1 bg-gradient-to-r from-fuchsia-300/60 to-transparent" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <article className="overflow-hidden rounded-2xl border border-cyan-200/35 bg-slate-950/75">
          <div className="relative aspect-[4/3] overflow-hidden border-b border-white/10">
            <video
              src={MERCH_TAZA_VIDEO_SRC}
              poster={MERCH_TAZA_POSTER_SRC}
              className="h-full w-full object-cover"
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              aria-hidden="true"
            />
          </div>
          <p className="px-3 py-3 text-center text-sm font-medium text-slate-100 sm:text-base">
            Taza artesanal
          </p>
        </article>

        <article className="overflow-hidden rounded-2xl border border-cyan-200/35 bg-slate-950/75">
          <div className="relative aspect-[4/3] overflow-hidden border-b border-white/10">
            <video
              src={MERCH_NOVELA_VIDEO_SRC}
              className="h-full w-full object-cover"
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              aria-hidden="true"
            />
          </div>
          <p className="px-3 py-3 text-center text-sm font-medium text-slate-100 sm:text-base">
            Novela Ensayo
          </p>
        </article>
      </div>

      <article className="overflow-hidden rounded-2xl border border-fuchsia-200/35 bg-slate-950/75">
        <div className="relative aspect-[2/1] overflow-hidden border-b border-white/10">
          <img
            src={MERCH_COMBO_SRC}
            alt="Novela Mi gato encerrado acompañada por dos tazas artesanales"
            className="h-full w-full object-cover"
            loading="lazy"
          />
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" />
          <p className="absolute inset-x-0 bottom-3 text-center text-base font-medium text-white sm:text-lg">
            Novela + 2 tazas
          </p>
        </div>
      </article>

      <p className="mx-auto max-w-md text-center text-sm leading-relaxed text-slate-300 sm:text-base">
        Próximamente, algunos objetos de #GatoEncerrado también podrán convertirse en huellas.
      </p>

      <div className="mt-auto rounded-full border border-white/20 bg-white/[0.06] px-4 py-2.5 text-center text-sm text-slate-300">
        Vista previa · tienda aún no activa
      </div>
    </div>
  );

  const summarySection = (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between">
        <p className="text-[1.05rem] opacity-90 inline-flex items-center gap-2 leading-tight">
          <PawPrint size={14} className="text-violet-300/90" />
          Huellas activadas
        </p>
        <p className="text-[2.2rem] font-semibold leading-none">{subs}</p>
      </div>
      <div className="flex items-baseline justify-between">
        <p className="text-[1.05rem] opacity-90 inline-flex items-center gap-2 leading-tight">
          <PawPrint size={14} className="text-cyan-300/90" />
          Otras huellas
          <button
            type="button"
            onClick={() => setShowOtherHuellaInfo(true)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 transition hover:border-cyan-200/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/50"
            aria-label="Ver vista previa de otras huellas"
            aria-expanded={showOtherHuellaInfo}
            aria-controls="otras-huellas-preview"
          >
            <Info size={13} />
          </button>
        </p>
        <p className="text-[2.2rem] font-semibold leading-none">{ticketUnits}</p>
      </div>
      <div className="space-y-2">
        <div className="flex items-baseline justify-between">
          <p className="text-[1.05rem] opacity-90 leading-tight">
            {interactiveSupport !== null ? 'Modo simulador' : 'Total de huellas ='}
          </p>
          <p className="text-[2.2rem] font-semibold leading-none">{displayStats.totalSupport}</p>
        </div>
      </div>
    </div>
  );

  const ctaSection = (
    <div className="space-y-3">
      <button
        onClick={handlePrimaryHuellaClick}
        disabled={loading || isSubscriber || isCheckingSubscription}
        className={`white-glass-btn white-glass-btn--active block w-full px-4 py-2 text-slate-900 disabled:cursor-not-allowed disabled:opacity-50 ${
          isLoginPulseActive ? 'white-glass-btn--pulse animate-pulse' : ''
        }`}
      >
        {isCheckingSubscription
          ? 'Validando huella...'
          : isSubscriber
            ? 'Tu huella ya está activa'
            : loading
              ? 'Abriendo confirmación…'
              : showGuestCheckoutIdentity && !user
                ? 'Continuar al pago'
                : 'Activa tu huella con 50MXN al mes'}
      </button>

      {!user && !embeddedClientSecret && showGuestCheckoutIdentity ? (
        <div className="space-y-2 text-left">
          <p className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs leading-relaxed text-slate-300">
            Primero protege tu huella con un correo. No se realizará ningún cargo hasta que confirmes dentro del formulario de pago.
          </p>

          <input
            ref={guestEmailInputRef}
            id="huella-checkout-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={guestCheckoutEmail}
            onChange={(event) => {
              setGuestCheckoutEmail(event.target.value);
              if (checkoutStatus === 'Escribe un correo válido para proteger y recuperar tu huella.') {
                setCheckoutStatus('');
              }
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') handleCheckout();
            }}
            placeholder="nombre@correo.com"
            className="form-surface w-full px-4 py-3 text-sm"
          />
          <button
            type="button"
            onClick={handleOpenLoginFromStatus}
            className="text-xs text-slate-400 underline decoration-white/20 underline-offset-4 transition hover:text-white"
          >
            Ya tengo cuenta: entrar con código
          </button>
        </div>
      ) : null}

      {msg ? <p className="text-sm text-red-300">{msg}</p> : null}

      <div ref={embeddedCheckoutRef} className="pt-1">
        {checkoutStatus ? (
          <p className="text-sm text-slate-200">{checkoutStatus}</p>
        ) : null}
        {pendingFallbackPayload ? (
          <button
            type="button"
            onClick={handleManualFallbackCheckout}
            disabled={loading}
            className="mt-2 w-full rounded-lg border border-white/25 px-4 py-2 text-sm text-white hover:border-white/40 disabled:opacity-50"
          >
            {loading ? 'Abriendo checkout externo…' : 'Abrir checkout externo'}
          </button>
        ) : null}
        {isSubscriber ? (
          <div className="mt-3 rounded-xl border border-emerald-300/30 bg-emerald-500/10 p-3 text-left text-emerald-100">
            {displayName && (
              <p className="text-base font-semibold text-white">{displayName}.</p>
            )}
            <p className={`text-sm font-semibold${displayName ? ' mt-1' : ''}`}>
              Ahora formas parte fundamental de #GatoEncerrado.
            </p>
            <p className="mt-2 text-xs text-emerald-200/80">
              Tu primera huella: {firstHuellaDateLabel ?? 'fecha en sincronización'}.
            </p>
            <button
              type="button"
              onClick={async () => {
                const base = 'https://gatoencerrado.org';
                const win = window.open(`${base}/mi-cuenta/acceso`, '_blank', 'noopener,noreferrer');
                const { data: { session } } = await supabase.auth.getSession();
                if (session?.access_token && win && !win.closed) {
                  const params = new URLSearchParams({ token: session.access_token });
                  if (session.refresh_token) params.set('refresh', session.refresh_token);
                  win.location.replace(`${base}/api/auth/handoff?${params}`);
                }
              }}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-emerald-300/40 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-100 transition hover:border-emerald-200/60 hover:text-white"
            >
              Acompáñanos al Backstage →
            </button>
          </div>
        ) : null}
        {embeddedClientSecret ? (
          /* TINTERO: revisar con Stripe cómo priorizar Link y evitar pedir el
             correo aquí y otra vez dentro del Payment Element. No se fuerza en
             esta pasada porque cambia el contrato del checkout, no sólo la UI. */
          <HuellaEmbeddedCheckout
            clientSecret={embeddedClientSecret}
            onDone={handleEmbeddedCheckoutDone}
            defaultEmail={guestCheckoutEmail}
          />
        ) : null}
      </div>
    </div>
  );

  const simulatorSection = (
    <>
      <div className="flex items-baseline justify-between">
        <p className="text-[1.02rem] opacity-90">Meta mínima anual</p>
        <p className="text-[1.45rem] font-semibold leading-none">
          {displayStats.totalSupportClamped}/{ANNUAL_TOTAL_HUELLAS}
        </p>
      </div>
      <div id="impact-bar-terapias" className="scroll-mt-28 space-y-1">
        <div className="flex items-center text-[0.92rem] opacity-85">
          <span className="inline-flex items-center gap-2">
            <HeartHandshake size={14} className="text-emerald-300/90" />
            Primer tramo: {displayStats.sesiones}/102 sesiones individuales al año.
          </span>
        </div>
        <ProgressBar
          value={displayBarValues.terapias}
          barClassName="bg-gradient-to-r from-emerald-300 via-teal-300 to-cyan-300"
          maxValue={THERAPY_TRAMO_HUELLAS}
          currentValue={displayStats.terapiasActual}
          onPreviewChange={(value) => handleSliderInput('terapias', value)}
          onRelease={() => setInteractiveSupport(null)}
          isPreviewing={interactiveSupport !== null}
        />
        <p className="inline-flex w-full items-center justify-end gap-1 text-[13px] opacity-75">
          <PawPrint size={13} className="text-violet-300/90" />
          {displayStats.terapiasActual}/{displayStats.terapiasMeta}
        </p>
      </div>

      <div id="impact-bar-residencias" className="scroll-mt-28 space-y-1">
        <div className="flex items-center text-[0.92rem] opacity-85">
          <span className="inline-flex items-center gap-2">
            <Palette size={14} className="text-amber-300/90" />
            {displayStats.residenciasHitosActivos}/3 talleres creativos por ciclo escolar.
          </span>
        </div>
        <ProgressBar
          value={displayBarValues.residencias}
          barClassName="bg-gradient-to-r from-amber-300 via-yellow-300 to-orange-400"
          maxValue={RESIDENCY_TRAMO_HUELLAS}
          currentValue={displayStats.residenciasActual}
          milestones={[17, 34, 51]}
          onPreviewChange={(value) => handleSliderInput('residencias', value)}
          onRelease={() => setInteractiveSupport(null)}
          isPreviewing={interactiveSupport !== null}
        />
        <p className="inline-flex w-full items-center justify-end gap-1 text-[13px] opacity-75">
          <PawPrint size={13} className="text-violet-300/90" />
          {displayStats.residenciasActual}/{displayStats.residenciasMeta}
        </p>
      </div>

      <div id="impact-bar-implementacionEscuelas" className="scroll-mt-28 space-y-1">
        <div className="flex items-center text-[0.92rem] opacity-85">
          <span className="inline-flex items-center gap-2">
            <Smartphone size={14} className="text-cyan-300/90" />
            {displayStats.appsHitosActivos}/5 escuelas atendidas por ciclo escolar.
          </span>
        </div>
        <ProgressBar
          value={displayBarValues.implementacionEscuelas}
          barClassName="bg-gradient-to-r from-indigo-300 via-blue-300 to-cyan-300"
          maxValue={SCHOOL_IMPLEMENTATION_TRAMO_HUELLAS}
          currentValue={displayStats.implementacionEscuelasActual}
          milestones={[75, 150, 225, 300, 375]}
          showUnlockMarker={displayStats.residenciasActual >= displayStats.residenciasMeta}
          onPreviewChange={(value) => handleSliderInput('implementacionEscuelas', value)}
          onRelease={() => setInteractiveSupport(null)}
          isPreviewing={interactiveSupport !== null}
        />
        <p className="inline-flex w-full items-center justify-end gap-1 text-[13px] opacity-75">
          <PawPrint size={13} className="text-violet-300/90" />
          {displayStats.implementacionEscuelasActual}/{displayStats.implementacionEscuelasMeta}
        </p>
      </div>

      <div id="impact-bar-universos" className="scroll-mt-28 space-y-1">
        <div className="flex items-center text-[0.92rem] opacity-85">
          <span className="inline-flex items-center gap-2">
            <Drama size={14} className="text-violet-300/90" />
            Fondo para expansión creativa
          </span>
        </div>
        <ProgressBar
          value={displayBarValues.universos}
          barClassName="bg-gradient-to-r from-violet-300 via-fuchsia-300 to-pink-400"
          maxValue={EXPANSION_START}
          currentValue={Math.min(displayStats.totalSupport, EXPANSION_START)}
          milestones={[Math.round(EXPANSION_START / 2), EXPANSION_START]}
          onPreviewChange={(value) => handleSliderInput('universos', value)}
          onRelease={() => setInteractiveSupport(null)}
          isPreviewing={interactiveSupport !== null}
        />
        <p className="text-xs opacity-65">
          ✨ A partir de la huella {EXPANSION_START_COPY}, cada huella se convierte en reinversión.
        </p>
      </div>

      <div className="space-y-2">
        <p className="text-md opacity-90">
          Faltan <strong>{displayStats.annualFaltan}</strong> huellas para completar todos los tramos.
        </p>
        <p className="text-sm opacity-80">
          Reinversión (excedente): <strong>+{displayStats.reinversion}</strong>
        </p>
      </div>
    </>
  );

  // 4) Renderizado
  return (
    <div className="relative mx-auto h-full max-w-xl text-center flex flex-col gap-6">
      {confettiBursts.map((burst) => (
        <ConfettiBurst key={burst} seed={burst} />
      ))}
      <div
        ref={impactPanelRef}
        className="relative flex flex-1 flex-col gap-4 overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-5 text-left text-slate-100"
      >
        {showOtherHuellaInfo ? (
          otherHuellaStorePreview
        ) : (
          <>
            <div className="relative pr-12">
              {counterToggleButton}
              {impactPanelHeading}
            </div>

            <div className="order-1">
              {summarySection}
            </div>

            <div className="order-2 space-y-4 sm:order-3">
              {simulatorSection}
            </div>

            <div className="order-3 sm:order-2">
              {ctaSection}
            </div>
          </>
        )}
      </div>
      {showAftercareOverlay ? (
        <div
          className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-black/82 px-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="aftercare-title"
        >
          <div className="w-full max-w-md rounded-3xl border border-white/20 bg-slate-950/95 p-6 text-center shadow-2xl">
            <p className="text-xs uppercase tracking-[0.22em] text-slate-400">
              {aftercareVariant === 'expansion' ? 'Fin de temporada.' : 'Estado de tu huella'}
            </p>
            {aftercareVariant === 'expansion' ? (
              <p className="mt-3 text-lg font-semibold text-white">17 · 51 · 375.</p>
            ) : null}
            <h3 id="aftercare-title" className="mt-4 text-2xl font-semibold text-white">
              {aftercareVariant === 'payment_success'
                ? 'Pago confirmado por Stripe.'
                : aftercareVariant === 'payment_processing'
                  ? 'Pago recibido. En verificación.'
                  : 'Meta mínima anual cumplida.'}
            </h3>
            <p className="mt-5 text-slate-200 leading-relaxed">
              {aftercareVariant === 'payment_success'
                ? user
                  ? 'Tu huella quedó registrada. Recibirás tu comprobante en el correo de esta cuenta. Si no se refleja al instante, se sincroniza en 1-3 minutos.'
                  : 'Tu huella quedó registrada y protegida con el correo que proporcionaste. Recibirás ahí el comprobante del pago.'
                : aftercareVariant === 'payment_processing'
                  ? 'No necesitas pagar de nuevo. Estamos validando tu aportación y, al confirmarse, recibirás tu factura en tu correo.'
                  : 'La obra respira.\nSola.\nY en comunidad.'}
            </p>
            {!user && aftercareVariant !== 'expansion' ? (
              <div className="mt-6 space-y-3">
                <button
                  type="button"
                  className="w-full rounded-xl bg-white/95 px-4 py-2 font-semibold text-black hover:bg-white"
                  onClick={handleOpenClaimLogin}
                >
                  Identificar mi huella
                </button>
                <button
                  type="button"
                  className="text-sm text-slate-400 underline decoration-white/20 underline-offset-4 transition hover:text-white"
                  onClick={() => setShowAftercareOverlay(false)}
                >
                  Ahora no
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="mt-6 w-full rounded-xl bg-white/95 px-4 py-2 font-semibold text-black hover:bg-white"
                onClick={() => {
                  setShowAftercareOverlay(false);
                  if (aftercareVariant === 'expansion') {
                    reachedExpansionRef.current = false;
                  }
                  if (aftercareAudioRef.current) {
                    aftercareAudioRef.current.pause();
                    aftercareAudioRef.current.currentTime = 0;
                  }
                }}
              >
                Entendido
              </button>
            )}
          </div>
        </div>
      ) : null}

    </div>
    
  );
};



export default CallToAction;
