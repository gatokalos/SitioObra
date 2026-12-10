import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import useMusicaEnPausaMientras from '@/hooks/useMusicaEnPausaMientras';
import { createPortal } from 'react-dom';

const PdfPreviewDocument = lazy(() => import('@/components/transmedia/PdfPreviewDocument'));
import { useLocation , useNavigate } from 'react-router-dom';
import { Image as ImageIcon, Scan } from 'lucide-react';
import MiniVersoCard from '@/components/transmedia/MiniVersoCard';
import MiniverseIconBadge from '@/components/transmedia/MiniverseIconBadge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import LoginOverlay from '@/components/ContributionModal/LoginOverlay';
import PortalAuthButton from '@/components/PortalAuthButton';
import PortalHeaderActions from '@/components/portal/PortalHeaderActions';
import ChevronQueSigue from '@/components/ChevronQueSigue';
import IAInsightCard from '@/components/IAInsightCard';
import CollaboratorsPanel from '@/components/portal/CollaboratorsPanel';
import ComplicesEnLaObra from '@/components/transmedia/ComplicesEnLaObra';
import useEsTelefono from '@/hooks/useEsTelefono';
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


const GRAFICOS_INTRO = (
   <>
    <p className="mt-4 text-lg font-medium leading-relaxed text-white">
      Nadie se ve como cree que se ve, y siempre hay alguien decidiendo qué se mira. Las emociones también se juzgan por <em>su apariencia</em>.
    </p>
    <p className="text-base leading-relaxed text-slate-200/80 mt-3">
      En <em>La proyección</em> alguien elige qué mostrar y en qué orden. <em>La imagen</em> no da esa tregua: llega de golpe, entera, como una superficie que vuelve a aparecer con los ojos cerrados.
    </p>
      </>
);
const GRAFICOS_NOTA_AUTORAL = {
  title: '#MirarmeLoQueSoy',
  verse: 'Me quedé diseñando,\ncomo si el papel supiera quién soy\nmejor que yo.',
};
const GRAFICOS_TILE = {
  gradient: 'linear-gradient(135deg, rgba(39,16,51,0.95), rgba(79,28,89,0.85), rgba(150,43,127,0.62))',
  border: 'rgba(244,114,182,0.4)',
  text: '#fdf2f8',
  accent: '#fbcfe8',
  background: 'rgba(39,16,51,0.7)',
};
const GRAFICOS_COLLABORATOR = {
  name: 'Manuel Sarabia',
  role: 'Ilustrador y crítico de cine',
  bio: 'Desde Sadaka Estudio trazó los primeros storyboards de Tres pies al gato, ayudando a imaginar cómo se ve un mundo cuando aún no existe.',
  image: '/assets/logoapp.webp',
};
const GRAFICOS_SWIPE_SHOWCASE = {
  title: 'Tres Pies al Gato',
  description: 'Exploraciones de la novela gráfica.',
  previewImage: '/assets/silvestre-comic.jpeg',
  previewPdfUrl:
    'https://ytubybkoucltwnselbhc.supabase.co/storage/v1/object/public/grafico/Cap%20Aula.pdf',
  swipeNotes: [
    'Swipe vertical en PDF; cada página es una viñeta-ritual.',
    'Optimizado para móvil y tableta.',
  ],
};
const GRAFICOS_COLLABORATOR_CALL_ITEMS = [
  'Ilustradores con narrativa secuencial',
  'Diseño editorial para tirajes híbridos',
  'Narrativa visual para adolescencias',
  'Mediación gráfica en escuelas y centros culturales',
];
const GRAFICOS_BLOG_KEYS = ['graficos', 'grafico', 'miniversografico', 'miniverso_grafico', 'miniverso-grafico'];
const GRAFICOS_BLOG_KEY_SET = new Set(GRAFICOS_BLOG_KEYS.map((key) => key.trim().toLowerCase()));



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
const CHIPS_DE_LA_FORMA = ['Cómic', 'Imagen como silencio', 'Lab visual'];
const CHIP_DE_LA_FORMA = 'rounded-full border border-fuchsia-200/35 bg-fuchsia-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-fuchsia-100';

const PortalGraficos = () => {
  // Los cómplices dentro de la obra de origen, en el teléfono (Carlos, 3 dic
  // 2026): ComplicesEnLaObra pone el perfil sobre la obra y el pie debajo.
  const esTelefono = useEsTelefono();
  const [cajaDeLaObra, setCajaDeLaObra] = useState(null);
  const { user } = useAuth();
  usePortalTracking('grafico');
  const { question: vitranaQuestion } = useVitranaQuestion('grafico');
  const titleDisplay = useScrambleText('La imagen');
  const isAuthenticated = Boolean(user);
  const [showLoginOverlay, setShowLoginOverlay] = useState(false);
  const [showLoginHint, setShowLoginHint] = useState(false);
  const [latestGraficosReading, setLatestGraficosReading] = useState(null);
  const [isReadingTooltipOpen, setIsReadingTooltipOpen] = useState(false);
  const [reactionStatus, setReactionStatus] = useState('idle');
  const pulsoDeLaFicha = usePulsoDeLaFicha();
  const [isResonanceOpen, setIsResonanceOpen] = useState(false);
  const [l1Done, setL1Done] = useState(() => readResonanceProgress('grafico').l1Done);
  const [l2Answer, setL2Answer] = useState(() => readResonanceProgress('grafico').l2Answer);
  const [experienceDone, setExperienceDone] = useState(() => readResonanceProgress('grafico').experienceDone);
  const [l2Done, setL2Done] = useState(() => readResonanceProgress('grafico').l2Done);
  const [l3Rec, setL3Rec] = useState(() => readResonanceProgress('grafico').l3Recommendation);
  const [bitacoraDone, setBitacoraDone] = useState(() => readResonanceProgress('grafico').bitacoraDone);
  const refreshL1 = useCallback(() => {
    const p = readResonanceProgress('grafico');
    setL1Done(p.l1Done); setExperienceDone(p.experienceDone); setL2Done(p.l2Done); setL2Answer(p.l2Answer); setL3Rec(p.l3Recommendation); setBitacoraDone(p.bitacoraDone);
  }, []);
  const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false);
  const [isPdfOpen, setIsPdfOpen] = useState(false);
  // Con el artefacto abierto, la música espera (Carlos, 3 dic 2026).
  useMusicaEnPausaMientras(isPdfOpen);
  const [pdfNumPages, setPdfNumPages] = useState(null);
  const [pdfPageWidth, setPdfPageWidth] = useState(600);
  const [pdfLoadError, setPdfLoadError] = useState('');
  const pdfContainerRef = useRef(null);
  const pdfEndSentinelRef = useRef(null);
  const hasShownPdfEndNoticeRef = useRef(false);
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    if (location.state?.portalLaunchSource !== 'video-narrative-cta') return;
    try {
      const key = 'gatoencerrado:resonance:grafico';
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
      const s = JSON.parse(localStorage.getItem('gatoencerrado:resonance:grafico') || '{}');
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
      const key = 'gatoencerrado:resonance:grafico';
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
    const loadLatestGraficosReading = async () => {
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
        console.warn('[PortalGraficos] No se pudo detectar lectura relacionada:', error);
        setLatestGraficosReading(null);
        return;
      }

      const firstMatch =
        Array.isArray(data) && data.length
          ? data.find((post) => {
              const key = String(post?.miniverso || '').trim().toLowerCase();
              return GRAFICOS_BLOG_KEY_SET.has(key);
            }) ?? null
          : null;
      setLatestGraficosReading(firstMatch?.slug ? firstMatch : null);
    };

    loadLatestGraficosReading();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  useEffect(() => {
    if (latestGraficosReading?.slug) return;
    setIsReadingTooltipOpen(false);
  }, [latestGraficosReading?.slug]);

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

  useEffect(() => {
    if (!isImagePreviewOpen) return undefined;
    document.body.classList.add('overflow-hidden');
    return () => {
      document.body.classList.remove('overflow-hidden');
    };
  }, [isImagePreviewOpen]);

  useEffect(() => {
    if (!isPdfOpen) return undefined;
    document.body.classList.add('overflow-hidden');
    const onKey = (e) => { if (e.key === 'Escape') setIsPdfOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.classList.remove('overflow-hidden');
      window.removeEventListener('keydown', onKey);
    };
  }, [isPdfOpen]);

  useEffect(() => {
    if (!isPdfOpen || !pdfContainerRef.current) return;
    setPdfPageWidth(pdfContainerRef.current.clientWidth - 32);
  }, [isPdfOpen]);

  useEffect(() => {
    if (!isPdfOpen || pdfLoadError || !pdfNumPages) return undefined;
    if (typeof window?.IntersectionObserver !== 'function') return undefined;
    const root = pdfContainerRef.current;
    const target = pdfEndSentinelRef.current;
    if (!root || !target) return undefined;
    const observer = new window.IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        if (hasShownPdfEndNoticeRef.current) return;
        hasShownPdfEndNoticeRef.current = true;
        try {
          const key = 'gatoencerrado:resonance:grafico';
          const existing = JSON.parse(localStorage.getItem(key) || '{}');
          if (!existing.experience_ts) {
            localStorage.setItem(key, JSON.stringify({ ...existing, experience_ts: Date.now() }));
          }
        } catch {}
        setExperienceDone(true);
        setIsPdfOpen(false);
        window.setTimeout(() => setIsResonanceOpen(true), 320);
      },
      { root, threshold: 0.9 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [isPdfOpen, pdfLoadError, pdfNumPages]);

  const handleOpenPdf = useCallback(() => {
    if (!requireAuth()) return;
    setPdfLoadError('');
    setPdfNumPages(null);
    setIsPdfOpen(true);
  }, [requireAuth]);

  // «Sumarme al laboratorio» baja a la Salida: el formulario viejo de propuestas se
  // borró (Carlos, 12 nov 2026). La Salida no pide iniciar sesión.
  const handleOpenCommunityComposer = useCallback(() => {
    navigate('/#contact');
  }, [navigate]);

  const handleSendPulse = useCallback(async () => {
    if (!requireAuth()) return;
    if (reactionStatus === 'loading') return;

    setReactionStatus('loading');
    const { success } = await recordShowcaseLike({ showcaseId: 'miniversoGrafico', user });
    if (success) {
      setReactionStatus('success');
    } else {
      setReactionStatus('idle');
    }
  }, [reactionStatus, requireAuth, user]);

  const graficosReadingAuthorLabel = (latestGraficosReading?.author || '').trim() || 'autor invitado';
  const graficosReadingThumbnailUrl =
    sanitizeExternalHttpUrl(latestGraficosReading?.featured_image_url) ||
    sanitizeExternalHttpUrl(latestGraficosReading?.cover_image) ||
    sanitizeExternalHttpUrl(latestGraficosReading?.image_url) ||
    sanitizeExternalHttpUrl(latestGraficosReading?.author_avatar_url) ||
    null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-black to-slate-900 text-slate-100">
      <div className="mx-auto w-full max-w-6xl px-4 py-4 md:py-8">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            {/* <PortalAuthButton onOpenLogin={handleOpenLogin} /> */}
            {showLoginHint ? (
              <div className="rounded-xl border border-fuchsia-300/60 bg-fuchsia-500/10 px-3 py-2 text-xs text-fuchsia-100 shadow-[0_10px_30px_rgba(232,121,249,0.22)]">
                Inicia sesión para continuar. Usa el botón de arriba.
              </div>
            ) : null}
          </div>
          <div className="hidden lg:block">
            <PortalHeaderActions />
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-6">
          <div className="relative overflow-hidden rounded-[2.5rem] border border-white/10 [transform:translateZ(0)] bg-gradient-to-br from-slate-900/85 via-black/60 to-fuchsia-900/25 shadow-[0_25px_65px_rgba(15,23,42,0.65)]">
            {/* En teléfono el cierre sube a la esquina de la ficha, como en
                escritorio, donde estuvo el librito (Carlos, 19 nov 2026). Antes
                iba al final de la página. */}
            <div className="absolute right-4 top-4 z-20 lg:hidden" data-controles-de-la-ficha>
              <PortalHeaderActions />
            </div>
            <div className="grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <div className="space-y-6 p-4 sm:p-6 lg:py-8 lg:pl-8 lg:pr-3">
                <div className="flex min-w-0 items-center gap-4">
                  <MiniverseIconBadge formatId="miniversoGrafico" />
                  <div className="min-w-0 space-y-3">
                    <p className="text-xs uppercase tracking-[0.4em] text-fuchsia-300">#Miniversos</p>
                    <h3 className="font-display text-3xl leading-tight text-white md:text-4xl">{titleDisplay}</h3>
                  </div>
                </div>
                <div>{GRAFICOS_INTRO}</div>
              </div>

              <div className="lg:hidden px-6 sm:px-8 pb-6">
                <IAInsightCard
                  {...showcaseDefinitions.miniversoGrafico.iaProfile}
                  title="AL ENTRAR EN ESCENA…"
                  compact
                />
              </div>

              <div className={`px-6 sm:px-8 pb-6 sm:pb-8 lg:py-8 lg:pl-3 lg:pr-8 transition-opacity duration-300${isResonanceOpen ? ' opacity-30 pointer-events-none lg:opacity-100 lg:pointer-events-auto' : ''}`}>
                <div className="mb-1 lg:mb-3">
                  <h4 className="font-display text-xl question-heading-voice">La obra toma forma</h4>
                </div>
                <div className="space-y-4 lg:flex lg:flex-col lg:gap-5 lg:space-y-0">
                  <VitranaQuestionReveal
                    question={l1Done ? (buildL1Acknowledgment('grafico', l2Answer) ?? LEVEL2_QUESTIONS['grafico']?.question ?? vitranaQuestion) : vitranaQuestion}
                    buttonLabel={l1Done ? 'Sigue donde quedaste →' : undefined}
                    enLaFicha
                    autoReveal={l1Done}
                    portal="grafico"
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
              formatId="miniversoGrafico"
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
                portal="grafico"
                onOpenNarrative={handleOpenPdf}
                narrativeCTALabel="✦ Ver el swipe"
              />
            )}
          </div>

          {/* Pegado al pie de la pantalla mientras se ve la ficha; al bajar, se
              queda entre la ficha y lo que sigue. Solo en teléfono (Carlos, 19
              nov 2026: «para que el usuario no se vaya con la finta»). */}
          <ChevronQueSigue className="pointer-events-none sticky bottom-0 z-30 -my-5 lg:hidden" />


          {/* Reel Card: Obra destacada + Resonancia */}
          <div className="lg:order-2 overflow-hidden rounded-2xl border border-white/10">
            <div ref={setCajaDeLaObra} className="relative min-h-[30rem] overflow-hidden">
              {/* El librito, en la esquina de la obra destacada (Carlos, 15 nov
                  2026: «va a tener un mejor lugar ahí donde está la obra
                  destacada»). Antes iba en la esquina de la ficha. Queda
                  pendiente que cuente más de la obra: por qué es una forma. */}
            <div className="absolute top-4 right-4 z-10" data-librito-en-la-obra>
              <RelatedReadingTooltipButton
                slug={latestGraficosReading?.slug}
                authorLabel={graficosReadingAuthorLabel}
                thumbnailUrl={graficosReadingThumbnailUrl}
                ariaLabel="El Camerino"
                tone="cyan"
                miniversoLabel="La imagen"
              />
            </div>
              <img
                src={GRAFICOS_SWIPE_SHOWCASE.previewImage}
                alt={GRAFICOS_SWIPE_SHOWCASE.title}
                className="absolute inset-0 h-full w-full object-cover"
                loading="lazy"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/10 via-black/30 to-black/90" />
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.06),_transparent_38%),linear-gradient(180deg,rgba(0,0,0,0.02)_0%,rgba(0,0,0,0.12)_35%,rgba(0,0,0,0.78)_100%)]" />
              <div className="absolute top-0 left-0 p-5">
                <p className="mb-1 text-xs uppercase tracking-[0.35em] text-slate-300/75">Obra de origen</p>
                <h4 className="font-display text-2xl text-slate-100">{GRAFICOS_SWIPE_SHOWCASE.title}</h4>
              </div>
              <div className="absolute bottom-0 inset-x-0 p-5 space-y-3">
                <p className="text-sm text-slate-200/90 leading-relaxed">
                  Antes de convertirse en novela gráfica, Tres pies al gato fue imaginada como una película: escenas fragmentadas, cortes de plano y emociones dirigidas desde el lenguaje cinematográfico.
                  Esta primera edición digital reúne el inicio de una obra que continúa expandiéndose.
                </p>
                <div className="flex flex-wrap gap-2">
                  {CHIPS_DE_LA_FORMA.map((chip) => <span key={chip} className={CHIP_DE_LA_FORMA} data-chip-de-la-forma>{chip}</span>)}
                </div>
              </div>
            </div>
            {/* En el teléfono: los cómplices en una zona negra pegada a la obra,
                y la pleca de las voces antes del verso (Carlos, 3 dic 2026). */}
            {esTelefono ? <ComplicesEnLaObra enElTelefono complices={[GRAFICOS_COLLABORATOR]} caja={cajaDeLaObra} /> : null}
            <div className="bg-slate-950/80 p-5 lg:hidden space-y-6">
              <div className="flex flex-col gap-3">
                <p className="text-xs uppercase tracking-[0.35em] text-slate-400/70">Verso fundacional</p>
                <MiniVersoCard title={GRAFICOS_NOTA_AUTORAL.title} verse={GRAFICOS_NOTA_AUTORAL.verse} palette={GRAFICOS_TILE} effect="flip" />
              </div>
            </div>
          </div>
          <div className="hidden lg:block lg:order-3 rounded-3xl border border-white/10 bg-black/30 p-6 space-y-6">
            <CollaboratorsPanel
              collaborators={[GRAFICOS_COLLABORATOR]}
              accentClassName="text-fuchsia-200/90"
              extraContent={(
                <div>
                  <p className="text-sm font-semibold text-slate-100">Convocatoria abierta</p>
                  <ul className="mt-3 space-y-2 text-sm text-slate-300/90">
                    {GRAFICOS_COLLABORATOR_CALL_ITEMS.map((item) => (
                      <li key={`grafico-collab-call-${item}`} className="flex items-start gap-2">
                        <span className="mt-1 text-fuchsia-300">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex justify-end mt-4">
                    <Button
                      type="button"
                      onClick={handleOpenCommunityComposer}
                      className="w-full justify-center bg-gradient-to-r from-fuchsia-500/90 to-purple-600/90 text-white hover:from-fuchsia-400/90 hover:to-purple-500/90 sm:w-auto"
                    >
                      Sumarme al laboratorio
                    </Button>
                  </div>
                </div>
              )}
            />
            <div className="flex flex-col gap-3">
              <p className="text-xs uppercase tracking-[0.35em] text-slate-400/70">Verso fundacional</p>
              <MiniVersoCard title={GRAFICOS_NOTA_AUTORAL.title} verse={GRAFICOS_NOTA_AUTORAL.verse} palette={GRAFICOS_TILE} effect="flip" />
            </div>
          </div>
          <div className="order-4 hidden lg:block">
            <IAInsightCard
              {...showcaseDefinitions.miniversoGrafico.iaProfile}
              title="AL ENTRAR EN ESCENA…"
              compact
            />
          </div>
          {l3Rec?.step3 ? null : experienceDone ? (
            <div className="order-5">
              <button
                type="button"
                onClick={handleOpenPdf}
                className="w-full rounded-2xl border border-amber-400/40 bg-amber-500/10 px-6 py-4 text-sm font-semibold tracking-wide text-amber-200 shadow-[0_8px_32px_rgba(251,191,36,0.15)] transition hover:bg-amber-500/20 hover:shadow-[0_8px_40px_rgba(251,191,36,0.25)]"
              >
                ✦ Abrir swipe en PDF
              </button>
            </div>
          ) : null}
        </div>

        {showLoginOverlay ? <LoginOverlay onClose={handleCloseLogin} /> : null}
      </div>

      {isPdfOpen ? createPortal(
        <div className="fixed inset-0 z-[230] flex items-center justify-center overflow-y-auto overflow-x-hidden overscroll-none">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setIsPdfOpen(false)} />
          <div className="relative z-10 my-10 w-[calc(100vw-2rem)] max-w-4xl space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.4em] text-slate-400/70">Lectura en progreso</p>
                <h4 className="font-display text-2xl text-slate-100">{GRAFICOS_SWIPE_SHOWCASE.title}</h4>
                <p className="text-sm text-slate-300/80 leading-relaxed max-w-2xl">{GRAFICOS_SWIPE_SHOWCASE.description}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsPdfOpen(false)}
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
                    file={GRAFICOS_SWIPE_SHOWCASE.previewPdfUrl}
                    numPages={pdfNumPages}
                    pageWidth={pdfPageWidth}
                    onLoadSuccess={({ numPages }) => setPdfNumPages(numPages)}
                    onLoadError={() => setPdfLoadError('No pudimos cargar el fragmento. Intenta de nuevo más tarde.')}
                  />
                  <div ref={pdfEndSentinelRef} className="h-px w-full" aria-hidden="true" />
                </Suspense>
              )}
            </div>
          </div>
        </div>,
        document.body
      ) : null}

      {isImagePreviewOpen ? (
        <div className="fixed inset-0 z-[220] flex items-center justify-center overflow-y-auto overflow-x-hidden overscroll-none">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setIsImagePreviewOpen(false)} />
          <div className="relative z-10 my-10 w-[calc(100vw-2rem)] max-w-3xl space-y-4">
            <div className="flex justify-between items-center gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.35em] text-slate-400/80">Portada</p>
                <h4 className="font-display text-2xl text-slate-100">{GRAFICOS_SWIPE_SHOWCASE.title}</h4>
              </div>
              <button
                type="button"
                onClick={() => setIsImagePreviewOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:border-white/40"
                aria-label="Cerrar portada"
              >
                <ImageIcon size={16} />
              </button>
            </div>
            <div className="overflow-hidden rounded-3xl border border-white/15 bg-black/50">
              <img
                src={GRAFICOS_SWIPE_SHOWCASE.previewImage}
                alt={GRAFICOS_SWIPE_SHOWCASE.title}
                className="h-full w-full object-cover"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default PortalGraficos;
