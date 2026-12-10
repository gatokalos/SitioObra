import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import useMusicaEnPausaMientras from '@/hooks/useMusicaEnPausaMientras';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation , useNavigate } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import MiniVersoCard from '@/components/transmedia/MiniVersoCard';
import MiniverseIconBadge from '@/components/transmedia/MiniverseIconBadge';
import { toast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import LoginOverlay from '@/components/ContributionModal/LoginOverlay';
import PortalAuthButton from '@/components/PortalAuthButton';
import PortalHeaderActions from '@/components/portal/PortalHeaderActions';
import ChevronQueSigue from '@/components/ChevronQueSigue';
import IAInsightCard from '@/components/IAInsightCard';
import RelatedReadingTooltipButton from '@/components/portal/RelatedReadingTooltipButton';
import VitranaQuestionReveal from '@/components/portal/VitranaQuestionReveal';
import usePulsoDeLaFicha from '@/hooks/usePulsoDeLaFicha';
import ResonanceModal, { LEVEL2_QUESTIONS, buildL1Acknowledgment } from '@/components/portal/ResonanceModal';
import { readResonanceProgress } from '@/lib/bitacoraShared';
import VideoNarrativeAutoplay from '@/components/VideoNarrativeAutoplay';
import { RESONANCE_BRIDGE_VIDEO_ENABLED, showcaseDefinitions } from '@/components/transmedia/transmediaConstants';
import PulseReactionCard from '@/components/portal/PulseReactionCard';
import { recordShowcaseLike } from '@/services/showcaseLikeService';
import { supabase } from '@/lib/supabaseClient';
import { sanitizeExternalHttpUrl } from '@/lib/urlSafety';
import { hasEnoughGAT } from '@/lib/gatAccess';
import { usePortalTracking } from '@/hooks/usePortalTracking';
import { useVitranaQuestion } from '@/hooks/useVitranaQuestion';
import useScrambleText from '@/hooks/useScrambleText';
import { resolvePortalRoute } from '@/lib/miniversePortalRegistry';

const HashtagButton3D = lazy(() => import('@/components/HashtagButton3D'));

const ORACULO_TITLE = 'La pregunta';
// Pendiente: demo grabado para la tarjeta "Obra destacada". Mientras esté
// null, la tarjeta muestra un placeholder.
const ORACULO_VIDEO_URL = null;

const ORACULO_INTRO = (
  <>
    <p className="text-lg leading-relaxed font-medium text-white mt-4">
      La búsqueda de sentido no se apaga cuando encuentra algo.
      Se afina y empieza a intuir mejor.
    </p>

    <p className="text-base leading-relaxed text-slate-200/80 mt-3">
      En <em>El drama</em>, alguien tiene que mirar para que la escena
      resulte convincente. En <em>La pregunta</em>, no hay público:
      solo tú y lo que aparece después de la experiencia.
      No hay papel que interpretar. Se aprende a observar al observador.
    </p>
  </>
);


const ORACULO_SEED_NOTES = [
  'Las respuestas se almacenan como semillas de conocimiento simbólico.',
  'Enriquecen una base de datos viviente para literatura, IA personalizada y obra interactiva.',
  'Cada respuesta deja señal en la mente del Gato.',
];
const ORACULO_NOTA_AUTORAL = {
  title: '#CambiarSinCambiar',
  verse: 'Miré mi reflejo.\nNo preguntó nada.\nÉramos dos... y no.',
};
const ORACULO_TILE = {
  gradient: 'linear-gradient(135deg, rgba(38,18,56,0.95), rgba(86,33,115,0.85), rgba(168,68,139,0.65))',
  border: 'rgba(216,180,254,0.42)',
  text: '#f5e8ff',
  accent: '#e9d5ff',
  background: 'rgba(38,18,56,0.72)',
};
const ORACULO_BLOG_KEYS = [
  'oraculo',
  'oracle',
  'miniverso-oraculo',
  'miniverso_oraculo',
  'miniversooraculo',
];
const ORACULO_BLOG_KEY_SET = new Set(ORACULO_BLOG_KEYS.map((key) => key.trim().toLowerCase()));



const ShowcaseReactionInline = ({ status, onReact }) => (
  <PulseReactionCard
    status={status}
    onReact={onReact}
    description="De las nueve formas, ¿esta es una de tus favoritas?"
    successMessage="Gracias por tu pulso en este miniverso."
    buttonLabel="¡Déjanos un pulso!"
  />
);

// Los chips de la forma van en la obra destacada, en lugar de «Incluye
// artefacto…» (Carlos, 19 nov 2026). Ya no van en «Al entrar en escena…».
const CHIPS_DE_LA_FORMA = ['Ritual simbólico', 'Pregunta abierta', 'Huella viviente'];
const CHIP_DE_LA_FORMA = 'rounded-full border border-violet-200/35 bg-violet-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-violet-100';

const PortalOraculo = () => {
  const { user } = useAuth();
  usePortalTracking('oraculo');
  const { question: vitranaQuestion } = useVitranaQuestion('oraculo');
  const titleDisplay = useScrambleText(ORACULO_TITLE);
  const isAuthenticated = Boolean(user);
  const [showLoginOverlay, setShowLoginOverlay] = useState(false);
  const [showLoginHint, setShowLoginHint] = useState(false);
  const [latestOraculoReading, setLatestOraculoReading] = useState(null);
  const [isReadingTooltipOpen, setIsReadingTooltipOpen] = useState(false);
  const [reactionStatus, setReactionStatus] = useState('idle');
  const pulsoDeLaFicha = usePulsoDeLaFicha();
  const [isResonanceOpen, setIsResonanceOpen] = useState(false);
  const [l1Done, setL1Done] = useState(() => readResonanceProgress('oraculo').l1Done);
  const [l2Answer, setL2Answer] = useState(() => readResonanceProgress('oraculo').l2Answer);
  const [experienceDone, setExperienceDone] = useState(() => readResonanceProgress('oraculo').experienceDone);
  const [l2Done, setL2Done] = useState(() => readResonanceProgress('oraculo').l2Done);
  const [l3Rec, setL3Rec] = useState(() => readResonanceProgress('oraculo').l3Recommendation);
  const [bitacoraDone, setBitacoraDone] = useState(() => readResonanceProgress('oraculo').bitacoraDone);
  const refreshL1 = useCallback(() => {
    const p = readResonanceProgress('oraculo');
    setL1Done(p.l1Done); setExperienceDone(p.experienceDone); setL2Done(p.l2Done); setL2Answer(p.l2Answer); setL3Rec(p.l3Recommendation); setBitacoraDone(p.bitacoraDone);
  }, []);
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    if (location.state?.portalLaunchSource !== 'video-narrative-cta') return;
    try {
      const key = 'gatoencerrado:resonance:oraculo';
      const existing = JSON.parse(localStorage.getItem(key) || '{}');
      localStorage.setItem(key, JSON.stringify({ ...existing, video_seen: true }));
    } catch {}
  }, []);
  // Quien contestó la pregunta madre en el dorso de su tarjeta, en la galería
  // (13 nov 2026), llega aquí con el método ya en su tablero.
  // Antes de pintar (15 nov 2026): en teléfono la ficha se veía una fracción
  // de segundo antes del método (Carlos: «se pierde la estética en ese brinco»).
  React.useLayoutEffect(() => {
    if (location.state?.portalLaunchSource !== 'primera-intuicion') return;
    setIsResonanceOpen(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const readingTooltipRef = useRef(null);

  const oraculoUrl = useMemo(() => {
    const raw = import.meta.env.VITE_BIENVENIDA_URL ?? import.meta.env.VITE_ORACULO_URL ?? '';
    if (raw) return raw.replace(/\/+$/, '');
    return import.meta.env.DEV ? 'http://localhost:5174' : '';
  }, []);

  const handleOpenLogin = useCallback(() => {
    if (!isAuthenticated) {
      setShowLoginOverlay(true);
    }
  }, [isAuthenticated]);

  const handleCloseLogin = useCallback(() => {
    setShowLoginOverlay(false);
  }, []);




  // Puente: si no ha visto el video narrativo de este miniverso, se lo
  // ofrece antes de abrir la pregunta (decisión 2026-08-07 — Resonancia
  // Colectiva ya no se auto-abre sola; ahora "Improvisa una respuesta" decide).
  const [showResonanceBridgeVideo, setShowResonanceBridgeVideo] = useState(false);
  const handleAnswerResonance = useCallback(() => {
    let videoSeen = false;
    try {
      const s = JSON.parse(localStorage.getItem('gatoencerrado:resonance:oraculo') || '{}');
      videoSeen = Boolean(s.video_seen);
    } catch {}
    if (!RESONANCE_BRIDGE_VIDEO_ENABLED || videoSeen) {
      setIsResonanceOpen(true);
    } else {
      setShowResonanceBridgeVideo(true);
    }
  }, []);
  const handleBridgeVideoContinue = useCallback(() => {
    try {
      const key = 'gatoencerrado:resonance:oraculo';
      const existing = JSON.parse(localStorage.getItem(key) || '{}');
      localStorage.setItem(key, JSON.stringify({ ...existing, video_seen: true }));
    } catch {}
    setShowResonanceBridgeVideo(false);
    setIsResonanceOpen(true);
  }, []);

  const requireAuth = useCallback((forceAuth = false) => {
    if (isAuthenticated) return true;
    if (!forceAuth && hasEnoughGAT()) return true;
    setShowLoginOverlay(true);
    setShowLoginHint(true);
    window.setTimeout(() => setShowLoginHint(false), 2200);
    return false;
  }, [isAuthenticated]);


  useEffect(() => {
    let cancelled = false;
    const loadLatestOraculoReading = async () => {
      const { data, error } = await supabase
        .from('blog_posts')
        .select('*')
        .eq('is_published', true)
        .not('slug', 'is', null)
        .not('miniverso', 'is', null)
        .order('published_at', { ascending: false })
        .limit(60);

      if (cancelled) return;
      if (error) {
        console.warn('[PortalOraculo] No se pudo detectar lectura relacionada:', error);
        setLatestOraculoReading(null);
        return;
      }

      const firstMatch =
        Array.isArray(data) && data.length
          ? data.find((post) => {
              const key = String(post?.miniverso || '').trim().toLowerCase();
              return ORACULO_BLOG_KEY_SET.has(key);
            }) ?? null
          : null;
      setLatestOraculoReading(firstMatch?.slug ? firstMatch : null);
    };

    loadLatestOraculoReading();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  useEffect(() => {
    if (latestOraculoReading?.slug) return;
    setIsReadingTooltipOpen(false);
  }, [latestOraculoReading?.slug]);

  useEffect(() => {
    if (!isReadingTooltipOpen) return undefined;

    const handlePointerDown = (event) => {
      if (!readingTooltipRef.current) return;
      if (!readingTooltipRef.current.contains(event.target)) {
        setIsReadingTooltipOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setIsReadingTooltipOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isReadingTooltipOpen]);

  const [isOraculoIframeOpen, setIsOraculoIframeOpen] = useState(false);
  // Con el artefacto abierto, la música espera (Carlos, 3 dic 2026).
  useMusicaEnPausaMientras(isOraculoIframeOpen);

  const handleOpenOraculo = useCallback(() => {
    if (!requireAuth()) return;
    if (!oraculoUrl) {
      toast({
        description: 'Falta configurar la URL del Oráculo (VITE_BIENVENIDA_URL o VITE_ORACULO_URL).',
      });
      return;
    }
    setIsOraculoIframeOpen(true);
  }, [oraculoUrl, requireAuth]);

  const handleCloseOraculoIframe = useCallback(() => setIsOraculoIframeOpen(false), []);

  const handleSendPulse = useCallback(async () => {
    if (!requireAuth()) return;
    if (reactionStatus === 'loading') return;

    setReactionStatus('loading');
    const { success } = await recordShowcaseLike({ showcaseId: 'oraculo', user });
    if (success) {
      setReactionStatus('success');
    } else {
      setReactionStatus('idle');
    }
  }, [reactionStatus, requireAuth, user]);

  const oraculoReadingAuthorLabel = (latestOraculoReading?.author || '').trim() || 'autor invitado';
  const oraculoReadingThumbnailUrl =
    sanitizeExternalHttpUrl(latestOraculoReading?.featured_image_url) ||
    sanitizeExternalHttpUrl(latestOraculoReading?.cover_image) ||
    sanitizeExternalHttpUrl(latestOraculoReading?.image_url) ||
    sanitizeExternalHttpUrl(latestOraculoReading?.author_avatar_url) ||
    null;

  return (
    <>
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-black to-slate-900 text-slate-100">
      <div className="mx-auto w-full max-w-6xl px-4 py-4 md:py-8">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            {/* <PortalAuthButton onOpenLogin={handleOpenLogin} /> */}
            {showLoginHint ? (
              <div className="rounded-xl border border-violet-300/60 bg-violet-500/10 px-3 py-2 text-xs text-violet-100 shadow-[0_10px_30px_rgba(139,92,246,0.25)]">
                Inicia sesion para continuar. Usa el boton de arriba.
              </div>
            ) : null}
          </div>
          <div className="hidden lg:block">
            <PortalHeaderActions />
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-6">
          <div className="relative overflow-hidden rounded-[2.5rem] border border-white/10 [transform:translateZ(0)] bg-gradient-to-br from-slate-900/85 via-black/60 to-violet-900/35 shadow-[0_25px_65px_rgba(15,23,42,0.65)]">
            {/* En teléfono el cierre sube a la esquina de la ficha, como en
                escritorio, donde estuvo el librito (Carlos, 19 nov 2026). Antes
                iba al final de la página. */}
            <div className="absolute right-4 top-4 z-20 lg:hidden" data-controles-de-la-ficha>
              <PortalHeaderActions />
            </div>
            <div className="grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <div className="space-y-6 p-4 sm:p-6 lg:py-8 lg:pl-8 lg:pr-3">
                <div className="flex min-w-0 items-center gap-4">
                  <MiniverseIconBadge formatId="oraculo" />
                  <div className="min-w-0 space-y-3">
                    <p className="text-xs uppercase tracking-[0.4em] text-violet-300">#Miniversos</p>
                    <h3 className="font-display text-3xl leading-tight text-white md:text-4xl">{titleDisplay}</h3>
                  </div>
                </div>
                <div className="space-y-3 text-lg text-slate-200/85 leading-relaxed font-light">
                  {ORACULO_INTRO}
                </div>
              </div>

              <div className="lg:hidden px-6 sm:px-8 pb-6">
                <IAInsightCard
                  {...showcaseDefinitions.oraculo.iaProfile}
                  title="AL ENTRAR EN ESCENA…"
                  compact
                />
              </div>

              <div className={`px-6 sm:px-8 pb-6 sm:pb-8 lg:py-8 lg:pl-3 lg:pr-8 transition-opacity duration-300${isResonanceOpen ? ' opacity-30 pointer-events-none lg:opacity-100 lg:pointer-events-auto' : ''}`}>
                <div className="mb-1 lg:mb-3">
                  <h4 className="font-display text-xl question-heading-voice">La obra toma forma</h4>
                </div>
                <div className="space-y-6 lg:flex lg:flex-col lg:gap-5 lg:space-y-0">
                  <VitranaQuestionReveal
                    question={l1Done ? (buildL1Acknowledgment('oraculo', l2Answer) ?? LEVEL2_QUESTIONS['oraculo']?.question ?? vitranaQuestion) : vitranaQuestion}
                    buttonLabel={l1Done ? 'Sigue donde quedaste →' : undefined}
                    enLaFicha
                    autoReveal={l1Done}
                    portal="oraculo"
                    l2Done={l2Done}
                    l3Done={Boolean(l3Rec?.step3) || bitacoraDone}
                    l3Step3={l3Rec?.step3 ?? null}
                    bitacoraCompleted={bitacoraDone}
                    l3FormaLabel={l3Rec?.forma ?? null}
                    onL3CTA={() => { const r = resolvePortalRoute({ formatId: l3Rec?.recommended_format_id }); if (r) navigate(r); }}
                    onAnswer={handleAnswerResonance}
                    onPulso={pulsoDeLaFicha.destapar}
                    pulsoALaVista={pulsoDeLaFicha.aLaVista}
                    label=""
                  />
                  {pulsoDeLaFicha.aLaVista && (
                    <div ref={pulsoDeLaFicha.ref} className="pulso-de-la-ficha">
                      <ShowcaseReactionInline status={reactionStatus} onReact={handleSendPulse} />
                    </div>
                  )}
                </div>
              </div>
            </div>
            <VideoNarrativeAutoplay
              open={showResonanceBridgeVideo}
              formatId="oraculo"
              isMobileViewport={typeof window !== 'undefined' && window.innerWidth < 1024}
              onClose={() => setShowResonanceBridgeVideo(false)}
              onNavigate={handleBridgeVideoContinue}
            />
            {isResonanceOpen && (
              <ResonanceModal
                open={isResonanceOpen}
                onClose={() => { setIsResonanceOpen(false); refreshL1(); }}
                onRequireLogin={() => setShowLoginOverlay(true)}  /* El aviso intermedio
                  sobraba: quien toca "iniciar sesión" ya lo pidió (18 sep 2026). */
                question={vitranaQuestion}
                portal="oraculo"
                onOpenNarrative={handleOpenOraculo}
                narrativeCTALabel="✦ Pregunta y responde"
              />
            )}
          </div>

          {/* Pegado al pie de la pantalla mientras se ve la ficha; al bajar, se
              queda entre la ficha y lo que sigue. Solo en teléfono (Carlos, 19
              nov 2026: «para que el usuario no se vaya con la finta»). */}
          <ChevronQueSigue className="pointer-events-none sticky bottom-0 z-30 -my-5 lg:hidden" />

          <div className="lg:order-2 rounded-3xl border border-violet-200/20 overflow-hidden">
            <div className="relative min-h-[26rem] overflow-hidden sm:min-h-[30rem]">
              {/* El librito, en la esquina de la obra destacada (Carlos, 15 nov
                  2026). Antes iba en la esquina de la ficha. Queda pendiente que
                  cuente más de la obra: por qué es una forma. */}
              <div className="absolute top-4 right-4 z-10" data-librito-en-la-obra>
                <RelatedReadingTooltipButton
                  slug={latestOraculoReading?.slug}
                  authorLabel={oraculoReadingAuthorLabel}
                  thumbnailUrl={oraculoReadingThumbnailUrl}
                  ariaLabel="El Camerino"
                  tone="cyan"
                  miniversoLabel="La pregunta"
                />
              </div>
              {ORACULO_VIDEO_URL ? (
                <video
                  ref={(el) => { if (el) { el.play().catch(() => {}); } }}
                  className="absolute inset-0 h-full w-full object-cover"
                  src={ORACULO_VIDEO_URL}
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
                  {CHIPS_DE_LA_FORMA.map((chip) => <span key={chip} className={CHIP_DE_LA_FORMA} data-chip-de-la-forma>{chip}</span>)}
                </div>
                {!ORACULO_VIDEO_URL ? (
                  <p className="mt-2 text-xs uppercase tracking-[0.3em] text-violet-200/60">Video pendiente</p>
                ) : null}
              </div>
            </div>
            <div className="px-5 pt-4 pb-5 space-y-4">
              <div className="lg:hidden space-y-4">
                <div className="flex flex-col gap-3">
                  <p className="text-xs uppercase tracking-[0.35em] text-slate-400/70">Verso fundacional</p>
                  <MiniVersoCard title={ORACULO_NOTA_AUTORAL.title} verse={ORACULO_NOTA_AUTORAL.verse} palette={ORACULO_TILE} effect="flip" />
                </div>
              </div>
            </div>
          </div>

          {/*
            Desactivado a propósito (2026-08-16): "Semillas de conocimiento"
            (lista + botón #3D) queda fuera del tríptico canónico (intro →
            obra destacada → columna) — se reemplaza por el placeholder
            "Meta-Obra". El Verso fundacional y "Incluye dispositivo
            interactivo" de móvil se movieron dentro de esa tarjeta nueva.
            Código intacto por si se retoma más adelante.

          <div className="lg:order-2 space-y-6">
            <div className="rounded-3xl border border-white/10 bg-black/30 p-6 space-y-3">
              <p className="text-xs uppercase tracking-[0.35em] text-slate-400/70">Semillas de conocimiento</p>
              <ul className="space-y-2 text-sm text-slate-300/85 leading-relaxed">
                {ORACULO_SEED_NOTES.map((seed, index) => (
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
          </div>

          <div className="lg:hidden rounded-3xl border border-white/10 bg-black/30 p-5 space-y-4">
            <div className="flex flex-col gap-3">
              <p className="text-xs uppercase tracking-[0.35em] text-slate-400/70">Verso fundacional</p>
              <MiniVersoCard title={ORACULO_NOTA_AUTORAL.title} verse={ORACULO_NOTA_AUTORAL.verse} palette={ORACULO_TILE} effect="flip" />
            </div>
          </div>
          */}

          <div className="hidden lg:block lg:order-3 rounded-3xl border border-white/10 bg-black/30 p-6 space-y-6">
            <div className="flex flex-col gap-3">
              <p className="text-xs uppercase tracking-[0.35em] text-slate-400/70">Verso fundacional</p>
              <MiniVersoCard
                title={ORACULO_NOTA_AUTORAL.title}
                verse={ORACULO_NOTA_AUTORAL.verse}
                palette={ORACULO_TILE}
              />
            </div>
          </div>
          <div className="order-4 hidden lg:block">
            <IAInsightCard
              {...showcaseDefinitions.oraculo.iaProfile}
              title="AL ENTRAR EN ESCENA…"
              compact
            />
          </div>
          {l3Rec?.step3 ? null : experienceDone ? (
            <div className="order-5">
              <button
                type="button"
                onClick={handleOpenOraculo}
                className="w-full rounded-2xl border border-amber-400/40 bg-amber-500/10 px-6 py-4 text-sm font-semibold tracking-wide text-amber-200 shadow-[0_8px_32px_rgba(251,191,36,0.15)] transition hover:bg-amber-500/20 hover:shadow-[0_8px_40px_rgba(251,191,36,0.25)]"
              >
                ✦ Pregunta y responde
              </button>
            </div>
          ) : null}
        </div>

        {showLoginOverlay ? <LoginOverlay onClose={handleCloseLogin} /> : null}
      </div>
    </div>

    {typeof document !== 'undefined' && createPortal(
      <AnimatePresence>
        {isOraculoIframeOpen ? (
          <motion.div
            key="oraculo-portal-iframe"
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
              onClick={handleCloseOraculoIframe}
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
                  {oraculoUrl ? (
                    <a
                      href={oraculoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-purple-200 underline underline-offset-4 hover:text-white"
                    >
                      Abrir en nueva pestaña
                    </a>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleCloseOraculoIframe}
                    className="text-slate-300 hover:text-white transition"
                  >
                    Cerrar ✕
                  </button>
                </div>
              </div>
              <div className="h-[72vh] bg-black">
                {oraculoUrl ? (
                  <iframe
                    title="Oráculo interactivo"
                    src={oraculoUrl}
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
    )}
    </>
  );
};

export default PortalOraculo;
