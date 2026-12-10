import React, { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useHeroTituloAlCentro } from '@/hooks/useHeroTituloAlCentro';
import { useTransicionesAlEje } from '@/hooks/useTransicionesAlEje';
import { CONTACTO_EVENTO, leerContactoAbierto, recordarContactoAbierto } from '@/lib/contacto';

const CREDITOS_SESION = 'gatoencerrado:creditos-revealed-session';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import ArticleDrawerAlPedirlo from '@/components/ArticleDrawerAlPedirlo';
import Header from '@/components/Header';
import Hero from '@/components/Hero';
import SectionErrorBoundary from '@/components/SectionErrorBoundary';
import Footer from '@/components/Footer';
const NextShow = lazy(() => import('@/components/NextShow'));
const Contact = lazy(() => import('@/components/Contact'));
import { useBlogPosts } from '@/hooks/useBlogPosts';
import { useEmailRedirect } from '@/hooks/useEmailRedirect';
import LoginToast from '@/components/LoginToast';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import RecorridoDeLaCuenta from '@/components/RecorridoDeLaCuenta';
import { safeGetItem, safeRemoveItem, safeSetItem } from '@/lib/safeStorage';
import { markIntermedioVisto } from '@/lib/intermedio';
import { vigilarAppInstalada } from '@/lib/registroSitio';
import { agrandarLaVentanaDeLaApp } from '@/lib/pwaDetection';
import PortalGuard from '@/components/PortalGuard';
import {
  readBeforeLeavingRevealedFromSession,
  readSceneStartsActivated,
  recordHeroBrowserActivity,
  readObraDestacadaRevealedFromSession,
  writeBeforeLeavingRevealedToSession,
  writeObraDestacadaRevealedToSession,
} from '@/lib/heroActivation';
import { irALaReplica, laReplicaEstaASuAltura, VOLVER_A_LA_REPLICA_KEY } from '@/lib/llegadaALaReplica';
import { SEGUNDO_ACTO_SIN_PRIMER_ACTO } from '@/lib/segundoActoAbierto';

const pageTitle = '#GatoEncerrado — La obra que ocurre en ti';
const pageDescription =
  'Una experiencia narrativa interactiva sobre el encierro mental. Nueve formas —teatro, novela, cine, cerámica, sonido— y una misma pregunta que las atraviesa.';
const TRANSMEDIA_UNLOCK_STORAGE_KEY = 'gatoencerrado:transmedia-unlocked:v1';
const CURATORIA_UNLOCK_STORAGE_KEY = 'gatoencerrado:curadoria-unlocked:v1';
// Misma clave que ya escriben Bienvenida.jsx y MiniverseModal.jsx al completar
// la experiencia — antes App.jsx nunca la leía, así que hasCompletedTerceraLlamada
// se reseteaba en cada recarga aunque el usuario ya hubiera cruzado el umbral.
const BIENVENIDA_COMPLETED_STORAGE_KEY = 'gatoencerrado:bienvenida-completed';
const TRANSMEDIA_FOCUS_KEYS = ['focus', 'appId', 'app_id', 'recommended_app_id'];
const IS_UI_LAB_ENABLED =
  import.meta.env.DEV ||
  ['1', 'true', 'yes', 'on'].includes(String(import.meta.env.VITE_UI_LAB || '').toLowerCase());
const About = lazy(() => import('@/components/About'));
const ProvocaSection = lazy(() =>
  import('@/components/About').then((module) => ({ default: module.ProvocaSection }))
);
const CreatorWelcomeSection = lazy(() => import('@/components/CreatorWelcomeSection'));
const loadTransmedia = () => import('@/components/Transmedia');
const Transmedia = lazy(loadTransmedia);
const MiniverseInlineSection = lazy(() => import('@/components/MiniverseInlineSection'));
const Team = lazy(() => import('@/components/Team'));
const Instagram = lazy(() => import('@/components/Instagram'));
const TemporadasEscenicas = lazy(() => import('@/components/TemporadasEscenicas'));
const BlogContributionPrompt = lazy(() => import('@/components/BlogContributionPrompt'));
const Blog = lazy(() => import('@/components/Blog'));
const Bienvenida = lazy(() => import('@/pages/Bienvenida'));
const Trazos = lazy(() => import('@/pages/Trazos'));
const Autoficcion = lazy(() => import('@/pages/Autoficcion'));
const PortalLiteratura = lazy(() => import('@/pages/PortalLiteratura'));
const PortalArtesanias = lazy(() => import('@/pages/PortalArtesanias'));
const PortalVoz = lazy(() => import('@/pages/PortalVoz'));
const PortalMovimiento = lazy(() => import('@/pages/PortalMovimiento'));
const PortalGraficos = lazy(() => import('@/pages/PortalGraficos'));
const PortalCine = lazy(() => import('@/pages/PortalCine'));
const PortalSonoridades = lazy(() => import('@/pages/PortalSonoridades'));
const PortalJuegos = lazy(() => import('@/pages/PortalJuegos'));
const PortalOraculo = lazy(() => import('@/pages/PortalOraculo'));
const PortalEncuentros = lazy(() => import('./pages/PortalEncuentros.jsx'));
const BitacoraLanding = lazy(() => import('./pages/BitacoraLanding.jsx'));
const LabHuella = lazy(() => import('@/pages/LabHuella'));
const BlogPostPage = lazy(() => import('@/pages/BlogPostPage'));
// Panel de ensayo (14 nov 2026): solo existe en Vite DEV; en producción ni se
// descarga. Va aquí y no en la galería porque la galería no se dibuja mientras
// el visitante no trae su pase.
const EnsayoDeVisitante = import.meta.env.DEV ? lazy(() => import('@/components/dev/EnsayoDeVisitante')) : null;

const LegacyBienvenidaRedirect = () => {
  const location = useLocation();
  return (
    <Navigate
      to={{ pathname: '/primeracto', search: location.search, hash: location.hash }}
      replace
    />
  );
};

const SectionFallback = ({ id, minHeight = 320 }) => (
  <section id={id} className="relative" style={{ minHeight }}>
    <div className="container mx-auto px-6 py-12">
      <div className="h-28 rounded-2xl border border-white/10 bg-black/20" />
    </div>
  </section>
);

const RouteFallback = () => (
  <div className="min-h-screen bg-[#050507]" />
);

const PortalErrorFallback = () => (
  <div className="min-h-screen bg-[#050507] flex flex-col items-center justify-center gap-6 px-6 text-center">
    <p className="text-slate-300 text-base">Esta sección no pudo cargar.</p>
    <a href="/" className="text-slate-400 underline underline-offset-4 text-sm hover:text-white transition-colors">
      Volver al inicio
    </a>
  </div>
);

const DeferredSection = ({
  children,
  fallback,
  rootMargin = '600px 0px',
  idleDelayMs = 3000,
}) => {
  const mountRef = useRef(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (isReady) return undefined;
    if (typeof window === 'undefined') {
      setIsReady(true);
      return undefined;
    }

    let observer = null;
    let timeoutId = null;
    let idleId = null;
    let isMounted = true;

    const reveal = () => {
      if (!isMounted) return;
      setIsReady(true);
    };

    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(reveal, { timeout: idleDelayMs });
    } else {
      timeoutId = window.setTimeout(reveal, idleDelayMs);
    }

    if (typeof window.IntersectionObserver === 'function' && mountRef.current) {
      observer = new window.IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          reveal();
          observer.disconnect();
        },
        { rootMargin, threshold: 0.01 },
      );
      observer.observe(mountRef.current);
    }

    return () => {
      isMounted = false;
      if (observer) observer.disconnect();
      if (timeoutId) window.clearTimeout(timeoutId);
      if (idleId && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
    };
  }, [idleDelayMs, isReady, rootMargin]);

  return <div ref={mountRef}>{isReady ? children : fallback}</div>;
};

const BlogSection = ({ showBuscador = false }) => {
  const blogData = useBlogPosts();

  return <Blog posts={blogData.posts} isLoading={blogData.isLoading} error={blogData.error} showBuscador={showBuscador} />;
};

const HERO_GUEST_CABINA_DESKTOP_ONCE_SRC = '/assets/gato-cabina-desktop-crt-once-v1.webp';
const HERO_GUEST_CABINA_DESKTOP_STATIC_SRC = '/assets/gato-cabina-desktop-crt-v1.webp';
const HERO_GUEST_CABINA_MOBILE_STATIC_SRC = '/assets/gato-cabina-mobile-crt-v1.webp';

const HERO_BACKGROUND_VARIANTS = {
  guest: {
    alt: 'Cabina de adivinación con cortinas rojas y un gato dentro',
    src: HERO_GUEST_CABINA_DESKTOP_STATIC_SRC,
    className: 'absolute inset-0 h-full w-full object-cover',
    style: {
      opacity: 0.44,
      filter: 'contrast(80%) brightness(100%) saturate(96%)',
      objectPosition: '50% 28%',
      transform: 'translateY(var(--hero-cabina-shift, 7.5%)) scale(1.1)',
    },
  },
  authenticated: {
    alt: 'Textura de telón de teatro de terciopelo oscuro',
    src: '/assets/bg-logo.png',
    className: 'absolute inset-0 h-full w-full object-cover mix-blend-pin-light',
    style: {
      opacity: 0.19,
      filter: 'contrast(25%) brightness(75%)',
    },
  },
};

const HERO_GUEST_SOFT_FOCUS_MASK =
  'radial-gradient(ellipse 34% 42% at 50% 43%, rgba(0,0,0,0.98) 0%, rgba(0,0,0,0.94) 42%, rgba(0,0,0,0) 76%)';
const HERO_GUEST_CABINA_IDLE_OPACITY = 0;
// El gato de la cabina encendida se veía muy oscuro en teléfono (Carlos,
// 22 nov 2026): el sitio no lee la luz del entorno, y el brillo automático y
// las pantallas que tragan los tonos oscuros lo apagaban. Se le dio más luz
// (antes 0.33 y contrast(78%) brightness(78%) saturate(74%)). Desde el 23 nov
// 2026 la misma luz en todas las pantallas: «que el brillo que le aumentamos
// se mantenga homogéneo en todas las pantallas». Y con contraste real
// (100 %, antes 86 %; Carlos, 23 nov 2026): el ensueño lo dan la opacidad y
// el halo borroso, no el contraste; los negros quedan más limpios.
const HERO_GUEST_CABINA_REVEALED_OPACITY = 0.52;
const HERO_GUEST_CABINA_REVEALED_FILTER = 'contrast(100%) brightness(100%) saturate(82%)';

const HeroBackground = ({ isAuthenticated = false }) => {
  const [opacity, setOpacity] = useState(1);
  // Misma regla que Hero.jsx: la PWA instalada arranca con la escena
  // revelada, sin la ceremonia de activación (Carlos, 2026-08-19).
  const [isHeroSceneRevealed, setIsHeroSceneRevealed] = useState(
    () => readSceneStartsActivated()
  );
  const backgroundVariant = isAuthenticated
    ? HERO_BACKGROUND_VARIANTS.authenticated
    : HERO_BACKGROUND_VARIANTS.guest;
  const isGuestCabina = !isAuthenticated;
  const guestCabinaOpacity = isHeroSceneRevealed
    ? HERO_GUEST_CABINA_REVEALED_OPACITY
    : HERO_GUEST_CABINA_IDLE_OPACITY;
  const backgroundImageOpacity = isGuestCabina
    ? guestCabinaOpacity
    : backgroundVariant.style.opacity;
  const backgroundImageFilter = isGuestCabina
    ? isHeroSceneRevealed
      ? HERO_GUEST_CABINA_REVEALED_FILTER
      : 'contrast(68%) brightness(46%) saturate(58%) blur(1px)'
    : backgroundVariant.style.filter;
  const stageVeilOpacity = isGuestCabina
    ? isHeroSceneRevealed ? 0.14 : 1
    : isHeroSceneRevealed ? 1 : 0;
  const softFocusOpacity = isHeroSceneRevealed ? 0.2 : 0;

  useEffect(() => {
    const FADE_DISTANCE = 900;
    let ticking = false;

    const updateOpacity = () => {
      if (document.documentElement.dataset.bienvenidaFade === 'true') {
        setOpacity(0);
        ticking = false;
        return;
      }
      if (document.documentElement.dataset.miniverseOpen === 'true') {
        setOpacity(1);
      } else {
        const nextOpacity = Math.max(0, 1 - window.scrollY / FADE_DISTANCE);
        setOpacity(nextOpacity);
      }
      ticking = false;
    };

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateOpacity);
        ticking = true;
      }
    };

    updateOpacity();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const onActivated = () => setIsHeroSceneRevealed(true);
    const onDeactivated = () => setIsHeroSceneRevealed(false);
    window.addEventListener('gatoencerrado:audio-activated', onActivated);
    window.addEventListener('gatoencerrado:audio-deactivated', onDeactivated);
    return () => {
      window.removeEventListener('gatoencerrado:audio-activated', onActivated);
      window.removeEventListener('gatoencerrado:audio-deactivated', onDeactivated);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none" style={{ opacity, transition: 'opacity 0.45s ease' }}>
      <div className="absolute inset-0 bg-black">
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-0 left-0 w-1/2 h-1/2 bg-gradient-to-br from-pink-900/50 via-transparent to-transparent blur-4xl"></div>
          <div className="absolute bottom-0 right-0 w-1/2 h-1/2 bg-gradient-to-tl from-purple-700/60 via-transparent to-transparent blur-3xl"></div>
        </div>
        {isGuestCabina ? (
          <picture>
            <source
              media="(prefers-reduced-motion: reduce) and (max-width: 767px)"
              srcSet={HERO_GUEST_CABINA_MOBILE_STATIC_SRC}
            />
            <source
              media="(prefers-reduced-motion: reduce)"
              srcSet={HERO_GUEST_CABINA_DESKTOP_STATIC_SRC}
            />
            <source media="(max-width: 767px)" srcSet={HERO_GUEST_CABINA_MOBILE_STATIC_SRC} />
            <img
              className={`${backgroundVariant.className} hero-guest-cabina`}
              style={{
                ...backgroundVariant.style,
                opacity: backgroundImageOpacity,
                filter: backgroundImageFilter,
                transition: 'opacity 2.2s ease, filter 2.2s ease',
              }}
              alt={backgroundVariant.alt}
              src={isHeroSceneRevealed
                ? HERO_GUEST_CABINA_DESKTOP_ONCE_SRC
                : HERO_GUEST_CABINA_DESKTOP_STATIC_SRC}
              loading="eager"
              decoding="async"
              fetchPriority="high"
            />
          </picture>
        ) : (
          <img
            className={backgroundVariant.className}
            style={{
              ...backgroundVariant.style,
              opacity: backgroundImageOpacity,
              filter: backgroundImageFilter,
              transition: 'opacity 2.2s ease, filter 2.2s ease',
            }}
            alt={backgroundVariant.alt}
            src={backgroundVariant.src}
            decoding="async"
          />
        )}
        {/* Velo escénico: antes del clic oculta la cabina; después se abre la escena. */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: 'rgba(0,0,0,0.42)',
            opacity: stageVeilOpacity,
            transition: 'opacity 2.2s ease',
          }}
        />
        {!isAuthenticated ? (
          <>
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-[clamp(9rem,28vh,18rem)]"
              style={{
                background:
                  'linear-gradient(rgba(2, 3, 10, 0.98) 0%, rgba(2, 3, 10, 0.94) 10%, rgba(2, 3, 10, 0.78) 23%, rgba(2, 3, 10, 0.22) 68%, rgba(2, 3, 10, 0) 100%)',
              }}
            />
            <picture>
              <source media="(max-width: 767px)" srcSet={HERO_GUEST_CABINA_MOBILE_STATIC_SRC} />
              <img
                className="hero-guest-cabina absolute inset-0 h-full w-full object-cover pointer-events-none"
                style={{
                  ...backgroundVariant.style,
                  opacity: softFocusOpacity,
                  filter: isHeroSceneRevealed
                    ? 'blur(18px) brightness(34%) saturate(82%)'
                    : 'blur(18px) brightness(22%) saturate(68%)',
                  WebkitMaskImage: HERO_GUEST_SOFT_FOCUS_MASK,
                  maskImage: HERO_GUEST_SOFT_FOCUS_MASK,
                  transition: 'opacity 2.2s ease, filter 2.2s ease',
                }}
                alt=""
                aria-hidden="true"
                src={HERO_GUEST_CABINA_DESKTOP_STATIC_SRC}
                loading="lazy"
                decoding="async"
                fetchPriority="low"
              />
            </picture>
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, rgba(2,3,10,0.62) 0%, rgba(2,3,10,0.18) 24%, rgba(2,3,10,0.08) 38%, rgba(2,3,10,0.08) 62%, rgba(2,3,10,0.18) 76%, rgba(2,3,10,0.62) 100%)',
              }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 38%, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 18%, rgba(2,3,10,0) 42%)',
              }}
            />
          </>
        ) : null}
      </div>
    </div>
  );
};

const BienvenidaGate = () => null;

const HashAnchorScroller = () => {
  const location = useLocation();

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const hasPortalScrollRestore = Number.isFinite(Number(location.state?.portalRestoreScrollY));
    if (hasPortalScrollRestore) return undefined;
    const rawHash = location.hash || '';
    if (!rawHash.startsWith('#') || rawHash.length < 2) return undefined;

    const [rawAnchor, rawHashQuery = ''] = rawHash.split('?');
    const isEditorialFocusLink = rawAnchor === '#dialogo-critico'
      && new URLSearchParams(rawHashQuery).has('focus');
    // Blog selecciona la línea y desplaza al comienzo real de los artículos.
    // Si este observador también corrige el ancla, ambos scrolls se persiguen
    // y producen el rebote que se percibe sobre todo en móvil.
    if (isEditorialFocusLink) return undefined;

    const anchorId = decodeURIComponent(rawAnchor.slice(1));
    let retries = 0;
    let timerId = null;
    let userHasScrolled = false;

    const onUserScroll = () => { userHasScrolled = true; };

    const scrollToAnchor = () => {
      const target = document.getElementById(anchorId);
      if (!target) return false;
      // La Réplica llega siempre a la misma altura, la del fondo del pozo
      // (Carlos, 1 dic 2026).
      if (anchorId === 'provoca' && irALaReplica()) return true;
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return true;
    };

    const opts = { passive: true, once: true };
    window.addEventListener('wheel', onUserScroll, opts);
    window.addEventListener('touchmove', onUserScroll, opts);

    if (!scrollToAnchor()) {
      // Element not in DOM yet — retry until found (up to 2s)
      timerId = window.setInterval(() => {
        retries += 1;
        if (scrollToAnchor() || retries >= 20) {
          window.clearInterval(timerId);
        }
      }, 100);
    } else {
      // Element found but deferred sections above may shift layout — watch for drift
      timerId = window.setInterval(() => {
        retries += 1;
        if (userHasScrolled || retries >= 50) {
          window.clearInterval(timerId);
          return;
        }
        const target = document.getElementById(anchorId);
        if (!target) return;
        if (anchorId === 'provoca') {
          if (!laReplicaEstaASuAltura(8)) irALaReplica();
          return;
        }
        const { top } = target.getBoundingClientRect();
        if (Math.abs(top) > 80) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    }

    return () => {
      if (timerId) window.clearInterval(timerId);
      window.removeEventListener('wheel', onUserScroll);
      window.removeEventListener('touchmove', onUserScroll);
    };
  }, [location.hash, location.pathname, location.state]);

  return null;
};

const getLocationHashAnchor = (locationLike) => {
  const rawHash = String(locationLike?.hash || '');
  if (!rawHash.startsWith('#')) return '';
  const [hashAnchor] = rawHash.split('?');
  return decodeURIComponent(hashAnchor.slice(1)).trim().toLowerCase();
};

const hasFocusParams = (params) =>
  TRANSMEDIA_FOCUS_KEYS.some((key) => {
    const value = params.get(key);
    return typeof value === 'string' && value.trim().length > 0;
  });

const hasTransmediaDeepLinkIntent = (locationLike) => {
  const hashAnchor = getLocationHashAnchor(locationLike);
  if (hashAnchor === 'transmedia' || hashAnchor === 'apoya') {
    return true;
  }

  const hashRaw = String(locationLike?.hash || '');
  const [, hashQuery = ''] = hashRaw.split('?');
  if (hashAnchor === 'transmedia' && hashQuery) {
    const hashParams = new URLSearchParams(hashQuery);
    if (hasFocusParams(hashParams)) {
      return true;
    }
  }

  const searchParams = new URLSearchParams(locationLike?.search || '');
  return hasFocusParams(searchParams) || Boolean(searchParams.get('miniverso'));
};

const hasCuradoriaDeepLinkIntent = (locationLike) => {
  const pathname = String(locationLike?.pathname || '');
  if (pathname.startsWith('/blog/')) {
    return true;
  }

  const hashAnchor = getLocationHashAnchor(locationLike);
  return (
    hashAnchor === 'dialogo-critico' ||
    hashAnchor.startsWith('dialogo-critico/') ||
    hashAnchor === 'blog' ||
    hashAnchor.startsWith('blog/')
  );
};

const hasFractalGalleryDeepLinkIntent = (locationLike) => getLocationHashAnchor(locationLike) === 'instagram';

function App() {
  const location = useLocation();
  useEffect(() => {
    const recordVisibleUse = () => {
      if (document.visibilityState !== 'hidden') recordHeroBrowserActivity();
    };
    recordVisibleUse();
    window.addEventListener('pageshow', recordVisibleUse);
    document.addEventListener('visibilitychange', recordVisibleUse);
    window.addEventListener('pointerdown', recordVisibleUse, { passive: true });
    window.addEventListener('keydown', recordVisibleUse);
    window.addEventListener('scroll', recordVisibleUse, { passive: true });
    return () => {
      window.removeEventListener('pageshow', recordVisibleUse);
      document.removeEventListener('visibilitychange', recordVisibleUse);
      window.removeEventListener('pointerdown', recordVisibleUse);
      window.removeEventListener('keydown', recordVisibleUse);
      window.removeEventListener('scroll', recordVisibleUse);
    };
  }, [location.pathname]);
  const { user } = useAuth();
  // Al volver de Google o Apple desde el login en línea de La Réplica, la página
  // regresa sola a La Réplica, a la altura de siempre (Carlos, 1 dic 2026, noche:
  // «esto va a hacer que se refresque la página, ¿verdad?»). La marca la deja
  // LoginOverlay antes de salir y vale quince minutos.
  const navigateApp = useNavigate();
  useEffect(() => {
    if (!user) return;
    const marca = Number(safeGetItem(VOLVER_A_LA_REPLICA_KEY) || 0);
    if (!marca) return;
    safeRemoveItem(VOLVER_A_LA_REPLICA_KEY);
    if (Date.now() - marca > 15 * 60 * 1000) return;
    navigateApp({ hash: '#provoca' }, { replace: true });
  }, [user, navigateApp]);
  const { shouldShowToast, dismissToast, emailHash } = useEmailRedirect();
  const [isMobileViewport, setIsMobileViewport] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(max-width: 768px)').matches;
  });
  const [hasGuestUnlockedTransmedia, setHasGuestUnlockedTransmedia] = useState(() => {
    return safeGetItem(TRANSMEDIA_UNLOCK_STORAGE_KEY) === '1';
  });
  const [hasGuestUnlockedCuradoria, setHasGuestUnlockedCuradoria] = useState(() => {
    return safeGetItem(CURATORIA_UNLOCK_STORAGE_KEY) === '1';
  });
  const isAuthenticated = Boolean(user);
  const canAccessTransmedia = isAuthenticated || hasGuestUnlockedTransmedia;
  const [showBlogBuscador, setShowBlogBuscador] = useState(false);
  const [isFractalGalleryVisible, setIsFractalGalleryVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    return hasFractalGalleryDeepLinkIntent({ hash: window.location.hash });
  });
  const [isHeroActivated, setIsHeroActivated] = useState(
    () => readSceneStartsActivated()
  );
  // Si la app está instalada, se registra una vez por navegador (Carlos, 1 oct
  // 2026): Primer Contacto lo cuenta. Va aquí, en la raíz, porque el aviso de
  // instalación solo llega mientras la página está abierta.
  useEffect(() => vigilarAppInstalada(), []);
  // La app instalada en escritorio intenta ocupar toda la pantalla la primera vez.
  useEffect(() => { agrandarLaVentanaDeLaApp(); }, []);
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleActivated = () => setIsHeroActivated(true);
    const handleDeactivated = () => setIsHeroActivated(false);
    window.addEventListener('gatoencerrado:audio-activated', handleActivated);
    window.addEventListener('gatoencerrado:audio-deactivated', handleDeactivated);
    return () => {
      window.removeEventListener('gatoencerrado:audio-activated', handleActivated);
      window.removeEventListener('gatoencerrado:audio-deactivated', handleDeactivated);
    };
  }, []);
  // Tercera Llamada (La Bienvenida): al volver de /primeracto con recomendación,
  // se desbloquean Perspectivas + Transmedia, que a partir de ahí conviven con
  // Tercera Llamada (no la reemplazan) — su CTA solo cambia a «Una obra dentro de otra».
  const [hasCompletedTerceraLlamada, setHasCompletedTerceraLlamada] = useState(() => {
    return safeGetItem(BIENVENIDA_COMPLETED_STORAGE_KEY) === '1';
  });
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleCompleted = () => {
      setHasCompletedTerceraLlamada(true);
      if (!isAuthenticated && !hasGuestUnlockedTransmedia) {
        safeSetItem(TRANSMEDIA_UNLOCK_STORAGE_KEY, '1');
        setHasGuestUnlockedTransmedia(true);
      }
    };
    window.addEventListener('gatoencerrado:tercera-llamada-completed', handleCompleted);
    return () => window.removeEventListener('gatoencerrado:tercera-llamada-completed', handleCompleted);
  }, [isAuthenticated, hasGuestUnlockedTransmedia]);
  // "Antes de irte" (MiniverseInlineSection) es de descubrimiento, no de
  // autenticación — un invitado que nunca pasó por /primeracto debe poder
  // abrir un miniverso desde ahí igual. Sin este desbloqueo, <Transmedia />
  // nunca monta y el evento select-miniverse-format que dispara esa sección
  // no tiene quién lo escuche. A diferencia de tercera-llamada-completed, esto
  // NO marca hasCompletedTerceraLlamada — el usuario no completó ese flujo,
  // solo pidió ver un miniverso.
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleUnlockRequest = () => {
      if (!isAuthenticated && !hasGuestUnlockedTransmedia) {
        safeSetItem(TRANSMEDIA_UNLOCK_STORAGE_KEY, '1');
        setHasGuestUnlockedTransmedia(true);
      }
    };
    window.addEventListener('gatoencerrado:request-transmedia-unlock', handleUnlockRequest);
    return () => window.removeEventListener('gatoencerrado:request-transmedia-unlock', handleUnlockRequest);
  }, [isAuthenticated, hasGuestUnlockedTransmedia]);
  // Un usuario autenticado entra al universo: ve el tercer acto aunque no haya
  // hecho el Primer acto («no tienes que empezar por el principio, también
  // puedes empezar por el final», Carlos, 30 nov 2026).
  const hasEnteredUniverse = hasCompletedTerceraLlamada || isAuthenticated;
  // Pero el Segundo acto solo se revela cuando se hace el Primer acto (Carlos,
  // 30 nov 2026, noche: «que un usuario se autentique no significa que le va
  // a revelar el segundo acto»; «El segundo acto solo se revela cuando haces
  // el primer acto»). Hasta ese día la cuenta lo abría sola, con las nueve
  // formas, sin pase ni recomendación.
  // D-81 (Carlos, 6 dic 2026: «Abrimos el segundo acto con esas dos
  // condiciones»): el Segundo acto se abre también sin el Primer acto, que no
  // debe sentirse requisito. Por ahora solo en desarrollo, hasta que las dos
  // condiciones estén construidas (ver lib/segundoActoAbierto.js).
  const segundoActoAbierto =
    SEGUNDO_ACTO_SIN_PRIMER_ACTO || (hasCompletedTerceraLlamada && (hasGuestUnlockedTransmedia || isAuthenticated));
  const canShowPostHeroContent = isHeroActivated || hasEnteredUniverse;
  // Curaduría: visibilidad controlada por el botón "Preguntar" (abre/cierra), no por acceso permanente.
  const [isCuradoriaVisible, setIsCuradoriaVisible] = useState(false);
  // Obra destacada + Créditos: se revelan juntos desde el CTA de Archivo Escénico (Caída del Telón).
  // Persistido en sessionStorage: sin esto, volver de un portal (/portal-*)
  // remonta App.jsx desde cero y el bloque se colapsa aunque ya se había revelado.
  const [isObraDestacadaVisible, setIsObraDestacadaVisible] = useState(readObraDestacadaRevealedFromSession);
  const [isBeforeLeavingVisible, setIsBeforeLeavingVisible] = useState(readBeforeLeavingRevealedFromSession);
  // La hoja de contacto (Salida) se abre con el botón «Contacto» del pie de
  // página o al llegar con #contact (Programa de mano, portales); ver
  // lib/contacto.js.
  const [isContactoVisible, setIsContactoVisible] = useState(
    () => leerContactoAbierto()
      || (typeof window !== 'undefined' && window.location.hash.startsWith('#contact'))
  );
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleReveal = () => {
      setIsContactoVisible(true);
      recordarContactoAbierto();
    };
    window.addEventListener(CONTACTO_EVENTO, handleReveal);
    return () => window.removeEventListener(CONTACTO_EVENTO, handleReveal);
  }, []);
  // Los créditos ya no se quedan abiertos toda la sesión (Carlos, 24 nov
  // 2026): al recargar o al pulsar «Cómo empezó» se ven solo las dos tarjetas,
  // sin los créditos entre ellas. Se abren con su botón, el Programa de mano o
  // #team.
  const [isCreditosVisible, setIsCreditosVisible] = useState(() => {
    try {
      window.sessionStorage.removeItem(CREDITOS_SESION);
      return window.location.hash.startsWith('#team');
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleReveal = () => setIsCreditosVisible(true);
    const handleRecoger = () => setIsCreditosVisible(false);
    window.addEventListener('gatoencerrado:reveal-creditos', handleReveal);
    window.addEventListener('gatoencerrado:recoger-creditos', handleRecoger);
    return () => {
      window.removeEventListener('gatoencerrado:reveal-creditos', handleReveal);
      window.removeEventListener('gatoencerrado:recoger-creditos', handleRecoger);
    };
  }, []);
  useEffect(() => {
    if (location.hash.startsWith('#team')) {
      setIsCreditosVisible(true);
      // también hace falta el archivo, que los contiene
      window.dispatchEvent(new CustomEvent('gatoencerrado:reveal-obra-destacada'));
    }
  }, [location.hash]);
  useEffect(() => {
    if (location.hash.startsWith('#contact')) {
      setIsContactoVisible(true);
      recordarContactoAbierto();
    }
  }, [location.hash]);
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleReveal = () => {
      setIsObraDestacadaVisible(true);
      writeObraDestacadaRevealedToSession();
    };
    window.addEventListener('gatoencerrado:reveal-obra-destacada', handleReveal);
    return () => window.removeEventListener('gatoencerrado:reveal-obra-destacada', handleReveal);
  }, []);
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleReveal = () => {
      setIsBeforeLeavingVisible(true);
      writeBeforeLeavingRevealedToSession();
    };
    window.addEventListener('gatoencerrado:reveal-before-leaving', handleReveal);
    return () => window.removeEventListener('gatoencerrado:reveal-before-leaving', handleReveal);
  }, []);
  const isPortalRoute = location.pathname.startsWith('/portal-');
  // El título del hero, a la mitad de la pantalla (se vuelve a medir al cambiar de ruta).
  useHeroTituloAlCentro(location.pathname);
  useTransicionesAlEje(location.pathname);
  const hasForcedHomeTopOnBootRef = useRef(false);
  const appliedPortalRestoreTokenRef = useRef('');

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (!('scrollRestoration' in window.history)) return undefined;
    const previousMode = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => {
      window.history.scrollRestoration = previousMode;
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (hasForcedHomeTopOnBootRef.current) return undefined;
    if (location.pathname !== '/') return undefined;
    if (location.hash) return undefined;
    hasForcedHomeTopOnBootRef.current = true;
    const rafId = window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [location.hash, location.pathname]);

  useLayoutEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (isPortalRoute) return undefined;

    const restoreY = Number(location.state?.portalRestoreScrollY);
    if (!Number.isFinite(restoreY)) return undefined;

    const restoreToken =
      typeof location.state?.portalRestoreToken === 'string' && location.state.portalRestoreToken.trim()
        ? location.state.portalRestoreToken
        : `${location.pathname}${location.search}:${restoreY}`;

    if (appliedPortalRestoreTokenRef.current === restoreToken) {
      return undefined;
    }
    appliedPortalRestoreTokenRef.current = restoreToken;
    const safeY = Math.max(0, restoreY);

    // Snap before first paint — browser never renders the page at Y=0
    window.scrollTo({ top: safeY, left: 0, behavior: 'auto' });

    // Settle corrections for deferred-section layout shifts (run after paint)
    let userInteracted = false;
    const timers = [];
    const markUserInteracted = () => { userInteracted = true; };

    window.addEventListener('touchstart', markUserInteracted, { passive: true });
    window.addEventListener('wheel', markUserInteracted, { passive: true });
    window.addEventListener('keydown', markUserInteracted, { passive: true });

    const settleDelays = [200, 600, 1100];
    settleDelays.forEach((delay) => {
      const id = window.setTimeout(() => {
        if (!userInteracted) window.scrollTo({ top: safeY, left: 0, behavior: 'auto' });
      }, delay);
      timers.push(id);
    });

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('touchstart', markUserInteracted);
      window.removeEventListener('wheel', markUserInteracted);
      window.removeEventListener('keydown', markUserInteracted);
    };
  }, [isPortalRoute, location.hash, location.pathname, location.search, location.state]);

  useEffect(() => {
    document.title = pageTitle;
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', pageDescription);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!isPortalRoute) return;
    const rafId = window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [isPortalRoute, location.pathname]);


  // iOS PWA pinch-zoom snap-back: after zooming in + out, force the browser
  // to re-evaluate the viewport fit so the page snaps back to scale 1.
  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!vv) return undefined;
    let wasZoomed = false;
    const handle = () => {
      if (document.documentElement.dataset.gatoImagePreviewOpen === 'true') {
        wasZoomed = false;
        return;
      }
      if (vv.scale > 1.02) {
        wasZoomed = true;
      } else if (wasZoomed && vv.scale <= 1.02) {
        wasZoomed = false;
        const meta = document.querySelector('meta[name="viewport"]');
        if (!meta) return;
        const original = meta.getAttribute('content');
        meta.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1');
        requestAnimationFrame(() => meta.setAttribute('content', original));
      }
    };
    vv.addEventListener('resize', handle);
    return () => vv.removeEventListener('resize', handle);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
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

  const scrollToSection = useCallback((sectionId) => {
    if (!sectionId || typeof document === 'undefined') return;
    let retries = 0;
    const maxRetries = 28;
    const tryScroll = () => {
      const element = document.getElementById(sectionId);
      if (!element) return false;
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return true;
    };

    if (tryScroll()) return;
    const timerId = window.setInterval(() => {
      retries += 1;
      if (tryScroll() || retries >= maxRetries) {
        window.clearInterval(timerId);
      }
    }, 100);
  }, []);

  const handleRevealTransmedia = useCallback(
    ({ targetId = 'transmedia' } = {}) => {
      if (!isAuthenticated && !hasGuestUnlockedTransmedia) {
        safeSetItem(TRANSMEDIA_UNLOCK_STORAGE_KEY, '1');
        setHasGuestUnlockedTransmedia(true);
      }
      if (targetId) {
        // Si el showcase aún no estaba en el DOM, Suspense necesita más tiempo para montar
        const delay = targetId === 'transmedia' && !hasGuestUnlockedTransmedia ? 600 : 90;
        window.setTimeout(() => {
          scrollToSection(targetId);
        }, delay);
      }
      return true;
    },
    [hasGuestUnlockedTransmedia, isAuthenticated, scrollToSection]
  );

  // La galería (Instagram) se revela desde varias bifurcaciones sueltas por
  // el sitio (Header, Footer, About) que no se coordinan entre sí. Quien la
  // abre en móvil y la recorre hasta el final (créditos de fotografía) ya no
  // recuerda por cuál entró, así que "Antes de irte" se ancla aquí como coda
  // por default en vez de depender de que cada bifurcación la revele también
  // (Carlos, 2026-08-25).
  const revealBeforeLeavingWithGallery = useCallback(() => {
    setIsBeforeLeavingVisible(true);
    writeBeforeLeavingRevealedToSession();
  }, []);

  const revealFractalGallery = useCallback(
    ({ scroll = true } = {}) => {
      setIsFractalGalleryVisible(true);
      revealBeforeLeavingWithGallery();
      if (scroll && typeof window !== 'undefined') {
        window.setTimeout(() => scrollToSection('instagram'), 120);
      }
    },
    [revealBeforeLeavingWithGallery, scrollToSection]
  );

  const toggleFractalGallery = useCallback(() => {
    setIsFractalGalleryVisible((prev) => {
      const next = !prev;
      if (next) {
        revealBeforeLeavingWithGallery();
        if (typeof window !== 'undefined') {
          window.setTimeout(() => scrollToSection('instagram'), 120);
        }
      }
      return next;
    });
  }, [revealBeforeLeavingWithGallery, scrollToSection]);

  const handleAskQuestion = useCallback(() => {
    markIntermedioVisto();
    if (!isAuthenticated && !hasGuestUnlockedCuradoria) {
      safeSetItem(CURATORIA_UNLOCK_STORAGE_KEY, '1');
      setHasGuestUnlockedCuradoria(true);
    }
    setShowBlogBuscador(true);
    scrollToSection('dialogo-critico');
  }, [hasGuestUnlockedCuradoria, isAuthenticated, scrollToSection]);

  const toggleCuradoria = useCallback(() => {
    setIsCuradoriaVisible((prev) => {
      const next = !prev;
      if (next) {
        markIntermedioVisto();
        if (!isAuthenticated && !hasGuestUnlockedCuradoria) {
          safeSetItem(CURATORIA_UNLOCK_STORAGE_KEY, '1');
          setHasGuestUnlockedCuradoria(true);
        }
        setShowBlogBuscador(true);
        window.setTimeout(() => scrollToSection('dialogo-critico'), 120);
      }
      return next;
    });
  }, [hasGuestUnlockedCuradoria, isAuthenticated, scrollToSection]);

  useEffect(() => {
    const handler = () => handleAskQuestion();
    window.addEventListener('gatoencerrado:show-buscador', handler);
    return () => window.removeEventListener('gatoencerrado:show-buscador', handler);
  }, [handleAskQuestion]);

  useEffect(() => {
    const handler = () => toggleFractalGallery();
    window.addEventListener('gatoencerrado:reveal-fractal-gallery', handler);
    return () => window.removeEventListener('gatoencerrado:reveal-fractal-gallery', handler);
  }, [toggleFractalGallery]);

  useEffect(() => {
    if (location.pathname !== '/') return;
    if (isAuthenticated || hasGuestUnlockedTransmedia) return;
    if (!hasTransmediaDeepLinkIntent(location)) return;
    const hashAnchor = getLocationHashAnchor(location);
    const targetId = hashAnchor === 'apoya' ? 'apoya' : 'transmedia';
    handleRevealTransmedia({
      targetId,
    });
  }, [handleRevealTransmedia, hasGuestUnlockedTransmedia, isAuthenticated, location]);

  useEffect(() => {
    if (location.pathname !== '/') return;
    if (!hasCuradoriaDeepLinkIntent(location)) return;
    const [curadoriaAnchor, curadoriaHashQuery = ''] = String(location.hash || '').split('?');
    const hasEditorialFocus = curadoriaAnchor === '#dialogo-critico'
      && new URLSearchParams(curadoriaHashQuery).has('focus');
    // #dialogo-critico vive detrás de DOS gates independientes:
    // (1) canShowPostHeroContent — nada post-hero existe en el DOM hasta
    //     que la persona activa el hero (gesto de audio requerido por el
    //     navegador, no se puede saltar). Este efecto debe volver a correr
    //     cuando esa activación ocurra, por eso depende de ella.
    // (2) isCuradoriaVisible — un estado aparte que arranca en false y que
    //     toggleCuradoria/handleAskQuestion sí activaban, pero que este
    //     desbloqueo por deep-link nunca tocaba, así que la sección nunca
    //     llegaba a montarse aunque la bandera de "desbloqueado" ya
    //     estuviera en true. Replica lo que hace toggleCuradoria completo.
    if (!isAuthenticated && !hasGuestUnlockedCuradoria) {
      safeSetItem(CURATORIA_UNLOCK_STORAGE_KEY, '1');
      setHasGuestUnlockedCuradoria(true);
    }
    if (!canShowPostHeroContent) return;
    setIsCuradoriaVisible(true);
    setShowBlogBuscador(true);
    // Una línea editorial tiene un destino más profundo: Blog selecciona la
    // categoría y desplaza a su parrilla de artículos. Volver a mover aquí el
    // viewport al comienzo de la sección pisaba ese scroll 120 ms después.
    if (!hasEditorialFocus) {
      window.setTimeout(() => scrollToSection('dialogo-critico'), 120);
    }
  }, [canShowPostHeroContent, hasGuestUnlockedCuradoria, isAuthenticated, location, scrollToSection]);

  useEffect(() => {
    if (location.pathname !== '/') return;
    if (!hasFractalGalleryDeepLinkIntent(location)) return;
    revealFractalGallery({ scroll: false });
  }, [location, revealFractalGallery]);

  useEffect(() => {
    if (!segundoActoAbierto) return undefined;
    if (typeof window === 'undefined') return undefined;
    let timeoutId = null;
    let idleId = null;
    let cancelled = false;

    const warmTransmedia = () => {
      if (cancelled) return;
      void loadTransmedia();
    };

    if (typeof window.requestIdleCallback === 'function') {
      idleId = window.requestIdleCallback(warmTransmedia, { timeout: 1200 });
    } else {
      timeoutId = window.setTimeout(warmTransmedia, 700);
    }

    return () => {
      cancelled = true;
      if (timeoutId) window.clearTimeout(timeoutId);
      if (idleId && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
    };
  }, [segundoActoAbierto]);

  return (
    <>
      <BienvenidaGate />
      <HashAnchorScroller />
      <RecorridoDeLaCuenta />
      <Routes>
      <Route
        path="/"
        element={(
          <div className="min-h-screen overflow-x-hidden relative">
            <HeroBackground isAuthenticated={false} />
            <Header
              showAllianceNav={isAuthenticated}
              showCuradoriaNav={isCuradoriaVisible}
              showIntermedioNav={canShowPostHeroContent}
              showTransmediaNav={canShowPostHeroContent && segundoActoAbierto}
              showPerspectivasNav={canShowPostHeroContent}
              showObraDestacadaNav={isObraDestacadaVisible}
              showBeforeLeavingNav={isBeforeLeavingVisible}
              showTerceraLlamadaNav={canShowPostHeroContent}
              // El chip de Energía sale de la cabecera (Carlos, 22 nov 2026: «la
              // fase 0 es como un vestíbulo sideral»; el umbral del regreso ya
              // lleva a cada quien a lo suyo). Era la puerta al Vestíbulo
              // Sideral en el navegador; en la app instalada se sigue abriendo
              // solo.
              showGatChip={false}
            />

            <div className="relative z-10">
              <main className="site-main-with-fixed-header">
                <Hero />

                {canShowPostHeroContent && (
                  <>
                    <DeferredSection fallback={<SectionFallback id="bienvenida-creador" minHeight={520} />}>
                      <Suspense fallback={<SectionFallback id="bienvenida-creador" minHeight={520} />}>
                        {/* «Una obra dentro de otra» solo para quien ya hizo el Primer
                            acto; con cuenta y sin él, «¿Comenzamos?». */}
                        <CreatorWelcomeSection hasEnteredUniverse={hasCompletedTerceraLlamada} />
                      </Suspense>
                    </DeferredSection>

                    {segundoActoAbierto && (
                      <SectionErrorBoundary fallback={<SectionFallback id="transmedia" minHeight={1600} />}>
                        <Suspense fallback={<SectionFallback id="transmedia" minHeight={1600} />}>
                          <Transmedia />
                        </Suspense>
                      </SectionErrorBoundary>
                    )}

                    <DeferredSection fallback={<SectionFallback id="blog-contribuye" minHeight={700} />}>
                      <Suspense fallback={<SectionFallback id="blog-contribuye" minHeight={700} />}>
                        <BlogContributionPrompt onAskQuestion={toggleCuradoria} />
                      </Suspense>
                    </DeferredSection>

                    {isCuradoriaVisible && (
                      <DeferredSection fallback={<SectionFallback id="dialogo-critico" minHeight={900} />}>
                        <Suspense fallback={<SectionFallback id="dialogo-critico" minHeight={900} />}>
                          <BlogSection showBuscador={showBlogBuscador} />
                        </Suspense>
                      </DeferredSection>
                    )}

                    {/* Segundo acto / La réplica: una sección propia del recorrido,
                        entre Intermedio y Caída del Telón. No depende de que el archivo
                        de Curaduría esté desplegado. */}
                    {/* La Réplica, abierta para todos desde el principio
                        (Carlos, 1 dic 2026, noche: «Ábrelo, y registra quién la
                        ve antes de escribir»). Revierte el candado del 23 nov:
                        esconderla no protegía ningún registro, porque quien hizo
                        el Primer acto la veía antes de su escritura previa y en
                        los tres días. Lo que protege el método es que las voces
                        de los demás esperen a que la persona deje la suya y que
                        quede registrado quién la vio (v9, «La casa y la
                        función»; D-45, el camino corto). */}
                    <DeferredSection fallback={<SectionFallback id="provoca" minHeight={900} />}>
                      <Suspense fallback={<SectionFallback id="provoca" minHeight={900} />}>
                        <ProvocaSection />
                      </Suspense>
                    </DeferredSection>

                    {/* Archivo Escénico / Caída del Telón: siempre visible una vez activada la escena;
                        su CTA revela Obra Destacada + Créditos */}
                    <DeferredSection fallback={<SectionFallback id="next-show" minHeight={480} />}>
                      <Suspense fallback={<SectionFallback id="next-show" minHeight={480} />}>
                        <NextShow />
                      </Suspense>
                    </DeferredSection>

                    {isObraDestacadaVisible && (
                      <>
                        <DeferredSection fallback={<SectionFallback id="about" minHeight={620} />}>
                          <Suspense fallback={<SectionFallback id="about" minHeight={620} />}>
                            <About />
                          </Suspense>
                        </DeferredSection>
                        {/* Los créditos se abren solo con su botón (o con
                            #team), no junto con el archivo (Carlos, 23 nov
                            2026): si no, se meten entre las dos tarjetas. */}
                        {isCreditosVisible && (
                        <DeferredSection fallback={<SectionFallback id="team" minHeight={980} />}>
                          <Suspense fallback={<SectionFallback id="team" minHeight={980} />}>
                            <Team />
                          </Suspense>
                        </DeferredSection>
                        )}
                        {isFractalGalleryVisible && (
                          <DeferredSection fallback={<SectionFallback id="instagram" minHeight={1600} />}>
                            <Suspense fallback={<SectionFallback id="instagram" minHeight={1600} />}>
                              <Instagram />
                            </Suspense>
                          </DeferredSection>
                        )}
                        {/* Las temporadas cierran el archivo: lo que abren
                            Créditos y Galería queda entre las dos tarjetas
                            (Carlos, 23 nov 2026). */}
                        <Suspense fallback={null}>
                          <TemporadasEscenicas />
                        </Suspense>
                      </>
                    )}

                    {/* "Antes de irte" tiene un revelado propio: su CTA no abre
                        Obra fundacional ni Créditos del estreno escénico. */}
                    {isBeforeLeavingVisible && (
                      <DeferredSection fallback={<SectionFallback id="conoce-sistema" minHeight={480} />}>
                        <Suspense fallback={<SectionFallback id="conoce-sistema" minHeight={480} />}>
                          <MiniverseInlineSection />
                        </Suspense>
                      </DeferredSection>
                    )}
                  </>
                )}

                {isContactoVisible && (
                <DeferredSection fallback={<SectionFallback id="contact" minHeight={560} />}>
                  <Suspense fallback={<SectionFallback id="contact" minHeight={560} />}>
                    <Contact />
                  </Suspense>
                </DeferredSection>
                )}
              </main>

              <Footer />
              {shouldShowToast && (
                <LoginToast emailHash={emailHash} onDismiss={dismissToast} />
              )}
            </div>
          </div>
        )}
      />
      <Route path="/primeracto" element={<Suspense fallback={<RouteFallback />}><Bienvenida /></Suspense>} />
      <Route path="/bienvenida" element={<LegacyBienvenidaRedirect />} />
      <Route path="/trazos" element={<Suspense fallback={<RouteFallback />}><Trazos /></Suspense>} />
      <Route path="/autoficcion" element={<Suspense fallback={<RouteFallback />}><Autoficcion /></Suspense>} />
      <Route path="/portal-literatura" element={<PortalGuard><SectionErrorBoundary fallback={<PortalErrorFallback />}><Suspense fallback={<RouteFallback />}><PortalLiteratura /></Suspense></SectionErrorBoundary></PortalGuard>} />
      <Route path="/portal-artesanias" element={<PortalGuard><SectionErrorBoundary fallback={<PortalErrorFallback />}><Suspense fallback={<RouteFallback />}><PortalArtesanias /></Suspense></SectionErrorBoundary></PortalGuard>} />
      <Route path="/portal-voz" element={<PortalGuard><SectionErrorBoundary fallback={<PortalErrorFallback />}><Suspense fallback={<RouteFallback />}><PortalVoz /></Suspense></SectionErrorBoundary></PortalGuard>} />
      <Route path="/portal-movimiento" element={<PortalGuard><SectionErrorBoundary fallback={<PortalErrorFallback />}><Suspense fallback={<RouteFallback />}><PortalMovimiento /></Suspense></SectionErrorBoundary></PortalGuard>} />
      <Route path="/portal-graficos" element={<PortalGuard><SectionErrorBoundary fallback={<PortalErrorFallback />}><Suspense fallback={<RouteFallback />}><PortalGraficos /></Suspense></SectionErrorBoundary></PortalGuard>} />
      <Route path="/portal-cine" element={<PortalGuard><SectionErrorBoundary fallback={<PortalErrorFallback />}><Suspense fallback={<RouteFallback />}><PortalCine /></Suspense></SectionErrorBoundary></PortalGuard>} />
      <Route path="/portal-sonoridades" element={<PortalGuard><SectionErrorBoundary fallback={<PortalErrorFallback />}><Suspense fallback={<RouteFallback />}><PortalSonoridades /></Suspense></SectionErrorBoundary></PortalGuard>} />
      <Route path="/portal-juegos" element={<PortalGuard><SectionErrorBoundary fallback={<PortalErrorFallback />}><Suspense fallback={<RouteFallback />}><PortalJuegos /></Suspense></SectionErrorBoundary></PortalGuard>} />
      <Route path="/portal-oraculo" element={<PortalGuard><SectionErrorBoundary fallback={<PortalErrorFallback />}><Suspense fallback={<RouteFallback />}><PortalOraculo /></Suspense></SectionErrorBoundary></PortalGuard>} />
      <Route path="/portal-encuentros" element={<SectionErrorBoundary fallback={<PortalErrorFallback />}><Suspense fallback={<RouteFallback />}><PortalEncuentros /></Suspense></SectionErrorBoundary>} />
      <Route path="/bitacora" element={<SectionErrorBoundary fallback={<PortalErrorFallback />}><Suspense fallback={<RouteFallback />}><BitacoraLanding /></Suspense></SectionErrorBoundary>} />
      <Route path="/blog/:slug" element={<Suspense fallback={<RouteFallback />}><BlogPostPage /></Suspense>} />
      {IS_UI_LAB_ENABLED ? (
        <Route path="/lab/huella" element={<Suspense fallback={<RouteFallback />}><LabHuella /></Suspense>} />
      ) : null}
      </Routes>
      <ArticleDrawerAlPedirlo />
      <Toaster />
      {EnsayoDeVisitante ? (
        <Suspense fallback={null}>
          <EnsayoDeVisitante />
        </Suspense>
      ) : null}
    </>
  );
}

export default App;
