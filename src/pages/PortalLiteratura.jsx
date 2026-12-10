import React, { useCallback, useEffect, useRef, useState } from 'react';
import useMusicaEnPausaMientras from '@/hooks/useMusicaEnPausaMientras';
import { useLocation , useNavigate } from 'react-router-dom';
import MiniVersoCard from '@/components/transmedia/MiniVersoCard';
import MiniverseIconBadge from '@/components/transmedia/MiniverseIconBadge';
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
import { fichaEnPasado } from '@/lib/fichaEnPasado';
import VideoNarrativeAutoplay from '@/components/VideoNarrativeAutoplay';
import { RESONANCE_BRIDGE_VIDEO_ENABLED, showcaseDefinitions } from '@/components/transmedia/transmediaConstants';
import PulseReactionCard from '@/components/portal/PulseReactionCard';
import LiteraturaAppOverlay from '@/components/novela/LiteraturaAppOverlay';
import { recordShowcaseLike } from '@/services/showcaseLikeService';
import { supabase } from '@/lib/supabaseClient';
import { sanitizeExternalHttpUrl } from '@/lib/urlSafety';
import { hasEnoughGAT } from '@/lib/gatAccess';
import { usePortalTracking } from '@/hooks/usePortalTracking';
import { useVitranaQuestion } from '@/hooks/useVitranaQuestion';
import useScrambleText from '@/hooks/useScrambleText';
import { resolvePortalRoute } from '@/lib/miniversePortalRegistry';


const LITERATURA_NOTA_AUTORAL = {
  title: '#LaPreguntaInsiste',
  verse: 'Escribí para entender\ny la página\nme abrió otra pregunta.',
};
const LITERATURA_TILE = {
  gradient: 'linear-gradient(135deg, rgba(26,24,60,0.95), rgba(59,43,95,0.85), rgba(108,56,118,0.7))',
  border: 'rgba(196,181,253,0.38)',
  text: '#ede9fe',
  accent: '#ddd6fe',
  background: 'rgba(26,24,60,0.74)',
};
const LITERATURA_COLLABORATORS = [
  {
    id: 'pepe-rojo',
    name: 'Pepe Rojo',
    role: 'Escritor y crítico cultural',
    bio: 'Acompañó la literatura de este miniverso con una lectura precisa y generosa. Su intervención dio claridad y ruta al futuro de la obra.',
    image: 'https://ytubybkoucltwnselbhc.supabase.co/storage/v1/object/public/equipo/peperojo.jpeg',
  },
  {
    id: 'groppe-imprenta',
    name: 'Groppe Libros',
    role: 'Edición física',
    bio: 'Acompañó la primera edición física de Mi Gato Encerrado con oficio paciente y preciso, dando cuerpo de libro a este universo.',
    image: 'https://ytubybkoucltwnselbhc.supabase.co/storage/v1/object/public/equipo/groppelibros.png',
  },
];
const LITERATURA_ENTRY = {
  eyebrow: 'Obra de origen',
  title: 'Mi Gato Encerrado',
  description: 'Leer este libro es algo parecido a despertar dentro de un libro.\n\n Una experiencia de autoficción expandida donde la escritura continúa lo que el escenario no alcanza a decir.',
  image: 'https://ytubybkoucltwnselbhc.supabase.co/storage/v1/object/public/Merch/ObraDestacadaLiteratura_pingpong.mp4',
};

const LITERATURA_CHIPS = ['Autoficción expandida', 'Fragmentos y voces', 'Escritura que acompaña'];
const LITERATURA_CHIP_CLASS = 'rounded-full border border-violet-200/35 bg-violet-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-violet-100';

function LiteraturaEntryCopy() {
  return (
    <>
      <p className="text-sm text-slate-200/90 leading-relaxed"><strong>Una novela de autoficción </strong> que se despliega entre lo real y lo imaginado, dejando que el lector complete la historia desde su propia experiencia en torno a una <em>supuesta</em> puesta en escena.</p>
      <div className="flex flex-wrap gap-2">
        {/* Los chips de la forma van aquí, en lugar de «Incluye artefacto
            interactivo», en teléfono y en escritorio: en el bloque «Tú en
            escena…» descuadraban (Carlos, 19 nov 2026: «hay que borrar el chip
            que dice incluye artefacto interactivo tanto de móviles como de
            escritorio. Y en su lugar dejar los chips»). */}
        {LITERATURA_CHIPS.map((chip) => (
          <span key={chip} className={LITERATURA_CHIP_CLASS} data-chip-de-la-forma>{chip}</span>
        ))}
      </div>
    </>
  );
}

const LITERATURA_BLOG_KEYS = [
  'miniversonovela',
  'novela',
  'literatura',
  'miniverso_novela',
  'miniverso-novela',
];
const LITERATURA_BLOG_KEY_SET = new Set(LITERATURA_BLOG_KEYS.map((key) => key.trim().toLowerCase()));



const ShowcaseReactionInline = ({ status, onReact }) => (
  <PulseReactionCard
    title="¡Déjanos un pulso!"
    description="De las nueve formas, ¿esta es una de tus favoritas?"
    successMessage="Gracias por tu pulso en este miniverso."
    status={status}
    onReact={onReact}
  />
);

const PortalLiteratura = () => {
  // Los cómplices dentro de la obra de origen, en el teléfono (Carlos, 3 dic
  // 2026): ComplicesEnLaObra pone el perfil sobre la obra y el pie debajo.
  const esTelefono = useEsTelefono();
  const [cajaDeLaObra, setCajaDeLaObra] = useState(null);
  const { user } = useAuth();
  usePortalTracking('literatura');
  const { question: vitranaQuestion } = useVitranaQuestion('literatura');
  const titleDisplay = useScrambleText('La escritura');
  const isAuthenticated = Boolean(user);
  const [showLoginOverlay, setShowLoginOverlay] = useState(false);
  const [showLoginHint, setShowLoginHint] = useState(false);
  const [latestLiteraturaReading, setLatestLiteraturaReading] = useState(null);
  const [isReadingTooltipOpen, setIsReadingTooltipOpen] = useState(false);
  const [reactionStatus, setReactionStatus] = useState('idle');
  const pulsoDeLaFicha = usePulsoDeLaFicha();
  const [isResonanceOpen, setIsResonanceOpen] = useState(false);
  const [l1Done, setL1Done] = useState(() => readResonanceProgress('literatura').l1Done);
  const [l2Answer, setL2Answer] = useState(() => readResonanceProgress('literatura').l2Answer);
  const [experienceDone, setExperienceDone] = useState(() => readResonanceProgress('literatura').experienceDone);
  const [l2Done, setL2Done] = useState(() => readResonanceProgress('literatura').l2Done);
  const [l3Rec, setL3Rec] = useState(() => readResonanceProgress('literatura').l3Recommendation);
  const [bitacoraDone, setBitacoraDone] = useState(() => readResonanceProgress('literatura').bitacoraDone);
  const refreshL1 = useCallback(() => {
    const p = readResonanceProgress('literatura');
    setL1Done(p.l1Done); setExperienceDone(p.experienceDone); setL2Done(p.l2Done); setL2Answer(p.l2Answer); setL3Rec(p.l3Recommendation); setBitacoraDone(p.bitacoraDone);
  }, []);
  const [showLiteraturaApp, setShowLiteraturaApp] = useState(false);
  // Con el artefacto abierto, la música espera (Carlos, 3 dic 2026).
  useMusicaEnPausaMientras(showLiteraturaApp);
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    if (location.state?.portalLaunchSource !== 'video-narrative-cta') return;
    try {
      const key = 'gatoencerrado:resonance:literatura';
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
  // Con el gesto ya registrado, el bloque de la ficha cuenta en pasado.
  const enPasado = fichaEnPasado('literatura');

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
      const s = JSON.parse(localStorage.getItem('gatoencerrado:resonance:literatura') || '{}');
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
      const key = 'gatoencerrado:resonance:literatura';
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
    const loadLatestLiteraturaReading = async () => {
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
        console.warn('[PortalLiteratura] No se pudo detectar lectura relacionada:', error);
        setLatestLiteraturaReading(null);
        return;
      }

      const firstMatch =
        Array.isArray(data) && data.length
          ? data.find((post) => {
              const key = String(post?.miniverso || '').trim().toLowerCase();
              return LITERATURA_BLOG_KEY_SET.has(key);
            }) ?? null
          : null;
      setLatestLiteraturaReading(firstMatch?.slug ? firstMatch : null);
    };

    loadLatestLiteraturaReading();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  useEffect(() => {
    if (latestLiteraturaReading?.slug) return;
    setIsReadingTooltipOpen(false);
  }, [latestLiteraturaReading?.slug]);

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


  const handleSendPulse = useCallback(async () => {
    if (!requireAuth()) return;
    if (reactionStatus === 'loading') return;

    setReactionStatus('loading');
    const { success } = await recordShowcaseLike({ showcaseId: 'miniversoNovela', user });
    if (success) {
      setReactionStatus('success');
    } else {
      setReactionStatus('idle');
    }
  }, [reactionStatus, requireAuth, user]);

  const literaturaReadingAuthorLabel = (latestLiteraturaReading?.author || '').trim() || 'autor invitado';
  const literaturaReadingThumbnailUrl =
    sanitizeExternalHttpUrl(latestLiteraturaReading?.featured_image_url) ||
    sanitizeExternalHttpUrl(latestLiteraturaReading?.cover_image) ||
    sanitizeExternalHttpUrl(latestLiteraturaReading?.image_url) ||
    sanitizeExternalHttpUrl(latestLiteraturaReading?.author_avatar_url) ||
    null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-black to-slate-900 text-slate-100">
      <div className="mx-auto w-full max-w-6xl px-4 py-4 md:py-8">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            {/* <PortalAuthButton onOpenLogin={handleOpenLogin} /> */}
            {showLoginHint ? (
              <div className="rounded-xl border border-purple-400/50 bg-purple-500/10 px-3 py-2 text-xs text-purple-100 shadow-[0_10px_30px_rgba(124,58,237,0.25)]">
                Inicia sesion para continuar. Usa el boton de arriba.
              </div>
            ) : null}
          </div>
          <div className="hidden lg:block">
            <PortalHeaderActions />
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-6">
          <div className="relative overflow-hidden rounded-[2.5rem] border border-white/10 [transform:translateZ(0)] bg-gradient-to-br from-slate-900/85 via-black/60 to-violet-900/25 shadow-[0_25px_65px_rgba(15,23,42,0.65)]">
            {/* En teléfono el sonido y el cierre suben a la esquina de la
                ficha, como en escritorio, donde estuvo el librito (Carlos, 19
                nov 2026). Antes iban al final de la página. */}
            <div className="absolute right-4 top-4 z-20 lg:hidden" data-controles-de-la-ficha>
              <PortalHeaderActions />
            </div>
            <div className="grid lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
              <div className="space-y-6 p-4 sm:p-6 lg:py-8 lg:pl-8 lg:pr-3">
                <div className="flex min-w-0 items-center gap-4">
                  <MiniverseIconBadge formatId="miniversoNovela" />
                  <div className="min-w-0 space-y-3">
                    <p className="text-xs uppercase tracking-[0.4em] text-violet-300">#Miniversos</p>
                    <h3 className="font-display text-3xl leading-tight text-white md:text-4xl">{titleDisplay}</h3>
                  </div>
                </div>
                <div className="space-y-3 leading-relaxed font-light">
                  <p className="text-lg leading-relaxed font-medium text-white mt-4">Aquí te encuentras en un lugar que no termina de decirse.</p>
                  <p className="text-base leading-relaxed text-slate-200/80">A diferencia de <em>La imagen</em>, que ocurre toda al mismo tiempo, <em>La escritura</em> necesita más tiempo para existir detrás de cada palabra — y seguirá exigiéndolo incluso después del punto final.</p>
                </div>
              </div>

              <div className="lg:hidden px-6 sm:px-8 pb-6">
                {/* Sin chips y sin «Conoce su gemelo»: descuadraban el bloque
                    (Carlos, 19 nov 2026). Los chips bajan a la obra destacada;
                    el chevron que sigue abajo dice que la ficha continúa. */}
                <IAInsightCard
                  {...showcaseDefinitions.miniversoNovela.iaProfile}
                  title="AL ENTRAR EN ESCENA…"
                  {...(enPasado ? { title: enPasado.title, notes: enPasado.notes } : {})}
                  compact
                />
              </div>

              <div className={`px-6 sm:px-8 pb-6 sm:pb-8 lg:py-8 lg:pl-3 lg:pr-8 transition-opacity duration-300${isResonanceOpen ? ' opacity-30 pointer-events-none lg:opacity-100 lg:pointer-events-auto' : ''}`}>
                <div className="mb-1 lg:mb-3">
                  <h4 className="font-display text-xl question-heading-voice">La obra toma forma</h4>
                </div>
                <div className="space-y-6 lg:flex lg:flex-col lg:gap-5 lg:space-y-0">
                  <VitranaQuestionReveal
                    question={l1Done ? (buildL1Acknowledgment('literatura', l2Answer) ?? LEVEL2_QUESTIONS['literatura']?.question ?? vitranaQuestion) : vitranaQuestion}
                    buttonLabel={l1Done ? 'Sigue donde quedaste →' : undefined}
                    enLaFicha
                    autoReveal={l1Done}
                    portal="literatura"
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
              formatId="miniversoNovela"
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
                portal="literatura"
                onOpenNarrative={() => setShowLiteraturaApp(true)}
                narrativeCTALabel="📖 Activar artefacto"
              />
            )}
          </div>

          {/* Pegado al pie de la pantalla mientras se ve la ficha; al bajar, se
              queda entre la ficha y la obra destacada. Solo en teléfono. */}
          <ChevronQueSigue className="pointer-events-none sticky bottom-0 z-30 -my-5 lg:hidden" />

          <div id="obra-destacada" className="lg:order-2 space-y-6 scroll-mt-20">
            <div className="rounded-2xl border border-white/10 bg-black/30 overflow-hidden">
              <div ref={setCajaDeLaObra} className="relative min-h-[30rem] overflow-hidden">
              {/* El librito, en la esquina de la obra destacada (Carlos, 15 nov
                  2026: «va a tener un mejor lugar ahí donde está la obra
                  destacada»). Antes iba en la esquina de la ficha. Queda
                  pendiente que cuente más de la obra: por qué es una forma. */}
            <div className="absolute top-4 right-4 z-10" data-librito-en-la-obra>
              <RelatedReadingTooltipButton
                slug={latestLiteraturaReading?.slug}
                authorLabel={literaturaReadingAuthorLabel}
                thumbnailUrl={literaturaReadingThumbnailUrl}
                ariaLabel="El Camerino"
                tone="cyan"
                miniversoLabel="La escritura"
              />
            </div>
                {/\.mp4($|\?)/i.test(LITERATURA_ENTRY.image) ? (
                  <video
                    ref={(el) => { if (el) { el.play().catch(() => {}); } }}
                    className="absolute inset-0 h-full w-full object-cover"
                    src={LITERATURA_ENTRY.image}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                  />
                ) : (
                  <img
                    src={LITERATURA_ENTRY.image}
                    alt={LITERATURA_ENTRY.title}
                    className="absolute inset-0 h-full w-full object-cover"
                    loading="lazy"
                  />
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/10 via-black/30 to-black/90" />
                <div className="absolute top-0 left-0 right-0 p-5">
                  <p className="mb-1 text-xs uppercase tracking-[0.35em] text-slate-300/75">{LITERATURA_ENTRY.eyebrow}</p>
                  <h5 className="font-display text-xl text-slate-100">{LITERATURA_ENTRY.title}</h5>
                </div>
                <div className="absolute bottom-0 inset-x-0 p-5 space-y-2">
                  <LiteraturaEntryCopy />
                </div>
              </div>
              {/* En el teléfono: los cómplices en una zona negra pegada a la obra,
                  y la pleca de las voces antes del verso (Carlos, 3 dic 2026). */}
              {esTelefono ? <ComplicesEnLaObra enElTelefono complices={LITERATURA_COLLABORATORS} caja={cajaDeLaObra} /> : null}
              <div className="px-6 pt-5 pb-6 space-y-4">
                <div className="lg:hidden space-y-4">
                  <div className="flex flex-col gap-3">
                    <p className="text-xs uppercase tracking-[0.35em] text-slate-400/70">Verso fundacional</p>
                    <MiniVersoCard title={LITERATURA_NOTA_AUTORAL.title} verse={LITERATURA_NOTA_AUTORAL.verse} palette={LITERATURA_TILE} effect="flip" />
                  </div>
                </div>
              </div>
            </div>

  
          </div>
          <div className="hidden lg:block lg:order-3 rounded-3xl border border-white/10 bg-black/30 p-6 space-y-6">
            <CollaboratorsPanel collaborators={LITERATURA_COLLABORATORS} accentClassName="text-violet-200/90" />
            <div className="flex flex-col gap-3">
              <p className="text-xs uppercase tracking-[0.35em] text-slate-400/70">Verso fundacional</p>
              <MiniVersoCard title={LITERATURA_NOTA_AUTORAL.title} verse={LITERATURA_NOTA_AUTORAL.verse} palette={LITERATURA_TILE} effect="flip" />
            </div>
          </div>
          <div className="order-4 hidden lg:block">
            <IAInsightCard
              {...showcaseDefinitions.miniversoNovela.iaProfile}
              title="AL ENTRAR EN ESCENA…"
              {...(enPasado ? { title: enPasado.title, notes: enPasado.notes } : {})}
              compact
            />
          </div>
          {/* «Abrir separador inteligente» (arquitectura vieja) se retiró el 14 oct
              2026 a pedido de Carlos: la única entrada al dispositivo es la escena. */}
        </div>

        {showLoginOverlay ? <LoginOverlay onClose={handleCloseLogin} /> : null}
      </div>

      <LiteraturaAppOverlay
        open={showLiteraturaApp}
        onRequireLogin={handleOpenLogin}
        onClose={(sessionContext) => {
          setShowLiteraturaApp(false);
          // D-69 (9 oct 2026): el sello lo da el gesto, no la ventana.
          // experience_ts lo escribe lib/sello.js cuando la app anuncia el
          // gesto (enunciado o declinado); cerrar sin gesto no sella. Aquí
          // solo se guarda el contexto del debate si la persona llegó a
          // "Iniciar debate": sin él, el Reseñador no arranca citando la
          // intuición como si fuera parte de una lectura que no ocurrió.
          if (sessionContext?.fragment_id) {
            try {
              const key = 'gatoencerrado:resonance:literatura';
              const existing = JSON.parse(localStorage.getItem(key) || '{}');
              localStorage.setItem(key, JSON.stringify({
                ...existing,
                l2_fragment_id: sessionContext.fragment_id,
                ...(sessionContext.plano ? { l2_plano: sessionContext.plano } : {}),
                ...(sessionContext.initiator ? { l2_initiator: sessionContext.initiator } : {}),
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
          refreshL1();
          setIsResonanceOpen(true);
        }}
      />
    </div>
  );
};

export default PortalLiteratura;
