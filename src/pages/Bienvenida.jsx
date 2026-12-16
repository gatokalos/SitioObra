import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import {
  setBienvenidaTransmediaIntent,
  setBienvenidaGatokensRevealPending,
  getBienvenidaFlowGoal,
  clearBienvenidaFlowGoal,
  clearBienvenidaPending,
  clearBienvenidaReturnPath,
  getBienvenidaReturnPath,
  markBienvenidaSeen,
  setBienvenidaReturnPath,
  setBienvenidaSkip,
  isBienvenidaQaAlwaysFreshUser,
} from '@/lib/bienvenida';
import { extractRecommendedAppId } from '@/lib/bienvenidaBridge';
import { guardarRecuerdoDelPrimerActo } from '@/lib/recuerdoDelPrimerActo';
import { ensureAnonId } from '@/lib/identity';
import { CATALOG, readResonanceProgress } from '@/lib/bitacoraShared';
import { pauseHeroAmbient } from '@/lib/heroAmbientAudio';
import {
  createTransmediaIdempotencyKey,
  registerTransmediaCreditEvent,
} from '@/services/transmediaCreditsService';
import { ArrowLeft } from 'lucide-react';
import LoginOverlay from '@/components/ContributionModal/LoginOverlay';

const BRIDGE_EVENT_REQUEST_AUTH_MODAL = 'bienvenida:request-auth-modal';
const BRIDGE_EVENT_AUTH_SUCCESS = 'sitioobra:auth-success';
const BRIDGE_AUTH_STORAGE_KEY = 'gatoencerrado:bienvenida-bridge-auth:v1';
const BRIDGE_EVENT_REQUEST_TRAZOS = 'bienvenida:request-trazos';
const BRIDGE_EVENT_TRAZOS_ERROR = 'sitioobra:trazos-error';
const GATO_API_URL = (import.meta.env.VITE_OBRA_API_URL ?? 'https://api.gatoencerrado.ai').replace(/\/+$/, '');

const getSiteBridgeOrigin = () => {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  const configured = import.meta.env.VITE_SITE_URL;
  if (typeof configured === 'string' && configured.trim()) {
    try {
      return new URL(configured).origin;
    } catch {}
  }
  return 'https://universo.gatoencerrado.org';
};

const withGatokensRevealParam = (path = '/') => {
  const rawPath = typeof path === 'string' && path.trim() ? path.trim() : '/';
  try {
    const base = typeof window !== 'undefined' ? window.location.origin : 'https://gatoencerrado.local';
    const url = new URL(rawPath, base);
    url.searchParams.set('gatokens', 'reveal');
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    const [pathAndSearch, hash = ''] = rawPath.split('#');
    const [pathname = '/', search = ''] = pathAndSearch.split('?');
    const params = new URLSearchParams(search);
    params.set('gatokens', 'reveal');
    return `${pathname || '/'}?${params.toString()}${hash ? `#${hash}` : ''}`;
  }
};

const Bienvenida = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [cabinaReached, setCabinaReached] = useState(false);
  const [journeyStarted, setJourneyStarted] = useState(false);
  const [entradaPasada, setEntradaPasada] = useState(false);
  const [showLoginOverlay, setShowLoginOverlay] = useState(false);
  const iframeRef = useRef(null);
  const pendingBridgeAuthRef = useRef(null);
  const journeyStartedRef = useRef(false);
  const cabinaReachedRef = useRef(false);
  const baseUrl = useMemo(() => {
    const raw = import.meta.env.VITE_BIENVENIDA_URL ?? import.meta.env.VITE_ORACULO_URL ?? '';
    return raw ? raw.replace(/\/+$/, '') : '';
  }, []);
  const OPEN_TRANSMEDIA_EVENT = 'bienvenida:open-transmedia';
  const flowGoal = useMemo(() => {
    const params = new URLSearchParams(location.search || '');
    return params.get('goal') || getBienvenidaFlowGoal() || '';
  }, [location.search]);

  const bienvenidaOrigin = useMemo(() => {
    if (!baseUrl) return '';
    try {
      return new URL(baseUrl).origin;
    } catch {
      return '';
    }
  }, [baseUrl]);

  // Frozen on mount: user login mid-flow must NOT reload the iframe.
  const [iframeSrc] = useState(() => {
    if (!baseUrl) return '';
    const url = new URL(baseUrl);
    const isQaAlwaysFreshUser = isBienvenidaQaAlwaysFreshUser(user?.id);
    if (user?.id) {
      url.searchParams.set('user_id', user.id);
    }
    if (user?.email) {
      url.searchParams.set('email', user.email);
    }
    if (flowGoal) {
      url.searchParams.set('goal', flowGoal);
    }
    // El identificador de este navegador en el sitio. La Bienvenida vive en
    // otro dominio y no puede leerlo; lo anota en lo que registra para seguir
    // a la misma persona hasta sus recorridos (Carlos, 1 oct 2026).
    const sitioAnonId = ensureAnonId();
    if (sitioAnonId) {
      url.searchParams.set('sitio_anon_id', sitioAnonId);
    }
    // La forma que la persona ya eligió en el Segundo acto antes de hacer el
    // Primer acto (Carlos, 14 dic 2026): con ella, la Bienvenida cambia la
    // primera ficha («Ya elegiste una forma…») y al final guarda si la del gato
    // coincidió. Es la marca que pone el botón de la tarjeta (FORMA_ELEGIDA_KEY
    // en Transmedia.jsx); si no la hay, la forma que de verdad empezó, la más
    // reciente (15 dic 2026: quien hace una forma y toma la pausa).
    try {
      const empezada = CATALOG
        .map((forma) => ({ forma, progreso: readResonanceProgress(forma.key) }))
        .filter(({ progreso }) => progreso.l1Done)
        .sort((a, b) => (Date.parse(b.progreso.record.l1) || Number(b.progreso.record.l1) || 0) - (Date.parse(a.progreso.record.l1) || Number(a.progreso.record.l1) || 0))[0]?.forma.showcase ?? null;
      const formaElegida = window.localStorage.getItem('gatoencerrado:forma-elegida') || empezada;
      const yaHizoElPrimerActo = window.localStorage.getItem('gatoencerrado:bienvenida-completed') === '1';
      if (formaElegida && !yaHizoElPrimerActo) {
        url.searchParams.set('forma_elegida', formaElegida);
      }
    } catch { /* sin almacenamiento */ }
    const siteOrigin = getSiteBridgeOrigin();
    url.searchParams.set('site_origin', siteOrigin);
    url.searchParams.set('siteOrigin', siteOrigin);
    url.searchParams.set('parent_origin', siteOrigin);
    url.searchParams.set('parentOrigin', siteOrigin);
    url.searchParams.set('target_origin', siteOrigin);
    url.searchParams.set('targetOrigin', siteOrigin);
    if (isQaAlwaysFreshUser) {
      url.searchParams.set('qa_fresh', '1');
    }
    return url.toString();
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    delete document.documentElement.dataset.bienvenidaFade;
    pauseHeroAmbient();
  }, []);

  const clearPendingBridgeAuth = useCallback(() => {
    pendingBridgeAuthRef.current = null;
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.removeItem(BRIDGE_AUTH_STORAGE_KEY);
    } catch {}
  }, []);

  const storePendingBridgeAuth = useCallback((payload) => {
    pendingBridgeAuthRef.current = payload;
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem(BRIDGE_AUTH_STORAGE_KEY, JSON.stringify(payload));
    } catch {}
  }, []);

  const postBridgeReply = useCallback(
    (type, payload = {}) => {
      if (typeof window === 'undefined' || !bienvenidaOrigin) return false;
      const targetWindow = iframeRef.current?.contentWindow;
      if (!targetWindow) return false;
      try {
        targetWindow.postMessage({ type, payload }, bienvenidaOrigin);
        return true;
      } catch (error) {
        console.warn('[sitioobra-bridge] failed posting reply', { type, error });
        return false;
      }
    },
    [bienvenidaOrigin]
  );

  const flushBridgeAuthSuccess = useCallback(() => {
    if (!user || !pendingBridgeAuthRef.current) return false;
    const pending = pendingBridgeAuthRef.current;
    const didPost = postBridgeReply(BRIDGE_EVENT_AUTH_SUCCESS, {
      appId: pending.appId ?? null,
      selectedAppId: pending.appId ?? null,
      source: 'sitioobra-bienvenida',
      userId: user.id ?? null,
      userEmail: user.email ?? null,
    });
    if (didPost) {
      clearPendingBridgeAuth();
    }
    return didPost;
  }, [clearPendingBridgeAuth, postBridgeReply, user]);

  const handleFinish = useCallback(() => {
    if (!user) {
      setBienvenidaSkip();
    } else {
      markBienvenidaSeen(user.id);
    }
    clearBienvenidaPending();
    const returnPath = getBienvenidaReturnPath() || '/';
    clearBienvenidaReturnPath();
    clearBienvenidaFlowGoal();
    navigate(returnPath, { replace: true });
  }, [navigate, user]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.sessionStorage.getItem(BRIDGE_AUTH_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') {
        window.sessionStorage.removeItem(BRIDGE_AUTH_STORAGE_KEY);
        return;
      }
      pendingBridgeAuthRef.current = parsed;
    } catch {}
  }, []);

  useEffect(() => {
    flushBridgeAuthSuccess();
  }, [flushBridgeAuthSuccess]);

  useEffect(() => {
    if (user && showLoginOverlay) {
      setShowLoginOverlay(false);
    }
  }, [user, showLoginOverlay]);

  useEffect(() => {
    const handleMessage = (event) => {
      if (!event?.data) return;
      if (typeof event.data !== 'object') return;
      if (!bienvenidaOrigin || event.origin !== bienvenidaOrigin) return;
      const { type } = event.data;
      const payload = event.data?.payload;
      const payloadAppId = extractRecommendedAppId(payload);
      console.info('[sitioobra-bridge] received', {
        type,
        origin: event.origin,
        appId: payloadAppId || null,
      });
      if (type === BRIDGE_EVENT_REQUEST_AUTH_MODAL) {
        const pendingPayload = {
          appId: payloadAppId || null,
          requestedAt: Date.now(),
        };
        storePendingBridgeAuth(pendingPayload);

        if (user) {
          flushBridgeAuthSuccess();
          return;
        }

        setShowLoginOverlay(true);
        return;
      }
      if (type === 'bienvenida:entrance-passed') {
        setEntradaPasada(true);
        return;
      }
      if (type === 'bienvenida:journey-started') {
        journeyStartedRef.current = true;
        setJourneyStarted(true);
        return;
      }
      if (type === 'bienvenida:cabina-reached') {
        cabinaReachedRef.current = true;
        setCabinaReached(true);
        return;
      }
      if (type === 'bienvenida:gatokens-update') {
        const value = Number(event.data?.gatokens ?? payload?.gatokens ?? event.data?.balance ?? payload?.balance);
        if (Number.isFinite(value) && value > 0) {
          if (!journeyStartedRef.current || !cabinaReachedRef.current) {
            console.warn('[sitioobra-bridge] Ignoramos GATokens de bienvenida sin recorrido confirmado.', {
              journeyStarted: journeyStartedRef.current,
              cabinaReached: cabinaReachedRef.current,
            });
            return;
          }

          (async () => {
            const { state, error } = await registerTransmediaCreditEvent({
              eventKey: 'bienvenida_reward:umbral',
              amount: Math.max(Math.trunc(value), 0),
              oncePerIdentity: true,
              metadata: {
                source: 'bienvenida:gatokens-update',
                journeyStarted: true,
                cabinaReached: true,
              },
              idempotencyKey: createTransmediaIdempotencyKey('bienvenida_reward:umbral'),
            });
            if (error) {
              console.warn('[sitioobra-bridge] No pudimos registrar GATokens de bienvenida:', error);
              return;
            }

            const ledgerBalance = Number(state?.available_tokens);
            const nextBalance = Number.isFinite(ledgerBalance)
              ? Math.max(Math.trunc(ledgerBalance), 0)
              : Math.max(Math.trunc(value), 0);
            try {
              window.localStorage.setItem('gatoencerrado:gatokens-available', String(nextBalance));
              window.localStorage.setItem('gatoencerrado:bienvenida-completed', '1');
              window.dispatchEvent(
                new CustomEvent('gatoencerrado:gatokens-balance-update', {
                  detail: { balance: nextBalance, state, source: 'bienvenida' },
                })
              );
            } catch {}
            setBienvenidaGatokensRevealPending({
              ...((payload && typeof payload === 'object') ? payload : {}),
              balance: nextBalance,
              isUmbral: true,
              source: 'bienvenida:gatokens-update',
            });
            setBienvenidaReturnPath(withGatokensRevealParam(getBienvenidaReturnPath() || '/'));
          })();
        }
        return;
      }
      if (type === 'bienvenida:close' || type === 'bienvenida:done') {
        handleFinish();
        return;
      }
      if (type === OPEN_TRANSMEDIA_EVENT) {
        if (flowGoal === 'subscription') {
          handleFinish();
          return;
        }
        const normalizedPayload = payload && typeof payload === 'object'
          ? { ...payload, isUmbral: payload.isUmbral !== false }
          : { isUmbral: true };
        if (normalizedPayload && typeof normalizedPayload === 'object') {
          // El recuerdo para la tarjeta de la Tercera llamada (8 dic 2026).
          guardarRecuerdoDelPrimerActo(normalizedPayload);
          setBienvenidaTransmediaIntent(normalizedPayload);
          setBienvenidaGatokensRevealPending({
            ...normalizedPayload,
            source: 'bienvenida:open-transmedia',
          });
          if (normalizedPayload.obraPregunta && typeof normalizedPayload.obraPregunta === 'string') {
            try {
              window.localStorage.setItem(
                'gatoencerrado:provoca-draft',
                JSON.stringify({ quote: normalizedPayload.obraPregunta.trim() })
              );
            } catch {}
          }
        }
        const returnPath = getBienvenidaReturnPath() || '/';
        const returnPathClean = String(returnPath).split('#')[0].split('?')[0] || '/';
        setBienvenidaReturnPath(withGatokensRevealParam(returnPathClean));
        handleFinish();
      }
      if (type === BRIDGE_EVENT_REQUEST_TRAZOS) {
        const { texto_oracular, personaje_id } = payload ?? {};
        if (!texto_oracular || !personaje_id) {
          postBridgeReply(BRIDGE_EVENT_TRAZOS_ERROR, { message: 'Faltan datos para la transformación.' });
          return;
        }
        const userId = user?.id ?? payload?.usuario_id ?? null;
        fetch(`${GATO_API_URL}/api/transformar`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ texto_oracular, personaje_id, usuario_id: userId }),
        })
          .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
          .then(({ ok, data }) => {
            if (!ok || !data?.id) {
              const msg = typeof data?.error === 'string' ? data.error : 'No pudimos transformar tu perfil.';
              postBridgeReply(BRIDGE_EVENT_TRAZOS_ERROR, { message: msg });
              return;
            }
            navigate(`/trazos?transformacion=${encodeURIComponent(data.id)}&personaje=${encodeURIComponent(personaje_id)}`);
          })
          .catch(() => {
            postBridgeReply(BRIDGE_EVENT_TRAZOS_ERROR, { message: 'Error de red al transformar.' });
          });
        return;
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [bienvenidaOrigin, flowGoal, flushBridgeAuthSuccess, handleFinish, navigate, postBridgeReply, storePendingBridgeAuth, user]);

  return (
    <div className="fixed inset-0 z-50 bg-black">
      <div className="absolute inset-0">
        {iframeSrc ? (
          <iframe
            ref={iframeRef}
            // Nombre del marco: algunos navegadores lo muestran al pasar el cursor;
            // en pantalla el visitante solo lee «Primer acto» (12 nov 2026).
            title="Primer acto"
            src={iframeSrc}
            className="h-full w-full border-0"
            allow="camera; microphone; fullscreen; web-share; clipboard-write"
            onLoad={() => {
              postBridgeReply('sitioobra:bridge-config', {
                siteOrigin: getSiteBridgeOrigin(),
                parentOrigin: getSiteBridgeOrigin(),
                targetOrigin: getSiteBridgeOrigin(),
              });
              flushBridgeAuthSuccess();
            }}
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center text-slate-200">
            Falta configurar `VITE_BIENVENIDA_URL` o `VITE_ORACULO_URL`.
          </div>
        )}
      </div>
      {/* La flecha de regreso en lugar de «Cerrar», con el mismo estilo, y solo
          en la primera ficha, la de la bolsa: el Primer acto avisa al pasar la
          entrada (Carlos, 8 dic 2026). */}
      <button
        type="button"
        onClick={handleFinish}
        disabled={entradaPasada || journeyStarted}
        aria-label="Volver"
        className="absolute right-6 pwa-safe-top z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/60 text-white hover:bg-black/80 disabled:pointer-events-none disabled:opacity-0 transition-opacity duration-300"
        style={{ '--pwa-safe-top-gap': '1.5rem' }}
      >
        <ArrowLeft size={16} aria-hidden="true" />
      </button>
      {showLoginOverlay && <LoginOverlay onClose={() => setShowLoginOverlay(false)} />}
    </div>
  );
};

// El Primer acto es de un solo uso (Carlos, 8 dic 2026: «dejar el primer acto
// para un solo uso»). Quien ya lo hizo en este navegador va al Segundo acto, como
// la puerta de «Ir a las escenas» del programa de mano. Para ensayarlo otra vez:
// `/primeracto?otraVez=1`, o el panel «Ensayo» en local.
const PrimerActoDeUnSoloUso = () => {
  const location = useLocation();
  // Se decide al llegar, una sola vez: la marca se pone a mitad del recorrido
  // (cuando la base confirma la recompensa) y no debe sacar a nadie del suyo.
  const [alLlegar] = useState(() => {
    let yaLoHizo = false;
    try { yaLoHizo = window.localStorage.getItem('gatoencerrado:bienvenida-completed') === '1'; } catch { yaLoHizo = false; }
    const otraVez = new URLSearchParams(location.search).get('otraVez') === '1';
    return yaLoHizo && !otraVez;
  });
  if (alLlegar) {
    if (typeof document !== 'undefined') delete document.documentElement.dataset.bienvenidaFade;
    return <Navigate to={{ pathname: '/', hash: '#transmedia' }} replace />;
  }
  return <Bienvenida />;
};

export default PrimerActoDeUnSoloUso;
