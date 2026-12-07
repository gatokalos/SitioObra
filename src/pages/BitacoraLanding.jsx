import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import ResonanceModal from '@/components/portal/ResonanceModal';
import { MantoEstelar } from '@/components/transmedia/MemoriaSola';
import { CATALOG, readResonanceProgress } from '@/lib/bitacoraShared';
import LoginOverlay from '@/components/ContributionModal/LoginOverlay';
import { resolvePortalRoute } from '@/lib/miniversePortalRegistry';
import { setAnonIdOverride } from '@/lib/identity';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { ORACULO_RECOMMENDED_SHOWCASE_KEY } from '@/components/transmedia/transmediaConstants';
import { SEGUNDO_ACTO_SIN_PRIMER_ACTO } from '@/lib/segundoActoAbierto';

// Mismo criterio de acceso que handleFormatClick usa en Transmedia.jsx: un
// Un invitado sin cuenta solo puede entrar a la vitrina recomendada — cualquier
// otra requiere login. anon_id no es secreto (vive en el localStorage del propio
// visitante), así que sin este chequeo cualquiera podía usar su propio anon_id
// con m=<cualquier portal> para saltarse el desbloqueo (encontrado 2026-07-27).
// El 9 sep 2026 se retiró la segunda vía —una vitrina desbloqueada gastando
// GAT—: era residuo, y aquí tenía que caer igual que en Transmedia.jsx para que
// la regla no dependa de por dónde se entre.
function hasUnlockedAccess(formatId, isAuthenticated) {
  if (isAuthenticated) return true;
  // La forma que la persona ya empezó en este navegador es suya, la haya
  // recomendado el Oráculo o la haya elegido ella sin Primer acto (D-81,
  // Carlos, 6 dic 2026).
  const portal = CATALOG.find((c) => c.showcase === formatId)?.key;
  if (SEGUNDO_ACTO_SIN_PRIMER_ACTO && portal && readResonanceProgress(portal).l1Done) return true;
  try {
    const recommended = window.localStorage.getItem(ORACULO_RECOMMENDED_SHOWCASE_KEY);
    return Boolean(recommended && recommended === formatId);
  } catch {
    return false;
  }
}

const OBRA_API_URL = (import.meta.env.VITE_OBRA_API_URL ?? 'https://api.gatoencerrado.ai').replace(/\/+$/, '');

// Al llegar por el enlace manda el servidor, no lo que recuerda el aparato
// (Carlos, 28 nov 2026): en su iPhone, donde él ya había terminado el regreso
// de La escritura, el enlace de una persona de prueba abría en el pozo —el
// gato de neón con las palomitas— en lugar de la cabina. El registro local es
// por forma, no por persona. Si el servidor dice que el regreso de esa forma
// sigue pendiente para quien trae el enlace, lo que el aparato guardó de un
// regreso terminado es de otra persona (o quedó viejo) y se olvida.
const CAMPOS_DEL_REGRESO = [
  'bitacora_completed', 'bitacora_completed_at',
  'bitacora_p1_response', 'bitacora_p1_afirmativa',
  'bitacora_p2_response', 'bitacora_p3_response',
  'bitacora_p2_question', 'bitacora_p3_question',
  'palabra_elegida', 'ultima_propuesta', 'ultima_pregunta_abierta',
];
function olvidarRegresoLocal(portales) {
  for (const portal of portales) {
    try {
      const llave = `gatoencerrado:resonance:${portal}`;
      const r = JSON.parse(localStorage.getItem(llave));
      if (!r || !r.bitacora_completed) continue;
      for (const campo of CAMPOS_DEL_REGRESO) delete r[campo];
      localStorage.setItem(llave, JSON.stringify(r));
    } catch { /* sin almacenamiento */ }
  }
}

// Aterrizaje del aviso del regreso diferido (WhatsApp/push, días después).
// URL: /bitacora?t=<anon_id>            → D-35: un enlace por persona; las
//                                          formas pendientes las dice el servidor
//      /bitacora?t=<anon_id>&via=correo  → fase 2: por dónde volvió (correo, push, whatsapp)
//      (y desde el 4 nov 2026 la llegada se anota al abrir el enlace: POST /api/bitacora/llegada)
//      /bitacora?t=<anon_id>&m=<portal>  → enlaces anteriores, por forma
// El anon_id del link puede no coincidir con el de este navegador (el link
// puede abrirse en otro dispositivo) — se fuerza como identidad activa para
// esta pestaña, ver setAnonIdOverride en lib/identity.js.
const BitacoraLanding = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [showLogin, setShowLogin] = useState(false);
  // La llegada por el enlace (Carlos, 26 nov 2026): primero el espacio
  // sideral, y en él aparece el gato en la cabina, como si fuera el hero; ahí
  // empiezan ya las preguntas.
  const [cabinaALaVista, setCabinaALaVista] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setCabinaALaVista(true), 1400);
    return () => window.clearTimeout(t);
  }, []);
  const { user } = useAuth();
  const isAuthenticated = Boolean(user);

  const anonId = searchParams.get('t');
  const linkedPortal = searchParams.get('m');
  // Fase 2 (3 nov 2026): el enlace del aviso dice por dónde volvió la persona;
  // el modal lo manda al contestar (canal_regreso). Sin `via`, no se afirma nada.
  const via = searchParams.get('via');
  const bitacoraVia = ['correo', 'whatsapp', 'push'].includes(via) ? via : null;
  // null = todavía consultando; [] = nada pendiente
  const [ventana, setVentana] = useState(() => (linkedPortal ? [linkedPortal] : null));

  useEffect(() => {
    if (linkedPortal || !anonId) return undefined;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${OBRA_API_URL}/api/bitacora/pending?anon_id=${encodeURIComponent(anonId)}`);
        const data = await res.json();
        const pendientes = Array.isArray(data?.miniversos) ? data.miniversos : [];
        // Antes de que monte la cabina: ResonanceModal lee el registro local
        // al montar.
        olvidarRegresoLocal(pendientes);
        if (!cancelled) setVentana(pendientes);
      } catch {
        if (!cancelled) setVentana([]);
      }
    })();
    return () => { cancelled = true; };
  }, [anonId, linkedPortal]);

  // Llegada por el enlace (Carlos, 4 nov 2026): se anota en cuanto la persona
  // abre el enlace del aviso, conteste o no. Señal real, sin pixel. El servidor
  // guarda solo la primera vez; si falla, no pasa nada visible.
  useEffect(() => {
    if (!anonId || !bitacoraVia) return;
    fetch(`${OBRA_API_URL}/api/bitacora/llegada`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ anon_id: anonId, via: bitacoraVia }),
      keepalive: true,
    }).catch(() => {});
  }, [anonId, bitacoraVia]);

  // La forma más reciente de la ventana hospeda la pantalla; la respuesta
  // cubre todas (ver bitacoraVentana en ResonanceModal).
  const portalKey = linkedPortal ?? ventana?.[0] ?? null;

  // Efecto de módulo, no de React: debe correr antes de que ResonanceModal
  // monte y dispare sus propias llamadas (que leen ensureAnonId()).
  if (anonId) setAnonIdOverride(anonId);

  const entry = useMemo(() => CATALOG.find((c) => c.key === portalKey), [portalKey]);

  const handleClose = () => navigate('/', { replace: true });

  const handleOpenNarrative = () => {
    if (!hasUnlockedAccess(entry?.showcase, isAuthenticated)) {
      setShowLogin(true);
      return;
    }
    const route = resolvePortalRoute({ formatId: entry?.showcase });
    if (route) navigate(route);
  };

  const handleNavigateToRecommendation = (formatId) => {
    if (!hasUnlockedAccess(formatId, isAuthenticated)) {
      setShowLogin(true);
      return;
    }
    const route = resolvePortalRoute({ formatId });
    if (route) navigate(route);
  };

  if (anonId && !linkedPortal && ventana === null) {
    return (
      <div className="vestibulo-sideral fixed inset-0 z-[140] flex items-center justify-center text-slate-400/70" data-vestibulo-sideral>
        <MantoEstelar />
        <p className="relative text-xs uppercase tracking-[0.35em]">En escena</p>
      </div>
    );
  }

  if (!anonId || !entry) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-gradient-to-b from-slate-950 via-black to-slate-900 px-6 text-center text-slate-100">
        <p className="text-xs uppercase tracking-[0.35em] text-slate-400/70">En escena</p>
        <h1 className="font-display text-2xl">Este enlace ya no es válido.</h1>
        <p className="max-w-sm text-sm text-slate-400/80">
          Vuelve a #GatoEncerrado y retoma tu recorrido desde ahí.
        </p>
      </div>
    );
  }

  // El vestíbulo sideral a pantalla completa y, encima, la cabina del regreso
  // (la capa de ResonanceModal en modo vestíbulo: debajo no dibuja nada más).
  // La flecha de la cabina vuelve al sitio; al terminar, la caída al pozo y el
  // telón llevan a La Réplica.
  return (
    <div className="vestibulo-sideral fixed inset-0 z-[140]" data-vestibulo-sideral data-llegada-por-el-enlace>
      <MantoEstelar />
      {cabinaALaVista ? (
        <ResonanceModal
          open
          startInBitacora
          enElVestibulo
          bitacoraVentana={linkedPortal ? null : ventana}
          bitacoraVia={bitacoraVia}
          portal={portalKey}
          question={entry.q}
          onClose={handleClose}
          onOpenNarrative={handleOpenNarrative}
          onNavigateToRecommendation={handleNavigateToRecommendation}
          onRequireLogin={() => setShowLogin(true)}
        />
      ) : null}
      {showLogin ? <LoginOverlay onClose={() => setShowLogin(false)} /> : null}
    </div>
  );
};

export default BitacoraLanding;
