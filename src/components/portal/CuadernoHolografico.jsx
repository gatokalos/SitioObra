import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence, animate, useMotionValue } from 'framer-motion';
import { MessageCircle, Sparkles, BookOpen, Download, Bell, Check, Heart, ArrowLeft } from 'lucide-react';
import VitranaQuestionReveal from '@/components/portal/VitranaQuestionReveal';
import LoQueQuedo from '@/components/portal/LoQueQuedo';
import VideoNarrativeAutoplay from '@/components/VideoNarrativeAutoplay';
import IAInsightCard from '@/components/IAInsightCard';
import { useMobileVideoPresentation } from '@/hooks/useMobileVideoPresentation';
import { resolvePortalRoute } from '@/lib/miniversePortalRegistry';
import { createPortalLaunchState } from '@/lib/portalNavigation';
import { CATALOG, readResonanceProgress, momentoDeLaForma } from '@/lib/bitacoraShared';
import { acomodarEnOndas } from '@/lib/constelacionEnOndas';
import { PORTAL_EMBLEM_URL } from '@/lib/resonanceDramaturgy';
import { trazarGarabato } from '@/lib/constelacionGarabato';
import usePosterYaCargado from '@/hooks/usePosterYaCargado';
import { encenderPantallita, apagarPantallita, encenderAlAparecer, seVeDeVerdad, apagarHacia } from '@/lib/pantallita';
import { MantoEstelar } from '@/components/transmedia/MantoEstelar';
import { callarMusicaDelSegundoActo } from '@/lib/transmediaSectionAudio';
import { ensureAnonId } from '@/lib/identity';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import {
  showcaseDefinitions,
  formats,
  RESONANCE_BRIDGE_VIDEO_ENABLED,
} from '@/components/transmedia/transmediaConstants';

export { CATALOG };

// Vista reducida para un miniverso cuyo cuaderno holográfico todavía no se
// activó (bitacora_completed falso): sin pregunta ni CTA — esos exponían un
// loophole real (cualquiera podía recorrer las 9 esferas y usar el CTA de
// cada una para saltar a un portal no ganado). Solo las esferas de progreso,
// a modo de mapa de dónde quedó cada miniverso.
// La línea de la forma (D-42). Antes eran cuatro esferas iguales rotuladas
// "Nivel 1 · Nivel 2 · Nivel 3 · En escena": tres nombres de arquitectura
// interna y uno de la convención, sin que ninguno pesara más. Ahora se dibuja
// lo que a la persona le ocurrió: entró (En el foco), esperó (Entre bambalinas,
// tres días: un tramo punteado, vacío a propósito), respondió (En escena, el
// clímax: la única esfera que pesa) y lo que queda (Memoria, abierta porque de
// aquí se sale al acto final). Los tres niveles quedan plegados en el foco:
// para quien recorre fueron una sola cosa.
// Iconos (Carlos, 27 oct 2026: «¿Te cuadra el timeline con el dashboard?»; no
// cuadraba): cada nodo lleva el icono que ese momento ya tiene en el libreto y
// en las insignias de la vitrina —chispas para En el foco, libro para Memoria—
// y En escena recibe uno propio, la burbuja de la cabina, donde ocurre. Antes
// el ojo era el de Primera intuición y la llama la de Sentir la escena.
// 18 nov 2026 (Carlos): la línea es «el paréntesis entre el tercer momento y»
// lo que sigue; Entre bambalinas y el regreso son estados de la línea temporal,
// no fases adicionales. Dos rótulos cambian y nada más: el primer nodo decía
// «En el foco» (título que ese día pasó a «El foco cambia») y ahora lleva la
// ceja del tercer momento, «Al salir de escena»; el aro decía «En escena»,
// que nombraba un lugar y no decía que algo vuelve, y ahora dice «El Regreso»
// (palabra de Carlos). Los props conservan sus nombres de antes.
// El día del regreso el aro se enciende (Carlos, 18 nov 2026: «en el timeline
// sigue estando llamativo al salir de escena en vez de el regreso»): pesa como
// pesa la Memoria cuando la persona está en ella. La regla del 23 oct se
// cumple también aquí: encendido lo que está pasando.
const LineaDeLaForma = ({ portal, enFoco, focoCompleto, enEscena, regresoAbierto = false }) => {
  const gradient = PORTAL_GRADIENT[portal] ?? 'from-purple-400 via-fuchsia-500 to-rose-500';
  const rotulo = (activo) => `text-[0.6rem] uppercase tracking-wide ${activo ? 'text-slate-300' : 'text-slate-600'}`;
  const regresoVivo = regresoAbierto && !enEscena;
  // Dónde está la persona ahora, con algo de movimiento (Carlos, 24 nov 2026:
  // «necesito que haga algo de movimiento… para que refuerce detrás de la
  // bandeja morada que hay algo atrás. Y cuando lo revele, sepa que… en ese
  // lugar está ahorita»). Esperando, una luz recorre los puntitos hacia el
  // regreso; el regreso o la Memoria, cuando es su momento, laten con una onda.
  const esperando = focoCompleto && !regresoVivo && !enEscena;
  return (
    <div
      className="flex items-start justify-between gap-1 py-3"
      role="img"
      data-linea-de-la-forma
      data-regreso-vivo={regresoVivo ? '' : undefined}
      aria-label={
        enEscena
          ? 'Al salir de escena y El Regreso ya ocurrieron; estás en la Memoria'
          : regresoVivo
            ? 'Al salir de escena, completo. La pregunta volvió: estás en El Regreso'
            : focoCompleto
              ? 'Al salir de escena, completo. El Regreso sigue abierto'
              : enFoco ? 'Recorrido en curso' : 'Sin empezar'
      }
    >
      {/* Al salir de escena — el detonante (En el foco, en D-42) */}
      <div className="flex w-16 shrink-0 flex-col items-center gap-1.5">
        <span className="flex h-12 items-center">
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
              focoCompleto
                ? `bg-gradient-to-br ${gradient} shadow-[0_4px_14px_rgba(0,0,0,0.4)]`
                : enFoco
                  ? 'border border-white/40 bg-white/[0.06]'
                  : 'border border-dashed border-white/15 bg-white/[0.03]'
            }`}
          >
            <Sparkles size={14} className={focoCompleto ? 'text-white' : enFoco ? 'text-slate-300' : 'text-slate-600'} />
          </span>
        </span>
        <span className={`${rotulo(enFoco)} text-center leading-tight`}>Al salir de escena</span>
      </div>

      {/* Entre bambalinas — la retención: tres días en los que no pasa nada */}
      <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
        <span className="flex h-12 w-full items-center">
          <span className="relative w-full">
            <span className={`block w-full border-t-2 border-dotted ${focoCompleto ? 'border-white/35' : 'border-white/10'}`} />
            {esperando ? <span aria-hidden className="linea-espera__luz"><span className="linea-espera__ventana" /></span> : null}
          </span>
        </span>
        <span className={`${rotulo(focoCompleto)} text-center leading-tight`}>
          Entre bambalinas
          <span className="block normal-case tracking-normal opacity-70">3 días</span>
        </span>
      </div>

      {/* El Regreso — el clímax (En escena, en D-42). Si no ocurrió queda vacía, no apagada. Encendido
          lo que está pasando, no lo que ya pasó (Carlos, 23 oct 2026): cuando el
          regreso ya ocurrió, En escena queda cerrada y el punto vivo es Memoria. */}
      <div className="flex w-16 shrink-0 flex-col items-center gap-1.5">
        <span className="relative flex h-12 w-12 items-center justify-center">
          {regresoVivo ? (
            <>
              <span aria-hidden className={`absolute -inset-1 rounded-full bg-gradient-to-br ${gradient} opacity-30 blur-md`} />
              <span aria-hidden className="linea-onda" />
            </>
          ) : null}
          <span
            className={`relative flex items-center justify-center rounded-full transition ${
              enEscena
                ? `h-9 w-9 bg-gradient-to-br ${gradient} shadow-[0_4px_14px_rgba(0,0,0,0.4)]`
                : regresoVivo
                  ? `h-12 w-12 bg-gradient-to-br ${gradient} shadow-[0_6px_22px_rgba(0,0,0,0.45)]`
                  : focoCompleto
                    ? 'h-12 w-12 border-2 border-white/40 bg-transparent'
                    : 'h-12 w-12 border border-dashed border-white/15 bg-white/[0.03]'
            }`}
          >
            <MessageCircle size={enEscena ? 15 : 20} className={enEscena || regresoVivo ? 'text-white' : focoCompleto ? 'text-slate-300' : 'text-slate-600'} />
          </span>
        </span>
        <span className={`${regresoVivo ? 'text-[0.6rem] uppercase tracking-wide text-slate-100' : rotulo(enEscena || focoCompleto)} whitespace-nowrap ${enEscena ? '' : 'font-semibold'}`}>El Regreso</span>
      </div>

      <span className="flex h-12 w-5 shrink-0 items-center">
        <span className={`w-full border-t ${enEscena ? 'border-white/35' : 'border-white/10'}`} />
      </span>

      {/* Memoria — donde la persona está parada ahora: el punto vivo. */}
      <div className="flex w-14 shrink-0 flex-col items-center gap-1.5">
        <span className="relative flex h-12 w-12 items-center justify-center">
          {enEscena ? (
            <>
              <span aria-hidden className={`absolute -inset-1 rounded-full bg-gradient-to-br ${gradient} opacity-30 blur-md`} />
              <span aria-hidden className="linea-onda" />
            </>
          ) : null}
          <span
            className={`relative flex items-center justify-center rounded-full transition ${
              enEscena
                ? `h-12 w-12 bg-gradient-to-br ${gradient} shadow-[0_6px_22px_rgba(0,0,0,0.45)]`
                : 'h-8 w-8 border border-dashed border-white/15'
            }`}
          >
            {/* Memoria lleva corazón (Carlos, 2 dic 2026: «memoria como recordar, volver al corazón»; el librito ya es de La escritura y del camerino). */}
            <Heart size={enEscena ? 20 : 13} className={enEscena ? 'text-white drop-shadow-sm' : 'text-slate-600'} />
          </span>
        </span>
        <span className={rotulo(enEscena)}>Memoria</span>
      </div>
    </div>
  );
};

// ── La frase de memoria ─────────────────────────────────────────────────────
// Sustituye al verso de la vitrina en la forma ya recorrida: el verso invita,
// y aquí ya no hay a qué invitar. La memoria dice qué le pasó a la persona, con
// sus fechas. Las fechas vienen del servidor (el registro local no guarda
// cuándo se respondió); si no llegan, la frase se dice sin ellas. Nunca se
// vuelve al verso.
const OBRA_API_URL = (import.meta.env.VITE_OBRA_API_URL ?? 'https://api.gatoencerrado.ai').replace(/\/+$/, '');
const VENTANA_MAXIMA_DIAS = 7;

const fechaCorta = (iso) => {
  const d = iso ? new Date(iso) : null;
  if (!d || Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long' });
};

const useFechasDeLaForma = (portal, activo) => {
  const { isDevAuth } = useAuth();
  const [fechas, setFechas] = useState(null);
  useEffect(() => {
    if (!activo || !portal || isDevAuth) { setFechas(null); return undefined; }
    let vigente = true;
    (async () => {
      try {
        const res = await fetch(`${OBRA_API_URL}/api/huella?anon_id=${encodeURIComponent(ensureAnonId())}`);
        const data = await res.json();
        if (!vigente || !res.ok || !data.ok) return;
        const deEstaForma = (data.sesiones ?? []).filter((sesion) => sesion.miniverso_id === portal);
        const ultima = deEstaForma[deEstaForma.length - 1];
        if (!ultima) return;
        setFechas({
          entrada: ultima.created_at ?? null,
          regreso: ultima.bitacora_completed_at ?? null,
          disponible: ultima.bitacora_available_at ?? null,
        });
      } catch {}
    })();
    return () => { vigente = false; };
  }, [portal, activo, isDevAuth]);
  return fechas;
};

const diasEntre = (a, b) => Math.max(1, Math.round((new Date(b) - new Date(a)) / 86400000));
const enPalabras = (n) => (['', 'un día', 'dos días', 'tres días', 'cuatro días', 'cinco días', 'seis días', 'siete días'][n] ?? `${n} días`);

const FraseDeMemoria = ({ portal, enEscena, sinCierre = false }) => {
  const fechas = useFechasDeLaForma(portal, true);
  const entrada = fechaCorta(fechas?.entrada);
  let lineas;
  if (enEscena) {
    const espera = fechas?.entrada && fechas?.regreso ? enPalabras(diasEntre(fechas.entrada, fechas.regreso)) : null;
    lineas = [
      entrada ? `Entraste el ${entrada} con una intuición.` : 'Entraste con una intuición.',
      espera ? `Volviste ${espera} después y la respondiste.` : 'Volviste días después y la respondiste.',
      'Esto es lo que quedó.',
    ];
    // En escritorio lo que quedó está del otro lado, en el pozo.
    if (sinCierre) lineas.pop();
  } else {
    const cerrada = fechas?.disponible
      && Date.now() > new Date(fechas.disponible).getTime() + VENTANA_MAXIMA_DIAS * 86400000;
    lineas = [
      entrada ? `Entraste el ${entrada}.` : 'Entraste con una intuición.',
      cerrada ? 'La escena quedó abierta.' : 'La escena sigue abierta.',
    ];
  }
  return (
    <p className="memoria-descripcion mt-2 text-sm leading-relaxed text-slate-300/80">
      {lineas.map((linea) => <span key={linea} className="block">{linea}</span>)}
    </p>
  );
};

/* ─── Constantes ───────────────────────────────────────────────────────── */

const MERCH_BASE = 'https://ytubybkoucltwnselbhc.supabase.co/storage/v1/object/public/Merch';
const BASE_POSTER = `${MERCH_BASE}/posters`;

const PORTAL_GRADIENT = {
  obra:        'from-purple-400 via-fuchsia-500 to-rose-500',
  literatura:  'from-emerald-400 via-teal-500 to-cyan-500',
  artesanias:  'from-amber-400 via-orange-500 to-rose-500',
  grafico:     'from-fuchsia-400 via-purple-500 to-indigo-500',
  cine:        'from-rose-500 via-red-500 to-fuchsia-500',
  sonoridades: 'from-sky-400 via-cyan-500 to-indigo-500',
  movimiento:  'from-sky-400 via-emerald-500 to-cyan-500',
  juegos:      'from-amber-400 via-yellow-500 to-orange-500',
  oraculo:     'from-indigo-400 via-violet-500 to-purple-500',
};

// Emblemas de app ya presentados en la introducción de cada portal. Se cargan
// completos con object-contain: la esfera funciona como marco, no como máscara.
const PORTAL_APP_ICON_URL = {
  obra:        `${MERCH_BASE}/la_obra.png`,
  literatura:  `${MERCH_BASE}/literatura.png`,
  artesanias:  `${MERCH_BASE}/la_taza.png`,
  grafico:     `${MERCH_BASE}/los_graficos.png`,
  cine:        `${MERCH_BASE}/cortos.png`,
  sonoridades: `${MERCH_BASE}/sonoridades.png`,
  movimiento:  `${MERCH_BASE}/lasdiosas.png`,
  juegos:      `${MERCH_BASE}/juegos.png`,
  oraculo:     `${MERCH_BASE}/el_oraculo.png`,
};

const PORTAL_POSTER = {
  obra:        `${BASE_POSTER}/poster_obra.png`,
  artesanias:  `${BASE_POSTER}/poster_artesanias.png`,
  literatura:  `${BASE_POSTER}/poster_literatura.png`,
  grafico:     `${BASE_POSTER}/poster_graficos.png`,
  cine:        `${BASE_POSTER}/cine.png`,
  sonoridades: `${BASE_POSTER}/poster_sonoridades.png`,
  movimiento:  `${BASE_POSTER}/poster_movimiento.png`,
  juegos:      `${BASE_POSTER}/poster_juegos.png`,
  oraculo:     `${BASE_POSTER}/poster_oraculo.png`,
};

const HOLISTIC_QUESTION = '¿Qué le responderías, con tus propias palabras, a lo que esta obra cree saber de tus emociones?';

// Cuántos cuadernos del teléfono están pintando su propio manto (ver
// `conMantoPropio`): mientras haya uno, el manto del vestíbulo no titila.
let cuadernosConManto = 0;

const STARS = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: ((i * 37 + 13) % 97) + 1.5,
  top:  ((i * 53 + 7)  % 93) + 2,
  size: i % 5 === 0 ? 2 : 1,
  opacity: 0.1 + (i % 5) * 0.08,
}));

/* ─── Constelación ──────────────────────────────────────────────────────── */

// La figura del render de Carlos (14 nov 2026): «ya no es un centro y sus
// satélites. De hecho así sí parece una verdadera constelación que al clicar
// una forma, esta se pasa al primer plano (la esquina inferior derecha)».
// Nueve lugares sobre dos brazos que se enroscan; la forma elegida va al
// primer plano y las demás conservan el orden del catálogo y se recorren por
// la figura. Es un concepto a prueba (Carlos: «lo vamos a probar»): los
// brazos están dibujados aquí, no son su render.
// Cada lugar: centro (x, y) en % de la caja 4:3 y diámetro en % de su ancho.
const LUGARES = [
  { x: 85, y: 79, d: 21 },    // primer plano
  { x: 60.3, y: 78, d: 10.5 },
  { x: 44.7, y: 73.5, d: 11 },
  { x: 31.7, y: 62.5, d: 11 },
  { x: 25.7, y: 43.5, d: 11.5 },
  { x: 64.7, y: 50, d: 10.5 },
  { x: 69, y: 21.5, d: 11.5 },
  { x: 48.5, y: 15.5, d: 10.5 },
  { x: 16.5, y: 15, d: 13 },
];
const BRAZOS = [
  // brazo de arriba: del fondo al primer plano
  'M66,45 C108,62 150,30 194,46 S252,40 276,64 C312,96 300,132 259,150 C214,172 246,206 296,200 C328,196 352,214 340,238',
  // brazo de abajo
  'M103,130 C88,160 104,180 127,187 S160,214 179,220 S220,237 241,234 S300,252 340,238',
  // hebra exterior
  'M66,45 C14,84 26,146 103,130',
  // el rizo junto al primer plano
  'M340,238 C318,236 306,218 316,206 C324,197 338,202 336,212 C335,218 328,219 326,214',
];

// En pantallas angostas la figura no es este dibujo: las esferas se acomodan
// por regla en el marco que haya y el hilo se traza por donde quedaron
// (constelacionEnOndas.js; Carlos, 18 nov 2026). Antes, ese mismo día, hubo
// tres intentos con figuras dibujadas para teléfono —una serpentina que se
// leía como un 8, una espiral y esta misma figura volteada y estirada—; la
// volteada no servía en pantallas chicas, donde el marco no alcanza la altura.
// Al abrir, la figura de siempre: la del render en escritorio, las ondas en
// teléfono. Con cada clic en otra forma, un garabato nuevo
// (constelacionGarabato.js; Carlos, 18 nov 2026: «siempre diferentes maneras
// de hacer las conexiones»). El hilo nuevo se dibuja de punta a punta.
// Los dos botones de ensayo, solo en local: en escritorio llevan texto y son más anchos.
const izquierdaReservada = (ancho) => (import.meta.env.DEV ? (ancho >= 560 ? 320 : 96) : 0);

// Al fondo del pozo (Carlos, 18 nov 2026: «cuando llegue al fondo del pozo,
// desaparezcan las constelaciones y aparezca más nítida la imagen de fondo que
// corresponde a la forma»), el hilo y las esferas se apagan. Primero se quedó
// la esfera de la forma; esa misma noche se fue también (Carlos: «quizás se
// vería mejor sin el icono»).
// En el vestíbulo sideral (Carlos, 26 nov 2026) la constelación ocupa el
// perímetro de la ficha y deja al centro el hueco del bloque morado: desde el
// primer trazo es un garabato que esquiva ese hueco, con la elegida encima de
// la esquina del bloque (`vestibulo`: proporciones del marco). El bloque llega
// como `children`, entre las esferas de atrás y la elegida.
// `llegada`: la primera vez que se abre en el vestíbulo, la figura se arma a
// la vista —el hilo se traza de punta a punta y las esferas van llegando por
// el orden del hilo—, y después el bloque (Carlos, 26 nov 2026: «no nos prives
// de cómo se arma la primera vez la constelación… solo me toca ver la colita»).
function Constellation({ centerKey, onSelect, marco = null, enOndas = false, sinConstelacion = false, vestibulo = null, llegada = false, bloqueQuieto = false, brinquito = false, elegidaEncima = false, extraAbajo = 0, elegidaEn = null, lazoLigero = false, onBrillo = null, garabatoDesdeElInicio = false, sinReserva = false, onTocarLaElegida = null, invitarALaElegida = false, lazoComoImagen = false, rodeo = null, esperarRodeo = false, garabatoAlAbrir = false, anclaEnElBorde = null, esperarAncla = false, children = null }) {
  const i0 = Math.max(0, CATALOG.findIndex(p => p.key === centerKey));
  const N = CATALOG.length;
  // Cada cambio de forma cuenta. La semilla base cambia en cada visita, así
  // que tampoco se repite la serie de figuras.
  const cambios = useRef(0);
  const formaPrevia = useRef(centerKey);
  const semillaBase = useRef(1 + Math.floor(Math.random() * 100000));
  if (formaPrevia.current !== centerKey) {
    formaPrevia.current = centerKey;
    cambios.current += 1;
  }
  const W = marco?.ancho ?? 0;
  const H = marco?.alto ?? 0;
  // En teléfono, otra forma no lleva línea: las esferas chicas bajan a ocupar
  // su lugar, hasta la bandeja bajada, y la elegida se queda en su sitio fijo
  // (Carlos, 27 nov 2026: «veo que el espacio no se aprovecha»).
  const extra = Math.max(0, Math.round(extraAbajo));
  const HT = H + extra;
  const vuelta = cambios.current;
  // La figura se traza una vez por forma elegida y por ancho de pantalla. Si
  // solo cambia el alto —el bloque morado que se abre o se cierra—, la misma
  // figura se estira o se encoge, sin volver a trazarse (Carlos, 18 nov 2026:
  // «todo se reacomoda y eso es molesto. Se pierde la atención lo que
  // sucedió»). Hasta ese día, abrir el bloque sembraba otro garabato.
  const disposicion = useRef({ clave: null });
  const clave = `${rodeo ? 'rodeo' : vestibulo ? 'vestibulo' : enOndas ? 'ondas' : 'acostada'}|${vuelta}|${marco?.clave ?? W}|${extra > 0 ? 'abajo' : ''}|${anclaEnElBorde ? `borde${anclaEnElBorde.y}` : ''}`;
  if (W > 0 && H > 0 && !(esperarRodeo && !rodeo) && !(esperarAncla && !anclaEnElBorde) && disposicion.current.clave !== clave) {
    // `sinReserva`: la constelación de la tarjeta no le deja lugar al panel
    // de ensayo (solo existe en desarrollo y vive en la página, no en la tarjeta).
    const reserva = sinReserva ? 0 : izquierdaReservada(W);
    const ondasNuevas = enOndas && !vestibulo ? acomodarEnOndas(W, H, 0, N - 1, reserva) : null;
    let garabatoNuevo = null;
    if (rodeo) {
      // La tableta vertical (Carlos, 9 dic 2026: «No me gusta que se esté
      // desperdiciando toda esa área»; «Mientras siga haciendo la misma
      // dinámica de que hace rizomas y recovecos, todo bien»): el garabato
      // de escritorio a todo lo ancho y hasta abajo, rodeando la caja, que
      // va al centro con medidas de teléfono. El lazo termina en la esquina
      // de la caja, donde se sienta la elegida (`elegidaEn`). Se traza con la
      // caja de la primera medida; si después se abre o se cierra, la figura
      // no se vuelve a trazar.
      const D = Math.round(Math.min(0.21 * W, 170));
      const d = Math.max(44, Math.round(0.115 * W));
      garabatoNuevo = trazarGarabato(W, HT, semillaBase.current + vuelta, {
        D,
        d,
        cuantas: N - 1,
        izquierda: reserva,
        hueco: { x0: rodeo.x0 - 16, x1: rodeo.x1 + 16, y0: rodeo.y0 - 16, y1: HT },
        anclaEn: { x: rodeo.x1 - 16 - D / 2, y: rodeo.y0 },
      });
    } else if (vestibulo) {
      garabatoNuevo = trazarGarabato(W, H, semillaBase.current + vuelta, {
        D: Math.round(vestibulo.D * H),
        d: Math.round(vestibulo.d * H),
        cuantas: N - 1,
        izquierda: 64,
        hueco: { x0: vestibulo.hueco.x0 * W, x1: vestibulo.hueco.x1 * W, y0: vestibulo.hueco.y0 * H, y1: vestibulo.hueco.y1 * H },
        anclaEn: { x: vestibulo.ancla.x * W, y: vestibulo.ancla.y * H },
      });
    } else if (vuelta > 0 || garabatoAlAbrir || (garabatoDesdeElInicio && extra > 0)) {
      // `garabatoAlAbrir` (el cuaderno del teléfono, 10 dic 2026): también al
      // abrir un garabato nuevo. La figura de siempre en ondas era la misma
      // cada vez (Carlos: «parece como un 6 o una letra G… Lo he visto muy
      // repetitivo»).
      // Las esferas conservan el tamaño que tenían en la figura de siempre.
      // `garabatoDesdeElInicio` (la tarjeta, 8 dic 2026): la elegida sobre la
      // costura y las chicas también debajo, desde la primera figura.
      const D = ondasNuevas ? ondasNuevas.ancla.d : Math.round(0.21 * W);
      const d = ondasNuevas ? ondasNuevas.lugares[0].d : Math.max(44, Math.round(0.115 * W));
      // `anclaEnElBorde` (sin la pantallita, 10 dic 2026): la elegida en su
      // lugar de siempre, a media pantalla y a la derecha, sobre la orilla de
      // la barrita apagada; las chicas, arriba y abajo de ella (Carlos: «Yo la
      // tengo en un área… cerca de la mitad, pero a la derecha»).
      garabatoNuevo = anclaEnElBorde
        ? trazarGarabato(W, H, semillaBase.current + vuelta, { D, d, cuantas: N - 1, izquierda: reserva, anclaEn: { x: anclaEnElBorde.derecha - D / 2, y: anclaEnElBorde.y } })
        : extra > 0
        ? trazarGarabato(W, HT, semillaBase.current + vuelta, { D, d, cuantas: N - 1, izquierda: reserva, anclaEn: { x: W - D / 2 - 4, y: H - D / 2 - 4 } })
        : trazarGarabato(W, H, semillaBase.current + vuelta, { D, d, cuantas: N - 1, izquierda: reserva });
    }
    const abajoNuevo = Boolean(garabatoNuevo && extra > 0 && !vestibulo);
    disposicion.current = { clave, ondas: ondasNuevas, garabato: garabatoNuevo, W0: W, H0: abajoNuevo ? HT : H, abajo: abajoNuevo };
  }
  const { ondas = null, garabato = null, W0 = W, H0 = H, abajo = false } = disposicion.current;
  const enPixeles = garabato ?? ondas;
  // Los lugares van en proporción del marco en que se trazaron; si el marco
  // se achica, las esferas se achican en la misma medida y no se enciman.
  const escala = W0 > 0 && H0 > 0 ? Math.min(1, W / W0, (abajo ? HT : H) / H0) : 1;
  const figura = garabato ? 'garabato' : ondas ? 'en-ondas' : 'acostada';
  const primera = llegada && vuelta === 0;
  const trazos = garabato
    ? [{ d: garabato.hilo }]
    : ondas
      // El cierre va tenue, como la hebra exterior que cierra la figura de escritorio.
      ? [{ d: ondas.hilo }, { d: ondas.cierre, tenue: true }].filter((t) => t.d)
      : BRAZOS.map((d, i) => ({ d, tenue: i === 2 }));
  // En la tarjeta, el lazo es una imagen (Carlos, 9 dic 2026: «en la galería
  // estoy notando brincos… lo que necesitamos es de que solo sea un PNG»).
  // Medido al deslizar la galería del teléfono: con el brillo del lazo (ruido,
  // desplazamiento y desenfoque) había nueve tirones de ~200 ms; sin él,
  // ninguno. Se arma una vez con el lazo de la persona, con los mismos
  // filtros, y el navegador lo pinta como una foto: moverla ya no los
  // recalcula. Con margen, para que el brillo no se corte en las orillas.
  const firmaDelLazo = trazos.map((t) => `${t.tenue ? '~' : ''}${t.d}`).join('|');
  const lazoEnImagen = React.useMemo(() => {
    if (!lazoComoImagen || !enPixeles || !(W0 > 0 && H0 > 0)) return null;
    const mx = Math.round(W0 * 0.12);
    const my = Math.round(H0 * 0.12);
    const ancho = W0 + 2 * mx;
    const alto = H0 + 2 * my;
    const fijo = ' vector-effect="non-scaling-stroke"';
    const grupos = firmaDelLazo.split('|').map((t) => {
      const tenue = t.startsWith('~');
      const d = tenue ? t.slice(1) : t;
      return `<g fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="${tenue ? 0.45 : 1}">`
        + `<path d="${d}" stroke="rgba(214,150,70,0.42)" stroke-width="13" filter="url(#halo)"${fijo}/>`
        + `<path d="${d}" stroke="rgba(236,180,100,0.45)" stroke-width="4" filter="url(#hebra)"${fijo}/>`
        + `<path d="${d}" stroke="rgba(240,190,110,0.55)" stroke-width="2" filter="url(#brillo)"${fijo}/>`
        + `<path d="${d}" stroke="rgba(255,230,180,0.55)" stroke-width="0.6"${fijo}/></g>`;
    }).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="${-mx} ${-my} ${ancho} ${alto}"><defs>`
      + '<filter id="halo" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="ruido"/><feDisplacementMap in="SourceGraphic" in2="ruido" scale="16" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="5"/></filter>'
      + '<filter id="hebra" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="3" result="ruido"/><feDisplacementMap in="SourceGraphic" in2="ruido" scale="9" xChannelSelector="G" yChannelSelector="R"/><feGaussianBlur stdDeviation="1.6"/></filter>'
      + '<filter id="brillo" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.1"/></filter>'
      + `</defs>${grupos}</svg>`;
    return { src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, mx, my, ancho, alto };
  }, [lazoComoImagen, Boolean(enPixeles), W0, H0, firmaDelLazo]); // eslint-disable-line react-hooks/exhaustive-deps
  // En el teléfono, al cambiar de forma (Carlos, 3 dic 2026: «Sí, hazlo así en
  // el teléfono»): la textura del lazo (chHalo, chHebra) se repintaba en cada
  // cuadro del dibujo y trababa el teléfono más de un segundo; las esferas se
  // quedaban a medio viaje y luego brincaban. Ahora se dibuja la línea fina y
  // la textura entra al terminar, en una capa aparte que se funde sin
  // repintarse. El lazo terminado es el mismo.
  // Desde la tarde del mismo día también en la llegada: el póster de la forma
  // espera a que el lazo se encienda y entra con su brillo (Carlos: «Se ve el
  // fondo estelar y cuando finalmente aparece el brillo en el lazo, que
  // simultáneamente aparezca la imagen»). Solo cuando la línea de verdad se
  // dibuja; si no, la textura no tendría cuándo entrar.
  const ligero = lazoLigero && ((primera && Boolean(enPixeles)) || Boolean(garabato));
  const claveDelDibujo = `${figura}-${vuelta}`;
  const [dibujado, setDibujado] = useState(null);
  const texturaLista = ligero && dibujado === claveDelDibujo;
  const [texturaVisible, setTexturaVisible] = useState(null);
  useEffect(() => {
    if (!texturaLista) return undefined;
    let segundo = null;
    const primero = window.requestAnimationFrame(() => {
      segundo = window.requestAnimationFrame(() => setTexturaVisible(claveDelDibujo));
    });
    return () => { window.cancelAnimationFrame(primero); if (segundo) window.cancelAnimationFrame(segundo); };
  }, [texturaLista, claveDelDibujo]);
  const texturaEncendida = texturaLista && texturaVisible === claveDelDibujo;
  // Avisa cuándo el lazo ya brilla: mientras se dibuja, el cuaderno guarda el
  // póster; con el brillo, lo enseña. Sin dibujo ligero, brilla desde ya.
  useEffect(() => {
    if (!onBrillo) return;
    onBrillo(ligero ? texturaEncendida : true);
  }, [ligero, texturaEncendida, claveDelDibujo]); // eslint-disable-line react-hooks/exhaustive-deps

  // Al llegar, la figura ya no se dibuja provisional y luego se acomoda: hasta
  // saber el tamaño de su marco no hay constelación, y la primera colocación
  // aparece en su lugar, con un fundido; el viaje de las esferas (0.6 s) queda
  // para cuando se toca otra forma (Carlos, 24 nov 2026: «se acomoda 3 veces»).
  const medida = W > 0 && H > 0;
  const [colocada, setColocada] = useState(false);
  useEffect(() => {
    if (!medida || colocada) return undefined;
    const cuadro = window.requestAnimationFrame(() => window.requestAnimationFrame(() => setColocada(true)));
    return () => window.cancelAnimationFrame(cuadro);
  }, [medida, colocada]);

  // El brinquito (Carlos, 27 nov 2026: «se pierde el riesgo de que el usuario
  // no detecte que las constelaciones son interactivas… un pequeño jiggle
  // esporádico de las esferas»): cada tanto, una esfera que no es la del
  // centro se mece. Empieza cuando la figura ya se armó y se calla en cuanto
  // la persona toca otra esfera: ya lo descubrió. Va con la Web Animations
  // API y `rotate`/`scale` sueltos, para no pisar el translate de la esfera
  // ni la animación de llegada.
  const raizRef = useRef(null);
  useEffect(() => {
    if (!brinquito || !medida || vuelta > 0) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    let previa = null;
    let intervalo = null;
    const mecer = () => {
      const esferas = [...(raizRef.current?.querySelectorAll('button[data-puede-brincar]') ?? [])]
        .filter((e) => e !== previa);
      if (!esferas.length || typeof esferas[0].animate !== 'function') return;
      const esfera = esferas[Math.floor(Math.random() * esferas.length)];
      previa = esfera;
      esfera.animate([
        { rotate: '0deg', scale: 1 },
        { rotate: '-7deg', scale: 1.06, offset: 0.15 },
        { rotate: '6deg', offset: 0.35 },
        { rotate: '-4deg', offset: 0.55 },
        { rotate: '2deg', offset: 0.75 },
        { rotate: '0deg', scale: 1 },
      ], { duration: 800, easing: 'ease-in-out' });
    };
    const inicio = window.setTimeout(() => { mecer(); intervalo = window.setInterval(mecer, 2200); }, llegada ? 4200 : 1500);
    return () => { window.clearTimeout(inicio); if (intervalo) window.clearInterval(intervalo); };
  }, [brinquito, medida, vuelta, llegada]);

  if (!medida || (esperarRodeo && !rodeo)) return <div className="relative w-full h-full" />;

  return (
    <motion.div
      ref={raizRef}
      className="relative w-full h-full"
      /* Con espacio abajo, la figura se alarga por debajo de su caja. */
      style={abajo ? { height: HT } : undefined}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    >
      {/* La textura del lazo, en su propia capa: se pinta una vez, ya
          dibujado, y se funde (teléfono). Va debajo de la línea: solo el halo
          y la hebra. La línea que se dibujó no se toca; así nada se vuelve a
          calcar encima (Carlos, 3 dic 2026: «hay un pequeño brinco. Pareciera
          que se vuelve a calcar la línea que tiene la textura»). */}
      {/* La caja que se funde es la de afuera, en su propia capa: Safari
          pinta la textura una vez y solo funde la imagen ya pintada. Fundir el
          svg mismo lo obligaba a repintar los filtros en cada paso (tres
          cuadros de ~200 ms; Carlos lo vio como un brinco). Entra al 2 %, que
          no se ve: en cero Safari no la pinta y luego la pintaba dos veces. */}
      {lazoEnImagen ? (
        <img
          src={lazoEnImagen.src}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          className="pointer-events-none absolute select-none"
          style={{
            zIndex: 1,
            left: `${(-lazoEnImagen.mx / W0) * 100}%`,
            top: `${(-lazoEnImagen.my / H0) * 100}%`,
            width: `${(lazoEnImagen.ancho / W0) * 100}%`,
            height: `${(lazoEnImagen.alto / H0) * 100}%`,
            maxWidth: 'none',
            opacity: sinConstelacion ? 0 : 1,
          }}
          data-lazo-en-imagen
        />
      ) : null}
      {!lazoEnImagen && texturaLista ? (
        <div
          key={claveDelDibujo}
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{ zIndex: 1, opacity: sinConstelacion ? 0 : texturaEncendida ? 1 : 0.02, transition: 'opacity 0.6s ease', willChange: 'opacity', transform: 'translateZ(0)' }}
          data-textura-del-lazo
        >
          <svg
            viewBox={enPixeles ? `0 0 ${W0} ${H0}` : '0 0 400 300'}
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full overflow-visible"
          >
            {trazos.map(({ d, tenue }, i) => (
              <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={tenue ? 0.45 : 1}>
                <path d={d} stroke="rgba(214,150,70,0.42)" strokeWidth="13" filter="url(#chHalo)" vectorEffect={enPixeles ? 'non-scaling-stroke' : undefined} />
                <path d={d} stroke="rgba(236,180,100,0.45)" strokeWidth="4" filter="url(#chHebra)" vectorEffect={enPixeles ? 'non-scaling-stroke' : undefined} />
              </g>
            ))}
          </svg>
        </div>
      ) : null}
      {lazoEnImagen ? null : (
      <svg data-figura={figura} data-estilo={garabato?.estilo} viewBox={enPixeles ? `0 0 ${W0} ${H0}` : '0 0 400 300'} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible pointer-events-none" style={{ zIndex: 1, opacity: sinConstelacion ? 0 : 1, transition: 'opacity 0.9s ease' }} aria-hidden="true">
        <defs>
          <filter id="chHalo" x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="ruido" />
            <feDisplacementMap in="SourceGraphic" in2="ruido" scale="16" xChannelSelector="R" yChannelSelector="G" />
            <feGaussianBlur stdDeviation="5" />
          </filter>
          <filter id="chHebra" x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="3" result="ruido" />
            <feDisplacementMap in="SourceGraphic" in2="ruido" scale="9" xChannelSelector="G" yChannelSelector="R" />
            <feGaussianBlur stdDeviation="1.6" />
          </filter>
          <filter id="chBrillo" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1.1" />
          </filter>
        </defs>
        {trazos.map(({ d, tenue }, i) => {
          // El garabato se dibuja de punta a punta mientras las esferas viajan.
          const dibujo = primera && enPixeles
            ? { initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { duration: 1.9, delay: 0.6, ease: [0.45, 0, 0.2, 1] } }
            : garabato
              ? { initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { duration: 1.3, ease: [0.45, 0, 0.2, 1] } }
              : { initial: false };
          // Ligero: se dibujan el brillo y el hilo, los mismos del lazo
          // terminado, y se quedan; al terminar avisa, y debajo entra la
          // textura (el halo y la hebra) en su capa.
          const alTerminar = ligero && i === 0 ? { onAnimationComplete: () => setDibujado(claveDelDibujo) } : {};
          return (
            <g key={`${figura}-${vuelta}-${i}`} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={tenue ? 0.45 : 1}>
              {/* Sin engrosarse ni adelgazarse cuando la figura se estira. */}
              {ligero ? null : <motion.path d={d} stroke="rgba(214,150,70,0.42)" strokeWidth="13" filter="url(#chHalo)" vectorEffect={enPixeles ? 'non-scaling-stroke' : undefined} {...dibujo} />}
              {ligero ? null : <motion.path d={d} stroke="rgba(236,180,100,0.45)" strokeWidth="4" filter="url(#chHebra)" vectorEffect={enPixeles ? 'non-scaling-stroke' : undefined} {...dibujo} />}
              <motion.path d={d} stroke="rgba(240,190,110,0.55)" strokeWidth="2" filter="url(#chBrillo)" vectorEffect={enPixeles ? 'non-scaling-stroke' : undefined} {...dibujo} {...alTerminar} />
              <motion.path d={d} stroke="rgba(255,230,180,0.55)" strokeWidth="0.6" vectorEffect={enPixeles ? 'non-scaling-stroke' : undefined} {...dibujo} />
            </g>
          );
        })}
      </svg>
      )}

      {CATALOG.map((forma, i) => {
        const turno = (i - i0 + N) % N;
        const lugar = enPixeles ? (turno === 0 ? enPixeles.ancla : enPixeles.lugares[turno - 1]) : LUGARES[turno];
        if (!lugar) return null;
        const alFrente = forma.key === centerKey;
        const apagada = sinConstelacion;
        const avance = readResonanceProgress(forma.key);
        // Los emblemas recortados de las esferas (lib/resonanceDramaturgy.js,
        // 24 nov 2026): los originales traen una orilla semitransparente que
        // asomaba como franja oscura dentro del círculo.
        const icono = PORTAL_EMBLEM_URL[forma.key] ?? PORTAL_APP_ICON_URL[forma.key];
        return (
          <button
            key={forma.key}
            type="button"
            onClick={apagada ? undefined : alFrente ? (onTocarLaElegida ?? undefined) : () => onSelect(forma.key)}
            aria-current={alFrente ? 'true' : undefined}
            aria-expanded={alFrente && onTocarLaElegida ? !invitarALaElegida : undefined}
            aria-hidden={apagada ? 'true' : undefined}
            tabIndex={apagada ? -1 : undefined}
            style={{
              position: 'absolute',
              // En teléfono, con la bandeja abierta, la elegida se sienta en el
              // borde de la bandeja (`elegidaEn`, en píxeles de la caja): mitad
              // fuera, mitad dentro, en la esquina vacía de la cabecera (Carlos,
              // 30 nov 2026, noche: «construye la tercera»). Viaja hasta ahí con
              // la misma transición de 0,6 s y vuelve a su sitio al cerrarse.
              left: alFrente && elegidaEn ? `${elegidaEn.x}px` : enPixeles ? `${(lugar.x / W0) * 100}%` : `${lugar.x}%`,
              top: alFrente && elegidaEn ? `${elegidaEn.y}px` : enPixeles ? `${(lugar.y / H0) * 100}%` : `${lugar.y}%`,
              transform: 'translate(-50%, -50%)',
              width: enPixeles ? `${lugar.d * escala}px` : `${lugar.d}%`,
              // En la figura dibujada las esferas chicas no bajan del tamaño
              // de un dedo; en ondas, la regla ya lo cuida.
              minWidth: enPixeles || alFrente ? undefined : '2.75rem',
              aspectRatio: '1',
              // En teléfono la elegida va por encima de la bandeja de vidrio;
              // las demás, detrás (propuesta de Carlos, 27 nov 2026).
              zIndex: alFrente ? (elegidaEncima ? 25 : vestibulo ? 5 : 4) : (elegidaEncima ? 4 : 3),
              cursor: apagada || (alFrente && !onTocarLaElegida) ? 'default' : 'pointer',
              opacity: apagada ? 0 : 1,
              pointerEvents: apagada ? 'none' : undefined,
              transition: colocada
                ? 'left 0.6s cubic-bezier(.5,.05,.2,1), top 0.6s cubic-bezier(.5,.05,.2,1), width 0.6s cubic-bezier(.5,.05,.2,1), opacity 0.9s ease'
                : 'none',
              // Llegan por el orden del hilo, la elegida al final.
              animationDelay: primera ? `${0.8 + (turno === 0 ? N : turno) * 0.17}s` : undefined,
            }}
            data-llega={primera ? '' : undefined}
            data-puede-brincar={alFrente || apagada ? undefined : ''}
            className={`group rounded-full bg-black ${primera ? 'vestibulo-esfera-llega ' : ''}${alFrente
              ? 'ring-2 ring-white/30 shadow-[0_0_60px_rgba(240,190,110,0.28)]'
              : 'border border-white/25 shadow-[0_8px_24px_rgba(0,0,0,0.5)] hover:border-white/45'}`}
            aria-label={alFrente ? (forma.form ?? forma.name) : `Abrir ${forma.form ?? forma.name}`}
            title={forma.form ?? forma.name}
          >
            {/* En el teléfono, la elegida abre y cierra su caja (Carlos, 9 dic
                2026: «que la esfera agrandada mostrara un aliciente para
                hacerle otro tap, y eso desplegara y colapsara la caja»).
                Cerrada la caja, la esfera respira con el aro de las tres
                esferas del Primer acto, el que ya dice «tócame». */}
            {alFrente && invitarALaElegida ? <span aria-hidden="true" className="esfera-que-invita" /> : null}
            {/* El recorte redondo va en la imagen, no en el botón: el punto de
                la forma terminada o activa queda sobre el borde, a la vista
                (Carlos, 2 dic 2026: «se lo comen… queda detrás del recorte»). */}
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
              {icono ? (
                <img
                  src={icono}
                  alt=""
                  aria-hidden="true"
                  className={`absolute inset-0 h-full w-full scale-[1.04] object-cover transition duration-300 ${alFrente ? '' : 'group-hover:scale-[1.09]'}`}
                />
              ) : null}
              <span
                className="absolute inset-0 rounded-full shadow-[inset_-10px_-12px_20px_rgba(0,0,0,0.48),inset_7px_7px_13px_rgba(255,255,255,0.12)]"
                style={{ background: 'radial-gradient(circle at 30% 22%, rgba(255,255,255,0.18), transparent 32%)' }}
              />
            </span>
            {/* Sobre el borde, abajo a la derecha (a 45°). */}
            {!alFrente && avance.l2Done && <span aria-hidden="true" className="pointer-events-none absolute z-[1] h-2.5 w-2.5 rounded-full border border-black/70 bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]" style={{ left: 'calc(85.36% - 5px)', top: 'calc(85.36% - 5px)' }} />}
            {!alFrente && avance.l1Done && !avance.l2Done && <span aria-hidden="true" className="pointer-events-none absolute z-[1] h-2.5 w-2.5 rounded-full border border-black/70 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]" style={{ left: 'calc(85.36% - 5px)', top: 'calc(85.36% - 5px)' }} />}
          </button>
        );
      })}
      {children ? (
        <motion.div
          className="absolute inset-0 pointer-events-none"
          style={{ zIndex: 4 }}
          /* Desde el fondo del pozo el bloque ya está ahí: es la ficha que se
             queda, y la constelación se arma a su alrededor (1 dic 2026). */
          /* Desde el 9 dic 2026 el bloque no se funde: aparece y se enciende
             como pantallita (CajaQueRespira). */
          initial={llegada && !bloqueQuieto ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.05, delay: llegada && !bloqueQuieto ? BLOQUE_EN_LA_LLEGADA : 0 }}
        >
          {children}
        </motion.div>
      ) : null}
    </motion.div>
  );
}

// El vestíbulo en escritorio, en proporciones de la caja de la constelación:
// el hueco del bloque al centro, la elegida en su esquina de abajo a la
// derecha (encima del bloque), y los diámetros contra el alto de la caja.
const VESTIBULO_EN_ESCRITORIO = {
  hueco: { x0: 0.25, x1: 0.75, y0: 0.18, y1: 0.74 },
  ancla: { x: 0.735, y: 0.76 },
  D: 0.27,
  d: 0.155,
};

/* ─── Panel inferior ────────────────────────────────────────────────────── */

// Un solo bloque por forma al centro (Carlos, 27 oct 2026): su nombre y una
// fila de acción. Sin categoría ni verso (Carlos, 28 oct 2026: «Simplifiqué el
// bloque, quitando la ceja y los tres versos»). Nada queda suelto entre la
// constelación y el bloque; la línea de la forma va arriba de él.
// Desde el 18 nov 2026 (Carlos: «necesito que el chevron esté en el renglón
// de arriba, donde está la ceja y el título. Y luego borras el mensaje de al
// entrar en escena… Y ya así, ya los dos son iguales») la cabecera misma es
// el renglón que despliega: un solo renglón cerrado, para no apretar la
// constelación en pantallas chicas. Igual en el bloque de la espera.
// La bandeja (Carlos, 24 nov 2026): en pantallas chicas el bloque morado ya
// no se despliega empujando la constelación, que se encogía y volvía a trazar
// el lazo. Cerrado se queda en su lugar; abierto, su contenido sube encima, en
// vidrio, desde la orilla de abajo, y nada de atrás se mueve. `anclaRef` es el
// bloque cerrado: la bandeja toma su ancho y su pie.
// Deslizar el dedo (Carlos, 24 nov 2026: «le estoy haciendo swipe y no
// obedece»): hacia arriba sobre el bloque cerrado lo abre; hacia abajo sobre la
// bandeja la cierra. Un deslizamiento no cuenta como toque.
const gestosDeDeslizar = ({ alSubir = null, alBajar = null }) => {
  let inicio = null;
  return {
    onTouchStart: (e) => { const t = e.touches[0]; inicio = t ? { x: t.clientX, y: t.clientY } : null; },
    onTouchEnd: (e) => {
      const t = e.changedTouches[0];
      if (!inicio || !t) return;
      const dy = t.clientY - inicio.y;
      const dx = t.clientX - inicio.x;
      inicio = null;
      if (Math.abs(dy) < 28 || Math.abs(dy) < Math.abs(dx)) return;
      if (dy < 0 && alSubir) { e.preventDefault(); alSubir(); }
      if (dy > 0 && alBajar) { e.preventDefault(); alBajar(); }
    },
  };
};

const CURVA = [0.2, 0.8, 0.2, 1];

// El alto de una caja que cambia de contenido: la primera vez se fija sin
// moverse; después llega a su nuevo alto despacio. Con `animate={{ height }}`
// framer leía el alto ya cambiado y no animaba nada.
function useAltoQueRespira() {
  const alto = useMotionValue('auto');
  const fijado = useRef(false);
  const llevarA = (px) => {
    if (!fijado.current) { fijado.current = true; alto.set(px); return; }
    animate(alto, px, { duration: 0.4, ease: CURVA });
  };
  return [alto, llevarA];
}

// Un contenido que cambia sin desaparecer (Carlos, 24 nov 2026: «no me gusta
// que desaparezca el bloque morado y el timeline cada vez que cambia la
// constelación… que el bloque morado refleje lo que se va cambiando»). La
// caja se queda; lo de adentro se funde con lo nuevo y la caja toma su nuevo
// alto despacio, así nada de abajo brinca.
// El relevo de un contenido por otro (8 dic 2026, Carlos: «se está viendo
// muy sloppy, muy glitchy el cuaderno holográfico cada vez que cambio de
// formas»): lo viejo sale rápido y lo nuevo entra después, sin encimarse. Antes
// los dos se fundían a la vez y por un instante se leían los dos textos.
const RELEVO = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.25, delay: 0.14 } },
  exit: { opacity: 0, transition: { duration: 0.12 } },
};
function Fundido({ k, children }) {
  const medida = useRef(null);
  const [alto, llevarA] = useAltoQueRespira();
  useLayoutEffect(() => {
    const el = medida.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const medir = () => llevarA(el.offsetHeight);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <motion.div style={{ height: alto }}>
      <div ref={medida} className="relative">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div key={k} {...RELEVO}>
            {children}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

// El bloque morado en escritorio: siempre abierto, una sola caja que se queda
// mientras cambia la forma del centro.
// Las cajas del cuaderno son la pantallita de la cabina y se encienden como
// tele de bulbos al aparecer (Carlos, 9 dic 2026: «esa pantalla verde iba a
// ser mejor si se parecía a la de iniciar sesión que tenemos en el menú y en
// el programa de mano… puede empezar como televisión de bulbos»; «Todas,
// homogéneo en el cuaderno»). Al cambiar de esfera no se vuelve a encender:
// lo de adentro se funde, como antes.
// Se enciende cuando de verdad se ve (encenderAlAparecer): en la llegada de
// escritorio el bloque espera a que se arme la constelación; en otras
// entradas, a que el cuaderno termine de fundirse.
const BLOQUE_EN_LA_LLEGADA = 2.5;
// El botón de la caja la apaga cerrándose sobre él, como entrada a la ficha
// (Carlos, 9 dic 2026). Primero se apaga y después sigue: en el teléfono la
// ficha se abre en el acto, y en escritorio el viaje de la esfera desvanece
// el cuaderno en 0,35 s y tapaba el apagado si corrían juntos. Si la caja
// sigue a la vista (la ficha no se abrió), vuelve a encenderse.
const apagarSobreElBoton = (boton, seguir) => {
  const caja = boton?.closest?.('.bandeja-de-vidrio, .cuaderno-vestibulo__bloque .bloque-forma');
  if (!caja) { seguir(); return; }
  if (caja.dataset.apagandose) return;
  caja.dataset.apagandose = '1';
  const rc = caja.getBoundingClientRect();
  const rb = boton.getBoundingClientRect();
  const { listo, deshacer } = apagarHacia(caja, {
    x: (rb.left + rb.width / 2 - rc.left) / rc.width,
    y: (rb.top + rb.height / 2 - rc.top) / rc.height,
  });
  window.setTimeout(() => {
    delete caja.dataset.apagandose;
    if (caja.isConnected) deshacer();
  }, 3500);
  listo.then(seguir);
};
function CajaQueRespira({ k, className, children, encender = false, ...resto }) {
  const caja = useRef(null);
  const contenido = useRef(null);
  const [alto, llevarA] = useAltoQueRespira();
  // Una vez por montaje; sin marca en el elemento: en desarrollo React monta,
  // desmonta y vuelve a montar, y la marca bloqueaba el segundo encendido.
  useEffect(() => {
    const el = caja.current;
    if (!encender || !el) return undefined;
    return encenderAlAparecer(el);
  }, [encender]);
  useLayoutEffect(() => {
    const s = caja.current;
    const c = contenido.current;
    if (!s || !c || typeof ResizeObserver === 'undefined') return undefined;
    const medir = () => {
      const cs = window.getComputedStyle(s);
      const orillas = ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth']
        .reduce((n, p) => n + (parseFloat(cs[p]) || 0), 0);
      llevarA(c.offsetHeight + orillas);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(c);
    return () => ro.disconnect();
  }, []);
  return (
    <motion.section
      ref={caja}
      className={className}
      style={{ overflow: 'hidden', height: alto }}
      {...resto}
    >
      <div ref={contenido} className="relative shrink-0">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            key={k}
            className="flex flex-col gap-3"
            {...RELEVO}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.section>
  );
}

// La bandeja en pantallas chicas (Carlos, 24 nov 2026: «debería de verse como
// una bandeja en realidad que empiece desde afuera del viewport… que se vea la
// animación en cuanto entre… y que quede abierta desde el inicio, que el
// usuario pueda bajarla… o incluso si interactúa con otra esfera se vuelve a
// bajar… no como un botón flotante»). Nace debajo de la orilla de la
// pantalla y sube; cerrada, enseña solo su cabecera en el lugar del bloque;
// abierta, sube en vidrio sobre la constelación. `anclaRef` es el bloque
// cerrado (invisible) que le guarda su lugar en la página.
const SANGRIA = 28;
// La cortina (Carlos, 8 dic 2026, sobre la maqueta «Abrir la otra forma»: «A,
// pero con el handle abajo»). La bandeja de otra forma ya no sube desde la
// orilla de abajo: se queda donde empieza abierta y desde su título se
// despliega hacia abajo, con el asa al pie; el título no se mueve al abrir ni
// al cerrar. Abierta llega a la orilla de abajo de la pantalla (si no cabe,
// lo de adentro se desplaza bajo el tope). Jalar el asa hacia abajo la abre;
// hacia arriba la cierra.
// La bandeja de la espera también es cortina (Carlos, 8 dic 2026, maqueta con
// flechas: la caja sube al hueco bajo la constelación y la línea entra en
// ella: «que todo sea homogéneo en el cuaderno»). Las dos cortinas llevan el
// techo a media pantalla, así quedan a la misma altura y al cambiar de esfera
// la caja no brinca; lo que no cabe se desplaza adentro. (Antes el techo era
// 72 px desde arriba y la de otra forma subía según su contenido.)
// Sin asa al pie desde el 9 dic 2026 (Carlos: «La asa sale sobrando»): la
// cortina se abre y se cierra con su título o deslizando.
// Al irse, la hoja espera lo que dura el apagado (apagarPantallita); la
// opacidad casi no cambia: solo le da a la salida su duración.
const PANTALLITA_QUE_SE_APAGA = { apagada: { opacity: 0.99, transition: { duration: 0.55 } } };
function Hoja({ nodo, anclaRef, abierto, onAbrir = null, onCerrar = null, k, cortina = false, children }) {
  const [caja, setCaja] = useState(null);
  useLayoutEffect(() => {
    const ancla = anclaRef.current;
    if (!nodo || !ancla || typeof ResizeObserver === 'undefined') return undefined;
    const medir = () => {
      const a = ancla.getBoundingClientRect();
      const n = nodo.getBoundingClientRect();
      setCaja({
        left: a.left - n.left,
        width: a.width,
        cerrada: Math.round(n.bottom - a.top) + SANGRIA,
        cabecera: Math.round(a.height),
        alto: Math.round(n.height),
      });
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(ancla);
    ro.observe(nodo);
    return () => ro.disconnect();
  }, [nodo, anclaRef]);
  // Lo que mide el contenido de la cortina abierta (cabecera, cuerpo y asa).
  const contenidoRef = useRef(null);
  const [altoDelContenido, setAltoDelContenido] = useState(0);
  useLayoutEffect(() => {
    const el = contenidoRef.current;
    if (!cortina || !el || typeof ResizeObserver === 'undefined') return undefined;
    const medir = () => setAltoDelContenido(Math.round(el.offsetHeight));
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [cortina, caja === null]); // eslint-disable-line react-hooks/exhaustive-deps
  // Lo desplazado adentro no pasa a otra forma ni se queda al cerrar: si no,
  // la cabecera queda fuera de vista y la cortina se ve vacía.
  const cortinaRef = useRef(null);
  const hojaRef = useRef(null);
  useEffect(() => {
    if (cortinaRef.current) cortinaRef.current.scrollTop = 0;
  }, [k, abierto]);
  // La pantallita (9 dic 2026, ver CajaQueRespira): se enciende al aparecer y
  // se apaga al irse. Antes la cortina aparecía en fundido y la otra hoja
  // subía desde la orilla de abajo (24 nov 2026).
  const encender = (el) => {
    if (!el || el.dataset.encendida) return;
    el.dataset.encendida = '1';
    encenderAlAparecer(el);
  };
  const alApagar = (ref) => (definicion) => {
    if (definicion === 'apagada' && ref.current) apagarPantallita(ref.current);
  };
  if (!nodo || !caja) return null;
  const contenido = (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.div key={k} {...RELEVO}>
        {children}
      </motion.div>
    </AnimatePresence>
  );
  let hoja;
  if (cortina) {
    const tope = Math.round(caja.alto / 2);
    const disponible = Math.max(caja.cabecera, caja.alto - tope);
    const abiertaAlto = Math.min(altoDelContenido || caja.cabecera, disponible);
    const cerradaAlto = caja.cabecera;
    const top = Math.min(tope, caja.alto - cerradaAlto);
    const desborda = abierto && altoDelContenido > disponible;
    hoja = (
      <motion.div
        key="cortina"
        ref={(el) => { cortinaRef.current = el; encender(el); }}
        className="bandeja-de-vidrio bandeja-de-vidrio--hoja bandeja-de-vidrio--cortina pointer-events-auto absolute overflow-hidden"
        style={{ left: caja.left, width: caja.width, top, overflowY: desborda ? 'auto' : 'hidden' }}
        initial={{ height: caja.cabecera }}
        animate={{ height: abierto ? Math.max(abiertaAlto, cerradaAlto) : cerradaAlto }}
        variants={PANTALLITA_QUE_SE_APAGA}
        exit="apagada"
        onAnimationStart={alApagar(cortinaRef)}
        transition={{ height: { duration: 0.5, ease: CURVA } }}
        data-bandeja-abierta={abierto ? 'true' : 'false'}
        data-bandeja-cortina=""
        data-plegable={onAbrir ? '' : undefined}
        {...gestosDeDeslizar({ alSubir: abierto ? onCerrar : null, alBajar: abierto ? null : onAbrir })}
      >
        {/* El área segura de abajo solo cuando la cortina llega a la orilla
            de la pantalla: si no, sin el asa, dejaba un hueco al pie. */}
        <div ref={contenidoRef} style={{ paddingBottom: desborda ? 'env(safe-area-inset-bottom, 0px)' : 0 }}>
          <div className="relative">{contenido}</div>
        </div>
      </motion.div>
    );
  } else {
    hoja = (
      <motion.div
        key="hoja"
        ref={(el) => { hojaRef.current = el; encender(el); }}
        className="bandeja-de-vidrio bandeja-de-vidrio--hoja pointer-events-auto absolute overflow-hidden"
        style={{ left: caja.left, width: caja.width, bottom: -SANGRIA }}
        initial={{ height: abierto ? 'auto' : caja.cerrada }}
        animate={{ height: abierto ? 'auto' : caja.cerrada }}
        variants={PANTALLITA_QUE_SE_APAGA}
        exit="apagada"
        onAnimationStart={alApagar(hojaRef)}
        transition={{ height: { duration: 0.45, ease: CURVA } }}
        data-bandeja-abierta={abierto ? 'true' : 'false'}
        {...gestosDeDeslizar({ alSubir: abierto ? null : onAbrir, alBajar: abierto ? onCerrar : null })}
      >
        <div style={{ paddingBottom: `calc(${SANGRIA}px + max(1rem, env(safe-area-inset-bottom, 0px)))` }}>
          <div className="relative">{contenido}</div>
        </div>
      </motion.div>
    );
  }
  return createPortal(<AnimatePresence>{hoja}</AnimatePresence>, nodo);
}

function CompletedScenePanel({
  portal,
  entry,
  onDownloadSouvenir,
  souvenirGenerando,
  onGoToSite,
  onUltimaPregunta,
  onPedirPalabra = null,
  ultimaPreguntaVista,
  regresoRecien = false,
  bloqueEnLaCabina = false,
  sinLinea = false,
  enElVestibulo = false,
  nodoLinea = null,
}) {
  // En el cuaderno del vestíbulo, la forma cumplida lleva la quinta ficha de
  // la caída, sin esfera (la esfera está en la constelación): es la misma
  // ficha del fondo del pozo, que se queda en su lugar cuando «Empezar otra
  // forma» abre el cuaderno (Carlos, 1 dic 2026, maqueta «El fondo del pozo»).
  // Su línea va abajo de la constelación, donde el vestíbulo pone la de la
  // forma activa (26 nov 2026). En teléfono (sin el bloque en la cabina),
  // igual: la línea de la forma y, abajo, la misma ficha.
  if (enElVestibulo || !bloqueEnLaCabina) {
    // Sin la línea de la forma: con la escena cumplida ya no orienta, solo
    // repetía lo que dicen la ficha («Escena cumplida»), la vitrina y las
    // insignias (Carlos, 10 dic 2026: «Quítala en los dos, teléfono y
    // escritorio»; ya no estaba al fondo del pozo desde el 18 nov).
    const ficha = (
      <LoQueQuedo
        portal={portal}
        entry={entry}
        late={!ultimaPreguntaVista}
        regresoRecien={regresoRecien}
        onUltimaPregunta={onUltimaPregunta}
        onPedirPalabra={onPedirPalabra}
        onGoToSite={onGoToSite}
        enElPozo
        variante="cuaderno"
      />
    );
    if (enElVestibulo) return ficha;
    return (
      <div className="flex flex-col gap-4">
        {ficha}
      </div>
    );
  }
  // El recuerdo comparte renglón con el nombre de la forma (Carlos, 20 sep
  // 2026). En escritorio vive al pie de la cabina.
  const chip = onDownloadSouvenir ? (
    <button
      type="button"
      onClick={() => void onDownloadSouvenir()}
      disabled={souvenirGenerando}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[0.62rem] text-slate-200/90 transition hover:border-white/30 hover:text-white disabled:opacity-50 lg:hidden"
    >
      <Download size={12} aria-hidden="true" />
      {souvenirGenerando ? 'Preparando…' : 'Mi recordatorio'}
    </button>
  ) : null;

  return (
    <div className={`flex flex-col ${bloqueEnLaCabina ? 'gap-5' : 'gap-4'}`}>
      {/* En escritorio el nombre de la forma se queda de este lado, donde
          estuvo durante la espera y el regreso (Carlos, 14 nov 2026: «no tiene
          razón de ser en el lado derecho, debería de quedarse en el lado
          izquierdo como siempre estuvo»). Debajo, las dos fechas del recorrido. */}
      {bloqueEnLaCabina ? (
        <div data-titulo-de-la-memoria>
          <p className="text-xs uppercase tracking-[0.3em] text-slate-400/70">{entry.eyebrow}</p>
          <h2 className={`font-display text-2xl leading-snug mt-1 ${entry.color}`}>{entry.form ?? entry.name}</h2>
          <FraseDeMemoria portal={portal} enEscena sinCierre />
        </div>
      ) : null}
      {/* Sin la línea de la forma con la escena cumplida (Carlos, 10 dic 2026;
          al fondo del pozo ya se retiraba desde el 18 nov: «quitas la línea de
          tiempo»). */}
      {/* El bloque: su nombre y la fila «Lo que falta · Contestarle a la obra».
          Al abrirla, el gato propone la palabra dentro de la frase y «Pasar al
          acto final» lleva a la cabina. */}
      {/* En escritorio el bloque va al panel derecho, al fondo del pozo
          (ResonanceModal lo monta ahí): de este lado queda la línea. */}
      {bloqueEnLaCabina ? null : (
        <LoQueQuedo
          portal={portal}
          entry={entry}
          chip={chip}
          late={!ultimaPreguntaVista}
          regresoRecien={regresoRecien}
          onUltimaPregunta={onUltimaPregunta}
          onGoToSite={onGoToSite}
        />
      )}
    </div>
  );
}

// El alto del pie con «Salir de #Miniversos» en el cuaderno del teléfono.
const SALIDA_DEL_MINIVERSO = 'calc(3.4rem + env(safe-area-inset-bottom, 0px))';

// El SE y pantallas así de bajas: ahí la línea no cabe dentro de la caja.
const PANTALLA_BAJA = '(max-height: 600px)';
function usePantallaBaja() {
  const [baja, setBaja] = useState(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(PANTALLA_BAJA).matches);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia(PANTALLA_BAJA);
    const alCambiar = () => setBaja(mq.matches);
    mq.addEventListener?.('change', alCambiar);
    return () => mq.removeEventListener?.('change', alCambiar);
  }, []);
  return baja;
}

// La tableta vertical: el cuaderno del teléfono, con la caja al centro y la
// constelación rodeándola a todo lo ancho (9 dic 2026). El mismo corte que
// la columna de la caja en index.css ([data-columna-de-tableta]).
const TABLETA_VERTICAL = '(min-width: 600px) and (max-width: 1023px) and (orientation: portrait)';
function useTabletaVertical() {
  const [es, setEs] = useState(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(TABLETA_VERTICAL).matches);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined;
    const mq = window.matchMedia(TABLETA_VERTICAL);
    const alCambiar = () => setEs(mq.matches);
    mq.addEventListener?.('change', alCambiar);
    return () => mq.removeEventListener?.('change', alCambiar);
  }, []);
  return es;
}

function HolograficoPanel({
  centerKey,
  homeKey,
  onStartBitacora,
  onUltimaPregunta,
  onPedirPalabra = null,
  ultimaPreguntaVista,
  regresoRecien = false,
  recommendedFormatId,
  onNavigateToRecommendation,
  onGoToSite,
  onOpenVideo,
  onRequireLogin,
  readOnly = false,
  bloqueEnLaCabina = false,
  avisoDeEspera = null,
  onDownloadSouvenir = null,
  souvenirGenerando = false,
  alFondoDelPozo = false,
  soloElTitulo = false,
  nodoBandeja = null,
  onExplorarMiniverso = null,
  enElVestibulo = false,
  nodoLinea = null,
  toquesALaElegida = 0,
  // Al volver de la ficha con la flecha, en el teléfono, la pantallita llega
  // apagada: sin la cortina mientras está apagada, y cerrada al encenderse
  // (Carlos, 10 dic 2026).
  sinHoja = false,
  empiezaCerrada = false,
}) {
  const isHome = centerKey === homeKey;
  // El toque a la esfera elegida abre y cierra la caja (ver Constellation).
  const alternarRef = useRef(null);
  alternarRef.current = null;
  useEffect(() => {
    if (toquesALaElegida) alternarRef.current?.();
  }, [toquesALaElegida]);
  const entry = CATALOG.find(p => p.key === centerKey);
  const progress = readResonanceProgress(centerKey);
  const hasL1 = progress.l1Done;
  const hasL2 = progress.l2Done;
  const hasL3 = progress.l3Done;
  const hasBitacora = progress.bitacoraDone;

  // El bloque morado —el de la espera con la propia forma al centro, el de
  // «Al entrar en escena…» con otra—: en pantallas chicas es la bandeja (ver
  // Hoja), que llega abierta con la espera y se baja al tocar otra esfera.
  const [alEntrarAbierto, setAlEntrarAbierto] = useState(() => !empiezaCerrada && !bloqueEnLaCabina && isHome && Boolean(avisoDeEspera));
  const claveAnterior = useRef(centerKey);
  useEffect(() => {
    if (claveAnterior.current === centerKey) return;
    claveAnterior.current = centerKey;
    setAlEntrarAbierto(false);
  }, [centerKey]);
  // En escritorio el bloque morado va siempre desplegado y sin chevron
  // (Carlos, 18 nov 2026): ahí sobra espacio y abrir y cerrar solo movía la
  // constelación.
  // En el vestíbulo sideral el bloque va siempre abierto al centro de la
  // constelación, en teléfono y en escritorio (maqueta aprobada, 26 nov 2026).
  const siempreAbierto = bloqueEnLaCabina || enElVestibulo;
  const bloqueRef = useRef(null);

  // La invitación a la cuenta (Carlos, 18 nov 2026: «el momento donde un
  // usuario se puede dar cuenta de lo que se trata este método es justo
  // cuando está viendo la constelación e interactúa con ella. En ese momento
  // se puede aprovechar para dar este aviso, en vez de que salga un toast»).
  // Sin sesión, tocar «Interpretar…» en otra forma ya no avisa con un toast:
  // el bloque morado de esa forma se vuelve la invitación. Elegir la forma y
  // entrar quedan en un mismo gesto; al entrar, la continuación lleva a ella
  // y deja anotado desde dónde llegó la persona a su cuenta.
  // Retirada el 8 dic 2026 (Carlos): el bloque ya no invita a la cuenta; dice
  // lo que pasa al entrar en escena y abre la forma (ver cuerpoDeOtra).

  const pantallaBaja = usePantallaBaja();
  const homeProgress = readResonanceProgress(homeKey);
  const homeL2 = homeProgress.l2Done;
  const homeL3 = homeProgress.l3Done;
  const homeBitacora = homeProgress.bitacoraDone;

  // El recorrido —la espera de la propia forma y las demás formas sin
  // terminar— comparte la misma línea y el mismo bloque: al cambiar la forma
  // del centro, la caja se queda y su contenido se funde (24 nov 2026). Lo
  // demás (la escena terminada, el título del regreso) cambia entero.
  const esEspera = isHome && !homeBitacora && !soloElTitulo && Boolean(avisoDeEspera);
  const esOtra = !isHome && !hasBitacora;
  const familia = esEspera || esOtra ? 'recorrido' : `pieza-${centerKey}`;

  const recorrido = () => {
    const nombre = entry.form ?? entry.name;
    const conNotas = esOtra && Boolean(showcaseDefinitions[entry.showcase]?.iaProfile);
    const conCuerpo = esEspera || conNotas;
    const abierto = !siempreAbierto && conCuerpo && alEntrarAbierto;
    const cerrar = () => { setAlEntrarAbierto(false); };
    if (!siempreAbierto && conCuerpo) alternarRef.current = () => setAlEntrarAbierto((v) => !v);
    // En una pantalla baja (el SE) la línea no cabe en la caja: va abajo de
    // todo, bajo la constelación y la caja.
    const lineaAlFondo = esEspera && !siempreAbierto && !enElVestibulo && pantallaBaja;

    const linea = esEspera ? (
      <LineaDeLaForma
        portal={homeKey}
        enFoco
        focoCompleto={homeL3}
        enEscena={false}
        regresoAbierto={!!avisoDeEspera?.regreso || momentoDeLaForma(homeKey) === 'regreso'}
      />
    ) : (
      <LineaDeLaForma portal={centerKey} enFoco={hasL1} focoCompleto={hasL3} enEscena={hasBitacora} regresoAbierto={momentoDeLaForma(centerKey) === 'regreso'} />
    );

    // La ceja dice el momento, con la palabra de la línea: esperando, «Entre
    // bambalinas»; con la pregunta de vuelta, «El Regreso» (18 nov 2026).
    const ceja = esEspera
      ? (avisoDeEspera.regreso ? 'El Regreso' : 'Entre bambalinas')
      : (hasL1 ? 'Sigue donde quedaste' : 'Otra forma de la obra');
    const titulo = (
      <div className="min-w-0">
        <p className="huella-puerta__eyebrow" data-ceja-del-bloque>{ceja}</p>
        <h2 className={`min-w-0 font-display text-2xl leading-snug ${entry.color}`}>{nombre}</h2>
      </div>
    );

    const cuerpoDeEspera = esEspera ? (
      <>
        <div className="bloque-forma__abierto" data-espera-desplegada>
          {/* En teléfono la bandeja va mínima y sin este renglón (Carlos, 27
              nov 2026): así la esfera elegida solo muerde su orilla. */}
          {avisoDeEspera.titulo ? <p className="huella-puerta__titulo text-slate-100">{avisoDeEspera.titulo.replace(/…$/, '.')}</p> : null}
          {/* En la espera, la instrucción y el aviso, en teléfono y en
              escritorio (el globo del gato queda para el regreso, 18 nov
              2026). El día del regreso ya no hay nada que anunciar: el bloque
              guarda cómo quedó la escena. */}
          {avisoDeEspera.instruccion
            ? <p className="memoria-descripcion text-sm leading-relaxed text-slate-300/80">{avisoDeEspera.instruccion}</p>
            : <FraseDeMemoria portal={homeKey} enEscena={false} />}
          {avisoDeEspera.telefono ? (
            <form
              className="caja-de-bambalinas__aviso"
              data-aviso-en-la-memoria
              onSubmit={(e) => { e.preventDefault(); avisoDeEspera.telefono.onEnviar(); }}
            >
              <input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={avisoDeEspera.telefono.valor}
                onChange={(e) => avisoDeEspera.telefono.onCambio(e.target.value)}
                placeholder={avisoDeEspera.telefono.placeholder}
                aria-label={avisoDeEspera.telefono.placeholder}
                className="caja-de-bambalinas__campo"
              />
              <button type="submit" disabled={avisoDeEspera.telefono.valor.trim().length < 8} className="caja-de-bambalinas__avisar">
                {avisoDeEspera.telefono.boton}
              </button>
            </form>
          ) : null}
          {avisoDeEspera.recuerdo ? (
            <div className="bloque-espera__acciones">
              {avisoDeEspera.recuerdo ? (
                <button
                  type="button"
                  onClick={() => void avisoDeEspera.recuerdo.onRecuerdo()}
                  disabled={avisoDeEspera.recuerdo.ocupado}
                  data-recuerdo-en-la-memoria
                  className="caja-de-bambalinas__recuerdo"
                >
                  <Download size={15} aria-hidden="true" />
                  {avisoDeEspera.recuerdo.titulo}
                </button>
              ) : null}
            </div>
          ) : null}
          {/* Que se note que las esferas se tocan: la frase y, en la
              constelación, el brinquito (Carlos, 27 nov 2026: «con los dos»). */}
          {avisoDeEspera.pista && !avisoDeEspera.pistaAlFinal ? (
            <p className="bloque-espera__pista" data-pista-de-las-esferas>{avisoDeEspera.pista}</p>
          ) : null}
        </div>
        {/* La salida a la ficha (Carlos, 24 nov 2026), con el mismo botón que
            «Interpretar …» del bloque de otra forma. «Conoce este miniverso»
            y no «Explorar»: explorar exige más energía (Carlos, 24 nov). */}
        {onExplorarMiniverso ? (
          <button type="button" onClick={(e) => apagarSobreElBoton(e.currentTarget, onExplorarMiniverso)} className="ultima-pregunta__salida" data-explorar-miniverso>
            {avisoDeEspera?.salida ?? 'Abrir en #Miniversos'}
          </button>
        ) : null}
        {/* En teléfono la pista va al final, debajo de la salida (maqueta de
            Carlos, 27 nov 2026). */}
        {avisoDeEspera?.pista && avisoDeEspera.pistaAlFinal ? (
          <p className="bloque-espera__pista bloque-espera__pista--al-final" data-pista-de-las-esferas>{avisoDeEspera.pista}</p>
        ) : null}
        {/* La línea va dentro de la caja y al final, en escritorio y en el
            teléfono (Carlos, 8 dic 2026: «regrésala dentro de la caja en
            escritorio y en móvil también, salvo en el SE. Ahí es donde no
            cabía»). En el SE baja a la orilla de abajo, fuera de la caja. */}
        {lineaAlFondo ? null : <div data-linea-en-la-bandeja>{linea}</div>}
      </>
    ) : null;

    // Una forma a la vez también desde el cuaderno (Carlos, 30 nov 2026): con
    // otra forma en curso, el bloque nombra cuál está en escena, sin
    // «Interpretar». La activa se distingue sola: es la única con botón.
    // Antes «Interpretar» abría cualquier ficha y se podía picotear. El
    // bloque conserva las notas de la forma, para leer de qué se trata; el
    // botón se queda deshabilitado y la pista debajo dice por qué (Carlos, 30
    // nov 2026, noche: «dejas un choricito de nada como bloque. Se ve feo. El
    // usuario tiene que leer si quiere de qué se trata»; «regresa el botón,
    // solo deshabilítalo y usas un hint abajo»).
    const formaEnCurso = CATALOG.find((f) => {
      if (f.key === centerKey) return false;
      const { l1Done, bitacoraDone, record } = readResonanceProgress(f.key);
      return l1Done && !bitacoraDone && !record.vecinas_abiertas;
    }) ?? null;
    const avisoEnEscena = formaEnCurso ? (
      <span data-bloque-en-espera-por={formaEnCurso.key}>
        <span className="font-semibold text-slate-300">{formaEnCurso.form ?? formaEnCurso.name}</span> está en escena. {nombre} espera a que termines.
      </span>
    ) : null;
    const cuerpoEnEspera = avisoEnEscena ? (
      <div className="bloque-forma__abierto"><p className="bloque-forma__pista">{avisoEnEscena}</p></div>
    ) : null;
    const cuerpoDeOtra = conNotas ? (
      <IAInsightCard
        enEscena={avisoEnEscena}
        {...showcaseDefinitions[entry.showcase].iaProfile}
        compact
        onRequireLogin={onRequireLogin}
        travelEyebrow={null}
        /* Siempre dibujado: cerrada, la cortina lo esconde (sin opacidad ni
           toques) pero necesita su alto para quedarse donde empieza abierta. */
        isOpen
        onToggle={() => setAlEntrarAbierto((v) => !v)}
        /* «Interpretar desde el miniverso» y no el nombre otra vez (Carlos,
           9 dic 2026, con DevTools): «el usuario sepa que hay otra manera de
           contestar el método… desde la ficha del miniverso». */
        travelLabel={hasL1 ? `Volver a ${nombre}` : 'Interpretar desde el miniverso'}
        travelFormLabel={nombre}
        onTravel={(boton) => apagarSobreElBoton(boton, () => onOpenVideo(entry.showcase))}
        /* Sin sesión, la explicación primero, siempre (Carlos, 26 nov
           2026: «es menester. No se negocia»); de ahí, «Iniciar sesión» abre
           el login, que en el vestíbulo lleva la imagen de la forma. */
        /* Con o sin sesión, el bloque dice lo que pasa al entrar en escena
           (las notas de la forma) y lleva un solo botón, que abre la forma
           (Carlos, 8 dic 2026: «hacerlo más parecido al desktop… pensé que ya
           no tendríamos el botón de iniciar sesión a estas alturas»). Se van
           el Texto C (18 nov: «Si interpretas otra forma, guardamos lo que
           digas en cada una. En el acto final puedes juntarlo en un texto
           tuyo y decidir si lo compartes.» y «Para guardarlo, tu correo.») y
           «Iniciar sesión» (30 nov); la cuenta se ofrece en el programa de
           mano y en «Tu texto». */
        onSinSesion={(boton) => apagarSobreElBoton(boton, () => onOpenVideo(entry.showcase))}
        enBloque
      />
    ) : cuerpoEnEspera;
    const cuerpo = esEspera ? cuerpoDeEspera : cuerpoDeOtra;
    const marcas = esEspera ? { 'data-aviso-de-espera': true } : { 'data-bloque-de-otra-forma': true };

    // En el vestíbulo la línea vive fuera del bloque, abajo de la
    // constelación, y solo para la forma activa: las demás no llevan línea
    // (Carlos, 26 nov 2026: «No tiene caso ni siquiera que esté allí»).
    // Desde el 8 dic 2026 la línea de la espera va dentro del bloque también
    // en el vestíbulo; abajo de la constelación ya no queda ninguna.
    const lineaEnSuLugar = enElVestibulo ? null : (
      /* Con la bandeja abierta la línea se desvanece en su lugar (no se
         quita: nada se mueve) para que su texto no se lea a través del
         vidrio (24 nov 2026). */
      <div
        /* Otra forma no lleva línea (Carlos, 27 nov 2026): se queda su
           lugar, con el cielo vacío, para que la esfera grande no se mueva. */
        /* La espera tampoco (8 dic 2026): su línea va dentro de la bandeja;
           afuera queda el mismo hueco que con otra forma, y al cambiar de
           esfera nada se mueve. En el SE la línea sí se ve aquí, abajo de
           todo, y se desvanece con la caja abierta. */
        className={`transition-opacity duration-300 ${abierto || esOtra || (esEspera && !lineaAlFondo) ? 'pointer-events-none opacity-0' : ''}`}
        {...(esEspera ? { 'data-linea-de-la-espera': true } : { 'data-linea-de-otra-forma': true })}
      >
        <Fundido k={centerKey}>{linea}</Fundido>
      </div>
    );

    return (
      <div className="flex flex-col gap-5">
        {lineaAlFondo ? null : lineaEnSuLugar}
        {/* Antes del regreso el libreto no pregunta nada: lo que pasa lo dice
            el bloque morado. La pregunta y «Es tu turno» aparecen cuando la
            pregunta ya volvió. */}
        {esEspera && !readOnly ? (
          <VitranaQuestionReveal
            question={HOLISTIC_QUESTION}
            portal={homeKey}
            autoReveal
            l2Done={homeL2}
            l3Done={homeL3}
            bitacoraCompleted={homeBitacora}
            label={null}
            buttonLabel="Es tu turno"
            onAnswer={onStartBitacora}
            showAction={!readOnly}
          />
        ) : null}
        {siempreAbierto ? (
          <CajaQueRespira k={centerKey} className="bloque-forma bloque-forma--abierto" encender={enElVestibulo} {...marcas}>
            <div className="bloque-forma__cabecera">{titulo}</div>
            {cuerpo}
          </CajaQueRespira>
        ) : (
          <>
            {/* El lugar de la bandeja cerrada: invisible, guarda su alto. */}
            <section ref={bloqueRef} className="bloque-forma" style={{ visibility: 'hidden' }} aria-hidden="true" data-lugar-de-la-cortina>
              <div className={`bloque-forma__cabecera${conCuerpo ? ' bloque-forma__cabecera--plegable' : ''}`}>{titulo}</div>
            </section>
            {sinHoja ? null : <Hoja
              nodo={nodoBandeja}
              anclaRef={bloqueRef}
              abierto={abierto}
              onAbrir={conCuerpo ? () => setAlEntrarAbierto(true) : null}
              onCerrar={cerrar}
              k={centerKey}
              cortina={esOtra || esEspera}
            >
              <section className={`bloque-forma${abierto ? ' bloque-forma--abierto' : ''}`} {...marcas} data-en-bandeja>
                {conCuerpo ? (
                  <button
                    type="button"
                    onClick={() => (abierto ? cerrar() : setAlEntrarAbierto(true))}
                    aria-expanded={abierto}
                    className="bloque-forma__cabecera bloque-forma__cabecera--plegable"
                    {...(esEspera ? { 'data-renglon-de-espera': true } : { 'data-al-entrar': true })}
                  >
                    <span aria-hidden="true" className="bloque-forma__asa" />
                    {titulo}
                  </button>
                ) : (
                  <div className="bloque-forma__cabecera">{titulo}</div>
                )}
                {/* Cerrada, la bandeja enseña solo su cabecera: lo de abajo no
                    se asoma (Carlos, 24 nov 2026). */}
                {cuerpo ? (
                  <motion.div
                    className="flex flex-col gap-3"
                    initial={false}
                    animate={{ opacity: abierto ? 1 : 0 }}
                    transition={{ duration: abierto ? 0.35 : 0.15, delay: abierto ? 0.1 : 0 }}
                    aria-hidden={abierto ? undefined : 'true'}
                    style={{ pointerEvents: abierto ? 'auto' : 'none' }}
                  >
                    {cuerpo}
                  </motion.div>
                ) : null}
              </section>
            </Hoja>}
          </>
        )}
        {lineaAlFondo ? lineaEnSuLugar : null}
      </div>
    );
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={familia}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.18 }}
        className={enElVestibulo ? '' : 'px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4'}
      >
        {familia === 'recorrido' ? recorrido() : isHome ? (
          homeBitacora ? (
            <CompletedScenePanel
              portal={homeKey}
              onDownloadSouvenir={onDownloadSouvenir}
              souvenirGenerando={souvenirGenerando}
              entry={entry}
              onUltimaPregunta={onUltimaPregunta}
              onPedirPalabra={onPedirPalabra}
              ultimaPreguntaVista={ultimaPreguntaVista}
              regresoRecien={regresoRecien}
              bloqueEnLaCabina={bloqueEnLaCabina}
              sinLinea={alFondoDelPozo}
              enElVestibulo={enElVestibulo}
              nodoLinea={nodoLinea}
              recommendedFormatId={recommendedFormatId}
              onNavigateToRecommendation={onNavigateToRecommendation}
              onGoToSite={onGoToSite}
            />
          ) : soloElTitulo ? (
            /* El día del regreso, en escritorio, de este lado solo queda el
               título, como al fondo del pozo pero con el póster todavía oscuro
               (Carlos, 19 nov 2026). Sin constelación, sin línea y sin bloque
               morado. */
            <div data-titulo-de-la-memoria data-titulo-del-regreso>
              <p className="text-xs uppercase tracking-[0.3em] text-slate-400/70">{entry.eyebrow}</p>
              <h2 className={`font-display text-2xl leading-snug mt-1 ${entry.color}`}>{entry.form ?? entry.name}</h2>
              <FraseDeMemoria portal={homeKey} enEscena={false} />
            </div>
          ) : (
            /* Sin aviso de la espera: el nombre arriba y la línea. */
            <div className="flex flex-col gap-5">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-slate-400/70">{entry.eyebrow}</p>
                <h2 className={`font-display text-2xl leading-snug mt-1 ${entry.color}`}>{entry.form ?? entry.name}</h2>
                <FraseDeMemoria portal={homeKey} enEscena={false} />
              </div>
              <LineaDeLaForma
                portal={homeKey}
                enFoco
                focoCompleto={homeL3}
                enEscena={false}
                regresoAbierto={momentoDeLaForma(homeKey) === 'regreso'}
              />
              {readOnly ? null : <VitranaQuestionReveal
                question={HOLISTIC_QUESTION}
                portal={homeKey}
                autoReveal
                l2Done={homeL2}
                l3Done={homeL3}
                bitacoraCompleted={homeBitacora}
                label={null}
                buttonLabel="Es tu turno"
                onAnswer={onStartBitacora}
                showAction={!readOnly}
              />}
            </div>
          )
        ) : (
          /* La forma cumplida que se toca en la constelación también va con
             el modo del vestíbulo: la ficha verde y su línea abajo de la
             constelación, no la vista de la cabina (2 dic 2026). */
          <CompletedScenePanel
            portal={centerKey}
            onDownloadSouvenir={onDownloadSouvenir}
            souvenirGenerando={souvenirGenerando}
            entry={entry}
            onUltimaPregunta={onUltimaPregunta}
            onPedirPalabra={onPedirPalabra}
            ultimaPreguntaVista={ultimaPreguntaVista}
            regresoRecien={regresoRecien}
            bloqueEnLaCabina={bloqueEnLaCabina}
            enElVestibulo={enElVestibulo}
            nodoLinea={nodoLinea}
            recommendedFormatId={progress.l3Recommendation?.recommended_format_id ?? null}
            onNavigateToRecommendation={onNavigateToRecommendation}
            onGoToSite={onGoToSite}
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}

/* ─── Componente principal ──────────────────────────────────────────────── */

const CuadernoHolografico = ({
  portal,
  onDownloadSouvenir = null,
  souvenirGenerando = false,
  onStartBitacora,
  onUltimaPregunta,
  // La palabra que falta, pedida por el gato en su cabina (1 dic 2026).
  onPedirPalabra = null,
  ultimaPreguntaVista = true,
  regresoRecien = false,
  recommendedFormatId,
  onNavigate,
  onGoToSite,
  onPosterChange,
  onRequireLogin,
  readOnly = false,
  bloqueEnLaCabina = false,
  avisoDeEspera = null,
  alFondoDelPozo = false,
  soloElTitulo = false,
  onExplorarMiniverso = null,
  enElVestibulo = false,
  // Se abre desde el fondo del pozo («Empezar otra forma»): la ficha ya está
  // en el lugar del bloque y no vuelve a llegar.
  bloqueQuieto = false,
  // Avisa si el póster de fondo ya se ve (teléfono: espera al brillo del lazo).
  onBrilloDelLazo = null,
  // De vuelta de la ficha por la flecha (teléfono): la pantallita se quedó
  // apagada al entrar al miniverso y así llega (Carlos, 10 dic 2026: «si lo
  // último que vio el usuario al entrar ahí fue que se cerró la pantallita,
  // pues que se mantenga así»; «Sin barrita»).
  sinPantallitaAlLlegar = false,
  // «Salir de #Miniversos», al pie del cuaderno del teléfono (Carlos, 10 dic
  // 2026: «las 9 formas… son individuales, pero una vez que se interactúa…
  // y se registran, pues ya se convierten en miniversos»). Hace lo que el
  // «✓» de arriba.
  onSalir = null,
}) => {
  const navigate = useNavigate();
  // Con el cuaderno abierto, la música del Segundo acto ya no vuelve a sonar
  // (Carlos, 10 dic 2026).
  useEffect(() => { callarMusicaDelSegundoActo(); }, []);
  const [nodoBandeja, setNodoBandeja] = useState(null);
  const [nodoLinea, setNodoLinea] = useState(null);
  // En columna, otra forma no lleva línea y la constelación ocupa su lugar
  // (index.css, 27 nov 2026). Para que el bloque morado no se mueva, el
  // vestíbulo recuerda cuánto mide la línea cuando está y la constelación
  // crece exactamente eso cuando no está.
  useEffect(() => {
    if (!nodoLinea || typeof ResizeObserver === 'undefined') return undefined;
    const caja = nodoLinea.parentElement;
    const medir = () => {
      const alto = nodoLinea.getBoundingClientRect().height;
      if (alto > 0 && nodoLinea.childElementCount > 0) caja?.style.setProperty('--alto-de-la-linea', `${alto}px`);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(nodoLinea);
    return () => ro.disconnect();
  }, [nodoLinea]);
  // En el vestíbulo, el cuaderno se acomoda en columna por debajo de 1024 px
  // (constelación arriba, la línea, el bloque abajo) y, en escritorio, con el
  // bloque al centro de la constelación.
  const [enColumna, setEnColumna] = useState(() => typeof window !== 'undefined'
    && typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 1023px)').matches);
  useEffect(() => {
    if (!enElVestibulo || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const query = window.matchMedia('(max-width: 1023px)');
    const alCambiar = (e) => setEnColumna(e.matches);
    query.addEventListener('change', alCambiar);
    return () => query.removeEventListener('change', alCambiar);
  }, [enElVestibulo]);
  const alCentro = enElVestibulo && !enColumna;
  // En el teléfono este cuaderno pinta su propio manto y tapa por completo el
  // del vestíbulo, que seguía titilando debajo sin que nadie lo viera (dos
  // mantos, 280 estrellas: el teléfono pasaba ocupado dos tercios del tiempo;
  // auditoría de eficiencia, 4 dic 2026). Se le avisa a la página y el CSS
  // pausa el de abajo: no se quita, sigue donde iba cuando vuelve a verse.
  const conMantoPropio = !enElVestibulo && enColumna;
  useEffect(() => {
    if (!conMantoPropio || typeof document === 'undefined') return undefined;
    const raiz = document.documentElement;
    cuadernosConManto += 1;
    raiz.setAttribute('data-cuaderno-con-manto', '');
    return () => {
      cuadernosConManto = Math.max(0, cuadernosConManto - 1);
      if (cuadernosConManto === 0) raiz.removeAttribute('data-cuaderno-con-manto');
    };
  }, [conMantoPropio]);
  const location = useLocation();
  const { isMobileViewport } = useMobileVideoPresentation();
  const [centerKey, setCenterKey] = useState(portal);
  // El póster de la forma al centro entra cuando ya cargó (3 dic 2026).
  const posterDelCentro = usePosterYaCargado(PORTAL_POSTER[centerKey] ?? PORTAL_POSTER.obra);
  // En el teléfono, mientras la constelación se arma, se ve el manto estelar;
  // el póster de la forma entra cuando el lazo se enciende (Carlos, 3 dic
  // 2026: «que desaparezca la imagen mientras están cargando las
  // constelaciones»). Si el brillo no llegara, a los 4,5 s el póster entra de
  // todos modos. Al fondo del pozo no hay constelación y el póster se queda.
  const [brilloDelLazo, setBrilloDelLazo] = useState(() => !enColumna);
  const relojDelBrillo = useRef(null);
  const alBrillar = useCallback((brilla) => {
    window.clearTimeout(relojDelBrillo.current);
    setBrilloDelLazo(brilla);
    if (!brilla) relojDelBrillo.current = window.setTimeout(() => setBrilloDelLazo(true), 4500);
  }, []);
  useEffect(() => () => window.clearTimeout(relojDelBrillo.current), []);
  const posterALaVista = !enColumna || brilloDelLazo || alFondoDelPozo || soloElTitulo;
  useEffect(() => { onBrilloDelLazo?.(posterALaVista); }, [posterALaVista]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => onBrilloDelLazo?.(true), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [videoOpen, setVideoOpen] = useState(false);
  const [videoFormatId, setVideoFormatId] = useState(null);
  const scrollContainerRef = useRef(null);

  useEffect(() => { onPosterChange?.(portal); }, []);

  // Al fondo del pozo solo queda la esfera propia: si otra forma estaba al
  // frente, vuelve la de la persona (y su fondo).
  useEffect(() => {
    if (!alFondoDelPozo && !soloElTitulo) return;
    setCenterKey(portal);
    onPosterChange?.(portal);
  }, [alFondoDelPozo, soloElTitulo, portal]);

  const handleSelect = (key) => {
    // El primer toque a otra esfera apaga la pista «Toca otra esfera…»: ya se
    // aprendió (Carlos, 2 dic 2026). Se recuerda en este navegador.
    if (key !== portal) {
      try { window.localStorage.setItem('gatoencerrado:esferas-tocadas', '1'); } catch { /* sin almacenamiento */ }
      window.dispatchEvent(new Event('gatoencerrado:esferas-tocadas'));
    }
    // Con la pantallita apagada, primero se enciende y la constelación vuelve
    // arriba; la forma cambia ya con el marco nuevo medido (un solo garabato).
    if (pantallitaApagada) {
      encenderLaPantallita();
      window.setTimeout(() => { setCenterKey(key); onPosterChange?.(key); }, 80);
      return;
    }
    setCenterKey(key);
    onPosterChange?.(key);
  };

  // Compartido entre "vi el video, continúa" y el caso de bandera apagada
  // (RESONANCE_BRIDGE_VIDEO_ENABLED) — mismo destino, con o sin video de por
  // medio.
  const proceedToShowcase = (formatId) => {
    setVideoOpen(false);
    // Si la ficha ya se abrió ahí mismo (el vestíbulo, una sola ficha desde el
    // 9 dic 2026), el teléfono ya no navega a la página de la forma.
    if (onNavigate(formatId) === true) return;
    const portalRoute = resolvePortalRoute({ formatId });
    if (isMobileViewport && portalRoute) {
      window.setTimeout(() => navigate(portalRoute, {
        state: createPortalLaunchState(location, 'video-narrative-cta', { showcaseId: formatId }),
      }), 80);
    }
  };

  const handleOpenVideo = (showcaseId) => {
    if (!RESONANCE_BRIDGE_VIDEO_ENABLED) {
      proceedToShowcase(showcaseId);
      return;
    }
    setVideoFormatId(showcaseId);
    setVideoOpen(true);
  };

  const handleVideoNavigate = () => proceedToShowcase(videoFormatId);

  // La constelación ocupa lo que el bloque deja libre, en una caja de
  // proporción acotada, para que las nueve esferas no se aplasten cuando el
  // bloque se abre y le quita altura (Carlos, 28 oct 2026: «se aplasta la
  // constelación»). Hasta el 14 nov 2026 la caja era un cuadrado.
  const marcoRef = useRef(null);
  const [lado, setLado] = useState(0);
  const [alto, setAlto] = useState(0);
  // Con la pantallita apagada no hay barrita: la constelación toma la pantalla
  // entera y la elegida invita; al tocarla (o tocar otra esfera) la pantallita
  // se enciende cerrada y la constelación vuelve arriba con otro garabato
  // (Carlos, 10 dic 2026). Solo en el teléfono (la tableta vertical rodea su
  // caja).
  const [pantallitaApagada, setPantallitaApagada] = useState(() => Boolean(sinPantallitaAlLlegar)
    && typeof window !== 'undefined' && window.innerWidth < 600
    && !enElVestibulo && !alFondoDelPozo && !soloElTitulo && !bloqueEnLaCabina);
  const encenderLaPantallita = () => setPantallitaApagada(false);
  // El marco cambia de alto al encenderse: la figura se vuelve a trazar cuando
  // ya se midió el marco nuevo (si no, se trazaba en el de antes y después se
  // encogía).
  const pantallitaApagadaRef = useRef(pantallitaApagada);
  pantallitaApagadaRef.current = pantallitaApagada;
  const [modoDelMarco, setModoDelMarco] = useState(() => (pantallitaApagada ? 'completa' : 'arriba'));
  const [enOndas, setEnOndas] = useState(false);
  // El ancho de la caja decide cuándo se vuelve a trazar la figura; el alto,
  // no (18 nov 2026).
  const [anchoDeLaCaja, setAnchoDeLaCaja] = useState(0);
  // La caja no se anima en su primera medida (pasar de «100 %» a píxeles
  // estiraba el lazo al llegar); después sí, cuando cambia (24 nov 2026).
  const [cajaMedida, setCajaMedida] = useState(false);
  useEffect(() => {
    if (!lado || cajaMedida) return undefined;
    const cuadro = window.requestAnimationFrame(() => window.requestAnimationFrame(() => setCajaMedida(true)));
    return () => window.cancelAnimationFrame(cuadro);
  }, [lado, cajaMedida]);
  useEffect(() => {
    const el = marcoRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver((entries) => {
      const caja = entries[0]?.contentRect;
      if (!caja) return;
      setAnchoDeLaCaja(Math.floor(caja.width));
      // En el vestíbulo, en escritorio, la constelación toma el perímetro
      // entero (menos la franja de la línea), sin proporción fija.
      if (alCentro) {
        setEnOndas(false);
        setLado(Math.max(0, Math.floor(caja.width)));
        setAlto(Math.max(0, Math.floor(caja.height)));
        return;
      }
      // La figura es 4:3 y se deja achatar hasta 2:1 cuando el bloque se abre
      // y le quita altura: así las esferas no se encogen (14 nov 2026).
      // En pantallas angostas las esferas se acomodan por regla en todo el
      // marco, tenga la proporción que tenga (18 nov 2026).
      if (caja.width < 560) {
        setEnOndas(true);
        setLado(Math.max(0, Math.floor(caja.width)));
        setAlto(Math.max(0, Math.floor(caja.height)));
        setModoDelMarco(pantallitaApagadaRef.current ? 'completa' : 'arriba');
        return;
      }
      setEnOndas(false);
      const ancho = Math.max(0, Math.floor(Math.min(caja.width, caja.height * 2)));
      setLado(ancho);
      setAlto(Math.max(0, Math.floor(Math.min(caja.height, ancho * 3 / 4))));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [alCentro]);

  // En teléfono, cuánto mide el lugar de la línea por debajo de la caja de la
  // constelación: ahí bajan las esferas chicas cuando la forma del centro no
  // lleva línea. Se mide antes de que se toque otra esfera, para que la figura
  // se trace una sola vez (27 nov 2026).
  const cajaRef = useRef(null);
  // La esfera elegida sobre la bandeja abierta (teléfono): se mide el borde
  // superior de la hoja de vidrio respecto a la caja de la constelación y la
  // elegida se coloca ahí, a la derecha. La hoja anima su alto, así que el
  // ResizeObserver la sigue cuadro a cuadro; cerrada, la esfera vuelve a su
  // lugar de la figura. La cabecera del bloque le deja la esquina
  // (`--esfera-d` y `data-esfera-en-el-borde`, en index.css).
  const [bordeDeLaBandeja, setBordeDeLaBandeja] = useState(null);
  // La cortina que se abre y se cierra, y si está abierta: la esfera elegida
  // la alterna con un toque e invita mientras está cerrada (9 dic 2026).
  const [cortinaPlegable, setCortinaPlegable] = useState(false);
  const [cortinaAbierta, setCortinaAbierta] = useState(false);
  const [toquesALaElegida, setToquesALaElegida] = useState(0);

  // En la tableta vertical, dónde queda la caja dentro de la caja de la
  // constelación, para que la figura la rodee (ver `rodeo` en Constellation).
  // Si en un rato no hay caja, la figura se traza sin rodeo.
  const tabletaVertical = useTabletaVertical();
  const [rodeoDeLaCaja, setRodeoDeLaCaja] = useState(null);
  const [sinCajaQueRodear, setSinCajaQueRodear] = useState(false);
  useEffect(() => {
    if (!tabletaVertical || rodeoDeLaCaja) return undefined;
    const reloj = window.setTimeout(() => setSinCajaQueRodear(true), 1200);
    return () => window.clearTimeout(reloj);
  }, [tabletaVertical, rodeoDeLaCaja]);
  useEffect(() => {
    if (!nodoBandeja || typeof ResizeObserver === 'undefined' || typeof MutationObserver === 'undefined') return undefined;
    let ro = null;
    const medir = () => {
      // Ya con la caja de la constelación en su tamaño final (cajaMedida): si
      // no, la medida se quedaba con la de «100 %» y la figura se encimaba.
      const cualquierHoja = nodoBandeja.querySelector('.bandeja-de-vidrio--hoja');
      const cajaDeLaFigura = cajaRef.current;
      if (cajaMedida && cualquierHoja && cajaDeLaFigura) {
        const rh = cualquierHoja.getBoundingClientRect();
        const rc = cajaDeLaFigura.getBoundingClientRect();
        const rn = nodoBandeja.getBoundingClientRect();
        const nuevo = {
          x0: Math.round(rh.left - rc.left),
          x1: Math.round(rh.right - rc.left),
          y0: Math.round(rh.top - rc.top),
          extra: Math.max(0, Math.round(rn.bottom - rc.bottom - 12)),
        };
        setRodeoDeLaCaja((previo) => (previo
          && Math.abs(previo.x0 - nuevo.x0) < 3 && Math.abs(previo.x1 - nuevo.x1) < 3
          && Math.abs(previo.y0 - nuevo.y0) < 3 && Math.abs(previo.extra - nuevo.extra) < 3 ? previo : nuevo));
      }
      // La cortina (8 dic 2026) no se mueve al abrir: la esfera se sienta en su
      // borde también cerrada, para no brincar cuando se despliega.
      const hoja = nodoBandeja.querySelector('[data-bandeja-abierta="true"], [data-bandeja-cortina]');
      const caja = cajaRef.current;
      const esfera = caja?.querySelector('button[aria-current="true"]');
      const cortina = nodoBandeja.querySelector('[data-bandeja-cortina]');
      setCortinaPlegable(Boolean(cortina?.hasAttribute('data-plegable')));
      setCortinaAbierta(cortina?.dataset.bandejaAbierta === 'true');
      if (!hoja || !caja || !esfera) {
        nodoBandeja.removeAttribute('data-esfera-en-el-borde');
        setBordeDeLaBandeja(null);
        return;
      }
      const rh = hoja.getBoundingClientRect();
      const rc = caja.getBoundingClientRect();
      const d = esfera.getBoundingClientRect().width;
      const x = Math.round(rh.right - 16 - d / 2 - rc.left);
      const y = Math.round(rh.top - rc.top);
      nodoBandeja.setAttribute('data-esfera-en-el-borde', '');
      nodoBandeja.style.setProperty('--esfera-d', `${Math.round(d)}px`);
      setBordeDeLaBandeja((previo) => (previo && previo.x === x && previo.y === y ? previo : { x, y }));
    };
    const observar = () => {
      ro?.disconnect();
      ro = new ResizeObserver(medir);
      ro.observe(nodoBandeja);
      const hoja = nodoBandeja.querySelector('.bandeja-de-vidrio--hoja');
      if (hoja) ro.observe(hoja);
      if (cajaRef.current) ro.observe(cajaRef.current);
      medir();
    };
    const mo = new MutationObserver(observar);
    mo.observe(nodoBandeja, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-bandeja-abierta', 'data-bandeja-cortina', 'data-plegable'] });
    observar();
    return () => { mo.disconnect(); ro?.disconnect(); };
  }, [nodoBandeja, cajaMedida]);
  // Sin la pantallita, dónde va la elegida: donde se sienta cuando la barrita
  // está encendida (la orilla de arriba de la cortina, a la derecha), medido
  // del lugar que la barrita guarda aunque esté apagada. Si en ese momento no
  // hay barrita (otra pieza en el panel), la figura va como siempre.
  const [anclaSinPantallita, setAnclaSinPantallita] = useState(null);
  useLayoutEffect(() => {
    if (!pantallitaApagada || !nodoBandeja || typeof ResizeObserver === 'undefined') return undefined;
    const medir = () => {
      const caja = cajaRef.current?.getBoundingClientRect();
      const nodo = nodoBandeja.getBoundingClientRect();
      const lugar = scrollContainerRef.current?.querySelector('[data-lugar-de-la-cortina]')?.getBoundingClientRect();
      if (!caja?.width || !nodo.height || !lugar?.width) return;
      const orilla = nodo.top + Math.min(nodo.height / 2, nodo.height - lugar.height);
      const nueva = { derecha: Math.round(lugar.right - 16 - caja.left), y: Math.round(orilla - caja.top) };
      setAnclaSinPantallita((previa) => (previa && previa.derecha === nueva.derecha && previa.y === nueva.y ? previa : nueva));
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(nodoBandeja);
    if (cajaRef.current) ro.observe(cajaRef.current);
    const reloj = window.setTimeout(() => setAnclaSinPantallita((previa) => previa ?? false), 700);
    return () => { ro.disconnect(); window.clearTimeout(reloj); };
  }, [pantallitaApagada, nodoBandeja, lado, alto]);
  const pantallaBajaDelCuaderno = usePantallaBaja();
  const [espacioDeLaLinea, setEspacioDeLaLinea] = useState(0);
  useEffect(() => {
    if (enElVestibulo || !enOndas) return undefined;
    const medir = () => {
      const caja = cajaRef.current?.getBoundingClientRect();
      const linea = scrollContainerRef.current?.querySelector('[data-linea-de-la-espera], [data-linea-de-otra-forma]')?.getBoundingClientRect();
      if (!caja || !linea || linea.height <= 0) return;
      setEspacioDeLaLinea(Math.max(0, Math.round(linea.bottom - caja.bottom - 8)));
    };
    const relojes = [0, 400, 1200].map((ms) => window.setTimeout(medir, ms));
    return () => relojes.forEach((r) => window.clearTimeout(r));
  }, [enElVestibulo, enOndas, lado, alto]);
  // Sin línea a la vista bajo la constelación: otra forma sin terminar y,
  // desde el 8 dic 2026, la propia en espera (su línea va en la bandeja).
  const sinLineaEnElCentro = centerKey !== portal
    ? !readResonanceProgress(centerKey).bitacoraDone
    : Boolean(avisoDeEspera) && !soloElTitulo && !pantallaBajaDelCuaderno && !readResonanceProgress(portal).bitacoraDone;

  const panel = (
    <HolograficoPanel
      centerKey={centerKey}
      homeKey={portal}
      onDownloadSouvenir={onDownloadSouvenir}
      souvenirGenerando={souvenirGenerando}
      onStartBitacora={onStartBitacora}
      onUltimaPregunta={onUltimaPregunta}
      onPedirPalabra={onPedirPalabra}
      ultimaPreguntaVista={ultimaPreguntaVista}
      regresoRecien={regresoRecien}
      recommendedFormatId={recommendedFormatId}
      onNavigateToRecommendation={onNavigate}
      onGoToSite={onGoToSite}
      onOpenVideo={handleOpenVideo}
      onRequireLogin={onRequireLogin}
      readOnly={readOnly}
      bloqueEnLaCabina={bloqueEnLaCabina}
      avisoDeEspera={avisoDeEspera}
      alFondoDelPozo={alFondoDelPozo}
      soloElTitulo={soloElTitulo}
      nodoBandeja={nodoBandeja}
      onExplorarMiniverso={onExplorarMiniverso}
      enElVestibulo={enElVestibulo}
      nodoLinea={nodoLinea}
    />
  );

  // ── El cuaderno en el vestíbulo sideral (Carlos, 26 nov 2026; maqueta
  // «Cuaderno en el vestíbulo sideral», aprobada). Sin marco ni póster: el
  // fondo es el manto estelar del vestíbulo. Las esferas viven en el
  // perímetro de la ficha; el bloque morado, al centro (en escritorio), con
  // solo la elegida por encima; la línea de la forma, abajo y solo para la
  // forma activa.
  if (enElVestibulo) {
    const video = (
      <VideoNarrativeAutoplay
        open={videoOpen}
        onClose={() => setVideoOpen(false)}
        onNavigate={handleVideoNavigate}
        formatId={videoFormatId}
        isMobileViewport={isMobileViewport}
      />
    );
    if (alCentro) {
      return (
        <div ref={scrollContainerRef} className="cuaderno-vestibulo relative h-full touch-manipulation" data-cuaderno-en-el-vestibulo>
          <div ref={marcoRef} className="absolute inset-x-0 top-0" style={{ bottom: '13%' }}>
            <div className="relative" style={{ width: lado || '100%', height: alto || '100%' }}>
              <Constellation
                centerKey={centerKey}
                onSelect={handleSelect}
                marco={lado > 0 && alto > 0 ? { ancho: lado, alto, clave: anchoDeLaCaja } : null}
                vestibulo={VESTIBULO_EN_ESCRITORIO}
                llegada
                /* El lazo ligero también en escritorio (8 dic 2026): la línea
                   fina primero y la textura al terminar, como en el teléfono
                   desde el 3 dic; repintar la textura en cada cuadro trababa
                   el cambio de forma. */
                lazoLigero
                bloqueQuieto={bloqueQuieto}
                brinquito
              >
                <div className="cuaderno-vestibulo__bloque pointer-events-auto">{panel}</div>
              </Constellation>
            </div>
          </div>
          <div ref={setNodoLinea} className="cuaderno-vestibulo__linea" />
          {video}
        </div>
      );
    }
    return (
      <div ref={scrollContainerRef} className="cuaderno-vestibulo cuaderno-vestibulo--columna relative flex h-full touch-manipulation flex-col" data-cuaderno-en-el-vestibulo>
        <div ref={marcoRef} className="relative flex items-center justify-center px-3 pt-14" style={{ flex: '0 0 42%' }}>
          <div className="relative" style={{ width: lado || '100%', height: alto || '100%' }}>
            <Constellation
              centerKey={centerKey}
              onSelect={handleSelect}
              marco={lado > 0 && alto > 0 ? { ancho: lado, alto, clave: anchoDeLaCaja } : null}
              enOndas={enOndas}
              llegada
              lazoLigero
              brinquito
            />
          </div>
        </div>
        <div ref={setNodoLinea} className="cuaderno-vestibulo__linea" />
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{panel}</div>
        {video}
      </div>
    );
  }

  return (
    <div ref={scrollContainerRef} className="relative flex h-full touch-manipulation flex-col overflow-hidden">

      {/* Poster como fondo — mobile: visible, desktop: oculto (el modal ya lo muestra) */}
      <AnimatePresence>
        <motion.img
          key={posterDelCentro}
          src={posterDelCentro}
          alt=""
          aria-hidden
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-top lg:hidden"
          style={{ mixBlendMode: 'plus-lighter', zIndex: 0 }}
          initial={{ opacity: 0 }}
          animate={{ opacity: posterALaVista ? 0.55 : 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: posterALaVista ? 0.6 : 0.45 }}
        />
      </AnimatePresence>

      {/* Overlay oscuro sobre el poster (preserva estética) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 lg:hidden"
        style={{
          background: 'radial-gradient(ellipse 120% 60% at 50% 0%, rgba(5,3,9,0.35) 0%, rgba(5,3,9,0.75) 60%, rgba(5,3,9,0.92) 100%)',
          zIndex: 1,
        }}
      />

      {/* Estrellas. En el teléfono, el manto del cuaderno de escritorio, el
          que titila (3 dic 2026); en escritorio, las de siempre. */}
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ zIndex: 2 }}>
        {enColumna ? <MantoEstelar /> : STARS.map(s => (
          <span
            key={s.id}
            className="absolute rounded-full bg-white"
            style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, opacity: s.opacity }}
          />
        ))}
      </div>

      {/* Constelación: un cuadrado centrado en el espacio que queda */}
      <div
        ref={marcoRef}
        className="relative flex min-h-[8rem] flex-1 items-center justify-center p-4 lg:p-6"
        /* Sin capa propia (antes zIndex 3): así la esfera elegida puede ir por
           encima de la bandeja (z 20) y las demás, por debajo (27 nov 2026).
           En el teléfono la constelación no tiene contenedor: arriba deja la
           franja de la isla del iPhone y la de los botones, para que ninguna
           esfera quede detrás (Carlos, 3 dic 2026). */
        style={{
          ...(enColumna ? { paddingTop: 'calc(env(safe-area-inset-top, 0px) + 3.75rem)' } : {}),
          // Sin pantallita, la constelación ocupa la pantalla entera.
          ...(pantallitaApagada ? { position: 'absolute', inset: 0, bottom: onSalir ? SALIDA_DEL_MINIVERSO : 0, paddingBottom: onSalir ? '0.5rem' : 'calc(env(safe-area-inset-bottom, 0px) + 1rem)' } : {}),
        }}
        data-pantallita-apagada={pantallitaApagada ? '' : undefined}
      >
        <div
          ref={cajaRef}
          className="relative"
          style={{ width: lado || '100%', height: alto || '100%', transition: cajaMedida ? 'width 0.3s ease, height 0.3s ease' : 'none' }}
        >
          <Constellation
            centerKey={centerKey}
            onSelect={handleSelect}
            marco={lado > 0 && alto > 0 ? { ancho: lado, alto, clave: `${anchoDeLaCaja}|${modoDelMarco}` } : null}
            enOndas={enOndas}
            garabatoAlAbrir={enOndas}
            sinConstelacion={alFondoDelPozo || soloElTitulo}
            elegidaEncima
            elegidaEn={pantallitaApagada ? null : bordeDeLaBandeja}
            anclaEnElBorde={pantallitaApagada && anclaSinPantallita ? anclaSinPantallita : null}
            esperarAncla={pantallitaApagada && anclaSinPantallita === null}
            onTocarLaElegida={pantallitaApagada ? encenderLaPantallita : cortinaPlegable ? () => setToquesALaElegida((n) => n + 1) : null}
            invitarALaElegida={pantallitaApagada || (cortinaPlegable && !cortinaAbierta)}
            extraAbajo={pantallitaApagada ? 0 : tabletaVertical && rodeoDeLaCaja ? rodeoDeLaCaja.extra : enOndas && sinLineaEnElCentro ? espacioDeLaLinea : 0}
            rodeo={tabletaVertical && !sinCajaQueRodear ? rodeoDeLaCaja : null}
            esperarRodeo={tabletaVertical && !sinCajaQueRodear}
            /* En el teléfono, la llegada de escritorio: las esferas llegan
               por el orden del hilo y el lazo recorre la pantalla; antes
               aparecía de golpe (Carlos, 3 dic 2026). `enColumna` es el mismo
               corte de 1024 px. Al cambiar de forma, el lazo ligero: la
               línea fina primero y la textura al terminar. */
            llegada={enColumna}
            lazoLigero={enColumna}
            onBrillo={enColumna ? alBrillar : null}
          />
        </div>
      </div>

      {/* Separador */}
      {/* Sin línea (otra forma, en teléfono) el separador se va con ella: quedaba
          suelto y cruzaba detrás de las esferas (Carlos, 27 nov 2026). */}
      <div aria-hidden data-columna-de-tableta="linea" className={`mx-5 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent transition-opacity duration-300${enOndas && sinLineaEnElCentro ? ' opacity-0' : ''}`} style={{ zIndex: 3, visibility: pantallitaApagada ? 'hidden' : undefined }} />

      {/* Panel */}
      {/* Con la pantallita apagada el panel guarda su lugar, invisible: así el
          marco de arriba ya está medido cuando se enciende. */}
      <div className="min-h-0 overflow-y-auto" style={{ zIndex: 3, visibility: pantallitaApagada ? 'hidden' : undefined }} data-columna-de-tableta="" data-panel-del-cuaderno>
        <HolograficoPanel
          centerKey={centerKey}
          homeKey={portal}
          onDownloadSouvenir={onDownloadSouvenir}
          souvenirGenerando={souvenirGenerando}
          onStartBitacora={onStartBitacora}
          onUltimaPregunta={onUltimaPregunta}
          onPedirPalabra={onPedirPalabra}
          ultimaPreguntaVista={ultimaPreguntaVista}
          regresoRecien={regresoRecien}
          recommendedFormatId={recommendedFormatId}
          onNavigateToRecommendation={onNavigate}
          onGoToSite={onGoToSite}
          onOpenVideo={handleOpenVideo}
          onRequireLogin={onRequireLogin}
          readOnly={readOnly}
          bloqueEnLaCabina={bloqueEnLaCabina}
          avisoDeEspera={avisoDeEspera}
          alFondoDelPozo={alFondoDelPozo}
          soloElTitulo={soloElTitulo}
          nodoBandeja={nodoBandeja}
          onExplorarMiniverso={onExplorarMiniverso}
          toquesALaElegida={toquesALaElegida}
          sinHoja={pantallitaApagada}
          empiezaCerrada={Boolean(sinPantallitaAlLlegar)}
        />
      </div>

      {/* Donde se abre la bandeja del bloque morado: encima de todo, sin
          tapar los toques mientras está cerrada. */}
      <div ref={setNodoBandeja} className="pointer-events-none absolute inset-x-0 top-0" style={{ zIndex: 20, bottom: onSalir ? SALIDA_DEL_MINIVERSO : 0 }} />

      {/* «Salir de #Miniversos», siempre al pie y a la vista: la cortina, la
          constelación y la ficha le dejan su lugar (10 dic 2026). */}
      {onSalir ? (
        <div className="relative flex shrink-0 items-start justify-center" style={{ zIndex: 21, height: SALIDA_DEL_MINIVERSO, paddingTop: '0.4rem', marginTop: 'auto' }} data-salida-del-miniverso>
          <button
            type="button"
            onClick={onSalir}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/35 px-4 py-2 text-[0.72rem] uppercase tracking-[0.2em] text-slate-300 backdrop-blur-md transition hover:border-white/35 hover:text-white"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Salir de #Miniversos
          </button>
        </div>
      ) : null}

      <VideoNarrativeAutoplay
        open={videoOpen}
        onClose={() => setVideoOpen(false)}
        onNavigate={handleVideoNavigate}
        formatId={videoFormatId}
        isMobileViewport={isMobileViewport}
      />
    </div>
  );
};

// La constelación en la tarjeta (Carlos, 8 dic 2026, con maqueta sobre El
// riesgo: «poner un template del cuaderno holográfico dentro de las fichas que
// ya están esperando hilar memoria… No para que sea interactivo desde adentro,
// sino para que se sepa en dónde va la cosa»; «con la constelación dentro de
// la tarjeta van a destacar las ganas de hacer clic en hilar mi memoria»). Es
// la misma figura del cuaderno del teléfono, con el póster de la forma de
// fondo y su esfera grande en la esquina; quieta y sin toques: el toque sigue
// siendo de la tarjeta.
export function ConstelacionEnLaTarjeta({ portal, aviso = null, chip = null, conAviso = false, nombre = null }) {
  const lienzoRef = useRef(null);
  const raizRef = useRef(null);
  const [marco, setMarco] = useState(null);
  const [etiqueta, setEtiqueta] = useState(null);
  // El vidrio del aviso es la pantallita (Carlos, 9 dic 2026: «hay que darle
  // el tratamiento de pantalla a este bloque verde esmerilado para que
  // aparezca con el efecto de bulbo y respete la coreografía del botón que
  // aparece encima. Esto también va a servir para introducir la animación»):
  // con el toque se enciende y, encendida, llegan el aviso y el botón; al
  // irse el aviso (otro toque, deslizar, o el botón hacia la Memoria) se
  // apaga. Las copias del carril que no se ven cambian sin animación ni sonido.
  const pantallaRef = useRef(null);
  const [pantalla, setPantalla] = useState('apagada');
  const fuePrendidaRef = useRef(false);
  useEffect(() => {
    const el = pantallaRef.current;
    if (!el) return undefined;
    if (conAviso) {
      fuePrendidaRef.current = true;
      setPantalla('encendida');
      if (seVeDeVerdad(raizRef.current)) encenderPantallita(el, { demora: 80 });
      return undefined;
    }
    if (!fuePrendidaRef.current) return undefined;
    fuePrendidaRef.current = false;
    if (!seVeDeVerdad(raizRef.current)) { setPantalla('apagada'); return undefined; }
    let vivo = true;
    setPantalla('apagando');
    apagarPantallita(el).then(() => { if (vivo) setPantalla('apagada'); });
    return () => { vivo = false; };
  }, [conAviso]);
  useLayoutEffect(() => {
    const el = lienzoRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    // La esfera grande va justo arriba de donde empezaba el pie, como en el
    // cuaderno del teléfono, y las chicas siguen debajo (Carlos, 8 dic 2026:
    // «La esfera grande debe aparecer arriba del nivel donde comenzaba el
    // pie. Similar a como se ve en móviles»). El marco llega a la costura y
    // el resto va como espacio de abajo.
    const medir = () => {
      const ancho = Math.round(el.clientWidth);
      const total = Math.round(el.clientHeight);
      let alto = total;
      const media = el.closest('.vitrina-con-cuaderno')?.querySelector('.vitrina-pozo-glass__media');
      if (media) {
        // En las medidas propias de la tarjeta, no en las de la pantalla: en la
        // llegada completa del teléfono la galería va encogida (transform) y
        // getBoundingClientRect daba la costura más arriba de lo que está;
        // el vidrio empezaba encima del botón (Carlos, 8 dic 2026, con capturas).
        const finDeLaFoto = media.offsetTop + media.offsetHeight;
        const costura = Math.round(finDeLaFoto - el.offsetTop - 6);
        if (costura > 140 && costura < total) alto = costura;
        // La bandeja de vidrio empieza donde empezaba el pie.
        raizRef.current?.style.setProperty('--costura', `${Math.round(finDeLaFoto)}px`);
      }
      const extra = total - alto;
      if (ancho > 0 && alto > 0) setMarco((m) => (m && m.ancho === ancho && m.alto === alto && m.extra === extra ? m : { ancho, alto, extra, clave: ancho }));

    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // La etiqueta (el momento y el nombre de la forma) va justo encima de la
  // esfera grande, alineada a su derecha. Se mide la esfera ya puesta, en las
  // medidas propias de la tarjeta (la galería puede ir encogida).
  useLayoutEffect(() => {
    if (!marco) return undefined;
    let cuadro = 0;
    let intentos = 0;
    const buscar = () => {
      const raiz = raizRef.current;
      const esfera = raiz?.querySelector('button[aria-current="true"]');
      const re = esfera?.getBoundingClientRect();
      const rr = raiz?.getBoundingClientRect();
      if (re && rr && re.width > 0 && rr.height > 0) {
        const f = raiz.clientHeight / rr.height;
        const derecha = Math.round((rr.right - re.right) * f);
        const arriba = Math.round((re.top - rr.top) * f);
        setEtiqueta((e) => (e && e.derecha === derecha && e.arriba === arriba ? e : { derecha, arriba }));
        return;
      }
      intentos += 1;
      if (intentos < 90) cuadro = window.requestAnimationFrame(buscar);
    };
    cuadro = window.requestAnimationFrame(buscar);
    return () => window.cancelAnimationFrame(cuadro);
  }, [marco]);
  if (!PORTAL_POSTER[portal]) return null;
  return (
    /* En su propia capa: al deslizar la galería se mueve ya pintada, sin
       repintar los filtros del lazo. */
    <div ref={raizRef} className="constelacion-en-la-tarjeta pointer-events-none absolute inset-0 overflow-hidden" style={{ transform: 'translateZ(0)' }} aria-hidden="true" inert="" data-constelacion-en-la-tarjeta>
      <div className="absolute inset-0" style={{ background: '#050309' }} />
      <img src={PORTAL_POSTER[portal]} alt="" className="absolute inset-0 h-full w-full object-cover object-top" style={{ opacity: 0.55, mixBlendMode: 'plus-lighter' }} loading="lazy" decoding="async" />
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse 120% 60% at 50% 0%, rgba(5,3,9,0.3) 0%, rgba(5,3,9,0.7) 60%, rgba(5,3,9,0.88) 100%)' }} />
      {/* De orilla a orilla de la tarjeta, sin su pie (8 dic 2026). */}
      <div ref={lienzoRef} className="absolute" style={{ top: '6%', left: '5%', right: '5%', bottom: '6%', zIndex: 0, isolation: 'isolate' }}>
        {marco ? <Constellation centerKey={portal} onSelect={() => {}} marco={marco} enOndas extraAbajo={marco.extra} garabatoDesdeElInicio sinReserva lazoComoImagen /> : null}
      </div>
      {/* El primer toque oscurece la figura (ver Transmedia). */}
      <div className="constelacion-en-la-tarjeta__velo" />
      {/* El chip del momento, como el de «Archivo vivo» del Camerino (Carlos,
          8 dic 2026: «un chip en la esquina superior derecha… como ESCENA
          ACTIVA o algo»): dice el momento con la palabra de la línea. */}
      {/* El momento y el nombre de la forma, encima de la esfera grande
          (Carlos, 9 dic 2026, con maqueta: «para que el usuario no piense
          que le estoy exigiendo que ya se memorice el nombre de la forma y la
          imagen del icono»). Antes el chip iba solo, abajo a la izquierda, y
          se escondía con el aviso. */}
      {(chip || nombre) && etiqueta ? (
        <span className="constelacion-en-la-tarjeta__etiqueta" style={{ right: etiqueta.derecha, top: etiqueta.arriba }}>
          {chip ? (
            <span className="chip-del-momento">
              <span className="chip-del-momento__punto" />
              {chip}
            </span>
          ) : null}
          {nombre ? <span className="constelacion-en-la-tarjeta__nombre font-display">{nombre}</span> : null}
        </span>
      ) : null}
      {/* El vidrio en el lugar del pie, solo con el primer toque, para leer el
          aviso (Carlos, 8 dic 2026: «el efecto glass para hacer más legible el
          contenido. Y pasar el hint al área del pie»). La línea de la forma no
          va aquí: «que se revele por primera vez en el cuaderno real». */}
      <div ref={pantallaRef} className="constelacion-en-la-tarjeta__bandeja" data-pantalla={pantalla}>
        {aviso ? <p className="constelacion-en-la-tarjeta__aviso">{aviso}</p> : null}
      </div>
    </div>
  );
}

export default CuadernoHolografico;
