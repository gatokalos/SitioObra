import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import CuadernoHolografico from './CuadernoHolografico';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Bell, BookOpen, CalendarDays, Heart, Check, ChevronDown, Compass, Download, Eye, FastForward, Flame, Lock, RotateCcw, ShieldCheck, Sparkles, X } from 'lucide-react';
import { bajarElTelonHaciaLaReplica } from '@/lib/telonDelPozo';
import { supabase } from '@/lib/supabaseClient';
import { ensureAnonId } from '@/lib/identity';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { ConfettiBurst, useConfettiBursts } from '@/components/Confetti';
import { resolvePortalRoute } from '@/lib/miniversePortalRegistry';
import { createPortalLaunchState } from '@/lib/portalNavigation';
import { writePendingContinuation } from '@/lib/pendingContinuation';
import { createMiniverseSouvenirBlob, downloadBlob } from '@/lib/miniverseSouvenirCard';
import { usePushSubscription } from '@/hooks/usePushSubscription';
import {
  clearGlobalConsent, readGlobalConsent, writeGlobalConsent, readResonanceProgress,
  readGlobalConsentCanal, writeGlobalConsentCanal,
  readPendingAvisoCanal, writePendingAvisoCanal, clearPendingAvisoCanal,
  CATALOG,
  EL_WHATSAPP_YA_SALE, fechaDeLaVentana, moverLaVentanaEnElNavegador,
  leerRecordatorioImpreso, guardarRecordatorioImpreso,
} from '@/lib/bitacoraShared';
import FarewellVideoPanel from './FarewellVideoPanel';
import LoQueQuedo, { pedirPropuestaDelGato, guardarPalabraElegida } from './LoQueQuedo';
import { encenderPantallita, apagarPantallita } from '@/lib/pantallita';
import { writeHeroActivatedToSession } from '@/lib/heroActivation';
import { RESONANCE_FAREWELL_VIDEO_ENABLED } from '@/components/transmedia/transmediaConstants';
import { leerAntesDeEscribir } from '@/lib/antesDeEscribir';
import { readIntermedioVistoAt } from '@/lib/intermedio';
import { getResonanceDramaturgy, PORTAL_EMBLEM_URL } from '@/lib/resonanceDramaturgy';
import { ECO_SIN_ESPEJO, esIntuicionLarga, buildL1Acknowledgment, buildL2Acknowledgment } from '@/lib/ecosDelRecorrido';
import { escribirBorradorDeReplica, PALABRAS_DE_LA_OBRA, FUERA_DE_LA_LISTA } from '@/lib/provocaDraft';
import usePosterYaCargado from '@/hooks/usePosterYaCargado';
import { pideCuentaParaEmpezar } from '@/lib/otraForma';

export { readGlobalConsent, writeGlobalConsent };

const OBRA_API_URL = (import.meta.env.VITE_OBRA_API_URL ?? 'https://api.gatoencerrado.ai').replace(/\/+$/, '');
const CAT_CABINA_URL = 'https://ytubybkoucltwnselbhc.supabase.co/storage/v1/object/public/oraculo/gato-cabina.webp';
// En escritorio, la cabina del regreso es la del hero (App.jsx): la misma imagen.
const CABINA_DE_ESCRITORIO_URL = '/assets/gato-cabina-desktop-crt-v1.webp';
// El gato del fondo del pozo, el del primer acto, en su versión ligera (65 KB).
// Cosido por arriba con el túnel (11 dic 2026): ver el túnel, abajo.
const GATO_DEL_POZO_URL = '/assets/gato-neo-pozo@1920.webp';
// La ficha tiene un alto propio. En un teléfono bajo, su emblema sube en
// proporción al pozo. Los dos encuadres reservan espacio debajo de Neo.
const NEO_DEL_POZO_EN_TELEFONO = '/assets/gato-neo-escena-cumplida-movil-pozo@1920.webp';
const NEO_DEL_POZO_EN_TELEFONO_BAJO = '/assets/gato-neo-escena-cumplida-compacto-pozo@1920.webp';
const NEO_DEL_POZO_HORIZONTAL = '/assets/gato-neo-escena-cumplida-horizontal-pozo@1920.webp';
const TELEFONO_BAJO = '(max-height: 780px)';
const POZO_HORIZONTAL = '(min-width: 1024px) and (orientation: landscape)';
// El túnel del descenso del primer acto, cosido (Carlos, 11 dic 2026: las
// orillas no casaban y cada unión dejaba un escalón en las paredes). Con un
// corte de menor error, la orilla de arriba sigue a la de abajo: el túnel se
// repite sin costura (1920 × 1014). El primero, bajo la cabina, conserva su
// orilla de arriba original y termina donde empieza el que se repite; los
// fondos del pozo (-pozo) van cosidos por arriba con el final del túnel.
// Scripts: scratchpad del 11 dic (costura.py); las imágenes viejas se quedan.
const TUNEL_DEL_POZO_INICIO_URL = '/assets/tunel-del-pozo-inicio@1920.webp';
const TUNEL_DEL_POZO_URL = '/assets/tunel-del-pozo-ciclo@1920.webp';
// El plazo de la bitácora (72 h) vive sólo en el backend (routes/bitacora.js) y
// llega como `available_at` en la respuesta de /consent. Aquí no se calcula.

/* ─── Identidad visual por portal ─────────────────────────────────────── */

export const PORTAL_GRADIENT = {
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

const MERCH_BASE = 'https://ytubybkoucltwnselbhc.supabase.co/storage/v1/object/public/Merch';

const PORTAL_ICON_URL = {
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

// formatId (miniversePortalRegistry.js) -> clave corta de este archivo. No son
// intercambiables: Teatro es formatId 'miniversos' pero clave 'obra' (su ruta
// es /portal-voz), y Gráficos es 'miniversoGrafico' pero clave 'grafico', sin
// la "s" de su ruta /portal-graficos. Los otros siete sí coinciden con el
// segmento final de su ruta.
const FORMAT_ID_TO_PORTAL = {
  miniversos: 'obra',
  miniversoNovela: 'literatura',
  lataza: 'artesanias',
  copycats: 'cine',
  miniversoGrafico: 'grafico',
  miniversoSonoro: 'sonoridades',
  miniversoMovimiento: 'movimiento',
  apps: 'juegos',
  oraculo: 'oraculo',
};

const BASE = `${MERCH_BASE}/posters`;
const PORTAL_POSTER = {
  obra:        `${BASE}/poster_obra.png`,
  artesanias:  `${BASE}/poster_artesanias.png`,
  literatura:  `${BASE}/poster_literatura.png`,
  grafico:     `${BASE}/poster_graficos.png`,
  cine:        `${BASE}/cine.png`,
  sonoridades: `${BASE}/poster_sonoridades.png`,
  movimiento:  `${BASE}/poster_movimiento.png`,
  juegos:      `${BASE}/poster_juegos.png`,
  oraculo:     `${BASE}/poster_oraculo.png`,
};

const PORTAL_BLOOM = {
  obra:        ['rgba(192,132,252,0.65)', 'rgba(244,114,182,0.4)'],
  literatura:  ['rgba(52,211,153,0.65)',  'rgba(34,211,238,0.4)'],
  artesanias:  ['rgba(251,191,36,0.65)',  'rgba(244,114,182,0.4)'],
  grafico:     ['rgba(232,121,249,0.65)', 'rgba(99,102,241,0.4)'],
  cine:        ['rgba(244,63,94,0.65)',   'rgba(232,121,249,0.4)'],
  sonoridades: ['rgba(56,189,248,0.65)',  'rgba(99,102,241,0.4)'],
  movimiento:  ['rgba(56,189,248,0.65)',  'rgba(52,211,153,0.4)'],
  juegos:      ['rgba(251,191,36,0.65)',  'rgba(249,115,22,0.4)'],
  oraculo:     ['rgba(129,140,248,0.65)', 'rgba(168,85,247,0.4)'],
};

/* ─── Preguntas de Nivel 2 por portal ─────────────────────────────────── */

export const LEVEL2_QUESTIONS = {
  obra: {
    question: '¿Qué esperas encontrar cuando alguien se expone frente a otros?',
    preview: 'Antes de entrar en escena, ubica hacia quién diriges lo que estás por decir. Esa referencia nos ayudará a comprender desde dónde miras lo que viene.',
    options: [
      'verdad',
      'incomodidad',
      'consuelo',
      'preguntas',
      'algo roto',
      'tal vez nada',
    ],
  },
  literatura: {
    question: '¿Qué esperas encontrar cuando una historia se abre contigo?',
    preview: 'Antes de abrir la historia, reconoce qué esperas encontrar en ella. Esa expectativa será el punto desde el que comenzarás a leer.',
    options: [
      'una herida conocida',
      'una pregunta incómoda',
      'una forma de compañía',
      'algo que no sabía nombrar',
      'otra forma de mirar',
      'tal vez nada',
    ],
  },
  artesanias: {
    question: '¿Qué cosas te cuesta dejar ir aunque ya no tengan utilidad?',
    preview: 'Antes de acercarte a lo que alguien conserva, reconoce qué objetos siguen teniendo un lugar en ti aunque su utilidad haya terminado.',
    options: [
      'cartas o papeles',
      'ropa',
      'objetos hechos por alguien',
      'recuerdos pequeños',
      'cosas que me acompañaron mucho tiempo',
      'no suelo guardar cosas',
    ],
  },
  grafico: {
    question: '¿Qué imágenes sientes que te observan cuando vuelves a estar a solas?',
    preview: 'Antes de mirar de frente, reconoce qué clase de imagen suele quedarse observándote cuando todo lo demás se retira.',
    options: [
      'una mirada',
      'una escena extraña',
      'imágenes incompletas',
      'algo demasiado íntimo',
      'un detalle difícil de explicar',
      'no me suele pasar',
    ],
  },
  cine: {
    question: '¿Qué tipo de momentos te cuesta mirar de frente en una historia?',
    preview: 'Antes de que comience la escena, reconoce qué momentos suelen hacerte apartar la mirada. Esa será tu posición frente a lo que viene.',
    options: [
      'la vulnerabilidad',
      'la soledad',
      'los conflictos familiares',
      'alguien perdiéndose a sí mismo',
      'algo demasiado parecido a mi vida',
      'nada en particular',
    ],
  },
  sonoridades: {
    question: '¿Qué sonidos sientes que regresan cuando estás solo?',
    preview: 'Antes de escuchar, reconoce qué sonidos regresan cuando el ruido se apaga. Esa memoria afinará tu manera de entrar.',
    options: [
      'una voz conocida',
      'algo que escuché hace mucho',
      'silencio',
      'ruido cotidiano',
      'una frase',
      'no lo sé',
    ],
  },
  movimiento: {
    question: '¿Qué hace tu cuerpo cuando aún no entiendes lo que sientes?',
    preview: 'Antes de moverte, observa qué hace tu cuerpo cuando todavía no encuentras palabras. Esa reacción también es una forma de mirar.',
    options: [
      'se inmoviliza',
      'se acelera',
      'cambia la respiración',
      'busca salir de ahí',
      'se queda observando',
      'nunca me lo había preguntado',
    ],
  },
  juegos: {
    question: 'Cuando una experiencia te obliga a elegir, ¿qué sueles hacer primero?',
    preview: 'Antes de elegir, reconoce cuál suele ser tu primer impulso. Esa decisión inicial será la coordenada de tu recorrido.',
    options: [
      'seguir mi intuición',
      'evitar equivocarme',
      'explorar todo antes',
      'elegir rápido',
      'regresar sobre mis pasos',
      'no suelo pensar demasiado en eso',
    ],
  },
  oraculo: {
    question: '¿Qué haces cuando una pregunta sigue contigo más tiempo del esperado?',
    preview: 'Antes de formular otra pregunta, reconoce qué haces con aquellas que se quedan contigo. Esa disposición orientará la consulta.',
    options: [
      'darle vueltas en silencio',
      'escribirla',
      'evitarla',
      'hablarla con alguien',
      'convertirla en otra cosa',
      'dejarla pasar',
    ],
  },
};

/* ─── Acknowledgment por portal (tras responder Nivel 1) ─────────────── */
// Los ecos viven en src/lib/ecosDelRecorrido.js desde el 17 nov 2026; aquí se
// siguen exportando para quien los importa de este archivo.
export { ECO_SIN_ESPEJO, esIntuicionLarga, buildL1Acknowledgment, buildL2Acknowledgment };

// El eco ajustado de la primera intuición llega en la respuesta de /baseline.
// Carlos, 25 sep 2026: la versión cruda —la frase pegada tal cual en la
// plantilla— no debe asomarse antes que la ajustada. El botón sigue en
// «Enviando…» hasta que llega el eco o se agota este plazo; lo que haya en ese
// momento es lo que la persona ve, y ya no cambia después.
const ESPERA_ECO_MS = 4000;

// El aviso por WhatsApp se oculta mientras no exista la cuenta que lo envíe
// (Carlos, 3 nov 2026): se ofrecía y no llegaba nada. Volver a true cuando el
// servidor tenga WHATSAPP_CONFIGURED de verdad.
const AVISO_WHATSAPP_DISPONIBLE = false;

const esperarConPlazo = (promesa, ms) => new Promise((resolve) => {
  const plazo = setTimeout(() => resolve(null), ms);
  promesa
    .then((valor) => { clearTimeout(plazo); resolve(valor); })
    .catch(() => { clearTimeout(plazo); resolve(null); });
});

const persistBaseline = async (payload) => {
  const response = await fetch(`${OBRA_API_URL}/api/resonance/baseline`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error(`baseline ${response.status}`);
  return response.json();
};

// «En estos tres días entre bambalinas»: cuánto pasó desde que terminó En el
// foco (el video del autor) o, si no quedó marcado, desde que entró. En
// palabras, nunca en cifras exactas; sin fecha, «en estos días».
const lapsoEntreBambalinas = (registro = {}) => {
  const desde = registro.farewell_video_seen_at
    ? new Date(registro.farewell_video_seen_at).getTime()
    : typeof registro.l2_ts === 'number'
      ? registro.l2_ts
      : typeof registro.l1 === 'number' ? registro.l1 : null;
  if (!desde || Number.isNaN(desde)) return 'En estos días entre bambalinas';
  const horas = Math.max(0, (Date.now() - desde) / 36e5);
  const dias = Math.floor(horas / 24);
  const EN_PALABRAS = ['', '', 'dos', 'tres', 'cuatro', 'cinco', 'seis'];
  if (horas < 24) return 'En estas horas entre bambalinas';
  if (dias === 1) return 'En este día entre bambalinas';
  if (dias <= 6) return `En estos ${EN_PALABRAS[dias]} días entre bambalinas`;
  if (dias <= 9) return 'En esta semana entre bambalinas';
  if (dias <= 12) return 'En esta semana y media entre bambalinas';
  if (dias <= 20) return 'En estas dos semanas entre bambalinas';
  if (dias <= 27) return 'En estas tres semanas entre bambalinas';
  if (dias <= 45) return 'En este mes entre bambalinas';
  if (dias <= 75) return 'En este mes y medio entre bambalinas';
  return 'En estos meses entre bambalinas';
};

/* ─── Estructura de niveles ───────────────────────────────────────────── */

const LEVELS = [
  {
    num: 1,
    eyebrow: 'Antes de entrar',
    title: 'Primera intuición',
    desc: '✓ Respondiste antes de saber algo más. Eso tiene valor científico.',
    icon: Eye,
  },
  {
    num: 2,
    eyebrow: 'Calibración',
    title: 'Afina tu mirada',
    desc: 'Tu intuición y expectativas ya están ancladas. Lo que el artefacto despierte después de esto es oro puro.',
    icon: Flame,
  },
  {
    num: 3,
    eyebrow: 'Días después',
    title: 'El foco cambia',
    pendingDesc: 'La obra continúa fuera de escena. Vuelve en unos días para reconocer qué siguió resonando en ti.',
    icon: Sparkles,
  },
];

/* ─── localStorage helpers ────────────────────────────────────────────── */

// Formas cuya conversación (los turnos del Reseñador) ocurre dentro del
// dispositivo, no en esta plantilla (Carlos, 14 oct 2026: la persona no deja
// el dispositivo hasta que contesta; la esfera «Terminar la escena» vive allá).
const CONVERSACION_EN_EL_DISPOSITIVO = new Set(['literatura']);

// Cascada del clímax (Carlos, bloque 6 del recorrido comentado): cuando el
// video del autor termina, el resto del stack entra escalonado en vez de
// aparecer de golpe. El orden lo fija `custom`.
const PIEZA_DE_CASCADA = {
  oculto: { opacity: 0, y: 14 },
  visible: (orden = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: 'easeOut', delay: 0.12 + orden * 0.16 },
  }),
};

const lsKey = (portal) => `gatoencerrado:resonance:${portal}`;


const lsRead = (portal) => {
  try { return JSON.parse(localStorage.getItem(lsKey(portal))) ?? {}; }
  catch { return {}; }
};

const lsPatch = (portal, patch) => {
  try {
    localStorage.setItem(lsKey(portal), JSON.stringify({ ...lsRead(portal), ...patch }));
  } catch {}
};

/* ─── Componente ──────────────────────────────────────────────────────── */

// El envío de la primera intuición (la respuesta a la pregunta madre), fuera
// del componente desde el 13 nov 2026: lo usan este formulario y el dorso de
// la tarjeta recomendada en la galería (DorsoPrimeraIntuicion.jsx), donde la
// pregunta se contesta antes de ver la ficha (D-66, D-67: «sin nada delante a
// la hora de contestar»). Guarda lo mismo en los dos lugares y devuelve el eco.
export const enviarPrimeraIntuicion = async ({
  portal,
  question = null,
  nombre = '',
  email = '',
  respuesta,
  userId = null,
  isDevAuth = false,
  // D-81: dónde aceptó el aviso ('tarjeta' | 'ficha' | 'portal') y si tuvo a
  // la vista su texto completo.
  superficie = null,
  avisoCompletoALaVista = null,
}) => {
  // Último seguro de la regla de otra forma (D-10, nota del 15 dic 2026): sin
  // cuenta, otra forma no se empieza mientras la anterior no termine su
  // regreso. Las puertas (el reverso de la tarjeta y el recuadro de la ficha)
  // ya lo evitan; esto cubre la que se nos olvide.
  if (!userId && pideCuentaParaEmpezar(portal)) {
    console.warn('[otra forma] empezar esta forma pide la cuenta:', portal);
    return null;
  }
  const anonId = ensureAnonId();
  // El eco crudo solo queda si el ajustado no llega a tiempo o no pasa la
  // verificación del servidor.
  let acknowledgment = buildL1Acknowledgment(portal, respuesta);
  if (!isDevAuth) {
    try {
      await supabase.from('vitrana_resonances').insert({
        anon_id:   anonId,
        portal:    portal ?? null,
        question:  question ?? null,
        nombre:    (nombre ?? '').trim() || 'Anónimo',
        email:     email,
        respuesta: respuesta,
        level:     1,
      });
    } catch (_) {}

    // Persiste la línea base en resonance_sessions. La respuesta trae el eco
    // ajustado; se espera con plazo (ESPERA_ECO_MS). Si el plazo se agota, la
    // petición sigue su curso y la línea base se guarda igual: el servidor
    // escribe antes de generar el eco.
    const bienvenidaAnonId = (() => { try { return localStorage.getItem('bienvenida_anon_id') || null; } catch { return null; } })();
    // Pendiente 3, cerrado por Carlos el 20 sep 2026: la firma NO viaja al
    // instrumento. Lo que se analiza es lo que la persona escribió; la unidad
    // de identidad es el anon_id, con puente al user_id cuando se autentica.
    // El nombre, si alguien decidió firmar, se queda en vitrana_resonances.
    const ecoAjustado = await esperarConPlazo(persistBaseline({
        anon_id:             anonId,
        miniverso_id:        portal,
        intuicion_answer:    respuesta,
        // D-67: la pregunta que de verdad se contestó, tal como se mostró.
        ...(question ? { intuicion_question: question } : {}),
        // Bloque 7 (12 sep 2026): si pasó por el Intermedio antes de
        // responder, se anota. No se le cierra la puerta a nadie.
        ...(readIntermedioVistoAt() ? { intermedio_visto_at: readIntermedioVistoAt() } : {}),
        // Pendiente 4 del registro (11 sep 2026): sin este campo la columna
        // user_id de resonance_sessions nunca se poblaba desde el sitio.
        ...(userId ? { user_id: userId } : {}),
        ...(bienvenidaAnonId ? { bienvenida_anon_id: bienvenidaAnonId } : {}),
        // D-81 (Carlos, 6 dic 2026): con la primera escritura viaja lo que la
        // persona traía del Primer acto y que aceptó el aviso. El servidor lo
        // completa con las cartas y lo guarda una sola vez.
        antes_de_escribir: leerAntesDeEscribir({ portal, conCuenta: Boolean(userId), superficie, avisoCompletoALaVista }),
      }).then((data) => data?.acknowledgment?.trim() || null), ESPERA_ECO_MS);
    // Una intuición larga no lleva espejo aunque el servidor devuelva uno.
    if (ecoAjustado && !esIntuicionLarga(respuesta)) acknowledgment = ecoAjustado;

    // D-66: registra el eco que quedó en pantalla y si fue el ajustado o el
    // crudo. Sin espera: no detiene nada si falla.
    if (acknowledgment) {
      fetch(`${OBRA_API_URL}/api/resonance/eco`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          anon_id: anonId,
          miniverso_id: portal,
          intuicion_answer: respuesta,
          eco: acknowledgment,
          ajustado: Boolean(ecoAjustado) && acknowledgment === ecoAjustado,
        }),
      }).catch(() => {});
    }
  }

  lsPatch(portal, {
    l1: Date.now(),
    l1_answer: respuesta,
    // La pregunta tal como se mostró, para que el gato la cite también desde
    // este navegador (D-67; 28 oct 2026).
    l1_question: question ?? null,
    l1_acknowledgment: acknowledgment,
    dashboard_active_level: 1,
    l2_calibration_open: false,
  });
  return acknowledgment;
};

// La expectativa (el chip de la Sentir la escena) y la marca de «escena
// abierta», fuera del componente desde el 13 nov 2026: las usa también el
// tablero que vive en la tarjeta de la galería (TableroEnLaTarjeta.jsx), donde
// el recorrido sigue hasta abrir el artefacto sin saltar a la ficha. Guardan
// lo mismo en los dos lugares. `onEco` recibe el eco ajustado cuando llega.
export const enviarExpectativa = async ({ portal, option, isDevAuth = false, onEco = null }) => {
  const question = LEVEL2_QUESTIONS[portal]?.question ?? null;
  const anonId = ensureAnonId();
  lsPatch(portal, {
    l2_option: option,
    l2_acknowledgment: buildL2Acknowledgment(portal, option),
    l2_ts: Date.now(),
    l2_calibration_open: false,
    dashboard_active_level: 2,
  });
  if (isDevAuth) return;
  try {
    await supabase.from('vitrana_resonances').insert({
      anon_id:   anonId,
      portal:    portal ?? null,
      question,
      respuesta: option,
      level:     2,
    });
  } catch (_) {}

  // Persiste la expectativa en el pre-estímulo (H-LIT-2): va a /baseline junto
  // con la intuición, no a /evidence — las dos declaraciones de L1 ocurren sin
  // nada en medio, antes de abrir el artefacto.
  persistBaseline({
      anon_id:              anonId,
      miniverso_id:         portal,
      expectativa_chip:     option,
      ...(readIntermedioVistoAt() ? { intermedio_visto_at: readIntermedioVistoAt() } : {}),
      expectativa_question: question,
    })
    .then((data) => {
      const acknowledgment = data?.acknowledgment?.trim();
      if (!acknowledgment) return;
      lsPatch(portal, { l2_acknowledgment: acknowledgment });
      onEco?.(acknowledgment);
    })
    .catch(() => {});
};

// El recorrido en la tarjeta de la galería (Carlos, 13–14 nov 2026). Quien
// entra al artefacto desde la tarjeta vuelve a la tarjeta: ahí ve En el foco
// y, con «Mientras tanto», se le revela la ficha por primera vez. Dos marcas
// en el registro: que el recorrido va en la tarjeta y que la ficha ya se abrió.
export const marcarRecorridoEnLaTarjeta = (portal) => {
  lsPatch(portal, { recorrido_en_tarjeta: true });
};
export const marcarFichaRevelada = (portal) => {
  lsPatch(portal, { ficha_revelada: true });
};

// El hueco del artefacto (Carlos, 15 nov 2026: «esto es como armar un coche y
// hay unas cosas que no van a estar listas, pero otras sí […] lo único
// pendiente son los nueve gestos. El artefacto transmedia de cada forma»). Una
// forma cuyo artefacto todavía no existe sigue el recorrido sin él: la escena
// se da por pasada, marcada «sin gesto», y lo demás —En el foco, la espera, el
// regreso, la Memoria— ocurre igual que en las formas que sí lo tienen. No hay
// sello (D-69): el servidor no recibe gesto, y aquí queda la marca.
export const marcarEscenaSinGesto = (portal) => {
  lsPatch(portal, { l2_escena_terminada: true, escena_sin_gesto: true, recorrido_en_tarjeta: true, dashboard_active_level: 3 });
};

export const marcarEscenaAbierta = (portal) => {
  lsPatch(portal, { l2_narrative_opened: true, l2_calibration_open: false, dashboard_active_level: 2 });
};

// El póster de fondo: al cambiar de forma, el nuevo se funde sobre el
// anterior (24 nov 2026). La opacidad la sigue llevando la caja de afuera.
// El nuevo entra cuando ya cargó (3 dic 2026): antes se fundía una caja
// vacía y la imagen brincaba al llegar.
function FondoQueSeFunde({ url, className, opacidad, ...resto }) {
  const listo = usePosterYaCargado(url);
  return (
    <div aria-hidden="true" className={className} style={{ opacity: opacidad }} {...resto}>
      <AnimatePresence initial={false}>
        <motion.div
          key={listo}
          className="absolute inset-0"
          style={{ backgroundImage: `url(${listo})`, backgroundPosition: 'center top', backgroundSize: 'cover' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
        />
      </AnimatePresence>
    </div>
  );
}

// La pantallita del mueble de la cabina (Carlos, 27 nov 2026): si ninguno de
// los dos nombres que propone el gato se acerca, la pantalla azul del mueble se
// enciende (como la del panel del Protagonista) y muestra las demás palabras en
// cortito. Se coloca sobre la pantalla pintada: en las dos imágenes de la cabina
// su centro cae en el 50 % del ancho y el 67 % del alto.
const CENTRO_DE_LA_PANTALLA_PINTADA = { x: 0.5, y: 0.671 };
function useLugarEnLaPantallaPintada(ref) {
  const [lugar, setLugar] = useState(null);
  useEffect(() => {
    const colocar = () => {
      const img = document.querySelector('.cabina-del-regreso .torre-del-regreso__tramo--cabina');
      const el = ref.current;
      if (!img || !el || !img.naturalWidth) return;
      const caja = img.getBoundingClientRect();
      const escala = Math.max(caja.width / img.naturalWidth, caja.height / img.naturalHeight);
      const [px, py] = window.getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
      const ancho = img.naturalWidth * escala;
      const alto = img.naturalHeight * escala;
      const x = caja.left + (caja.width - ancho) * (Number.isFinite(px) ? px : 0.5) + ancho * CENTRO_DE_LA_PANTALLA_PINTADA.x;
      const y = caja.top + (caja.height - alto) * (Number.isFinite(py) ? py : 0) + alto * CENTRO_DE_LA_PANTALLA_PINTADA.y;
      // Que no tape la salida de abajo ni se salga por arriba.
      const mitad = el.offsetHeight / 2;
      const top = Math.min(Math.max(y, mitad + 16), window.innerHeight - mitad - 110);
      setLugar({ left: x, top });
    };
    colocar();
    window.addEventListener('resize', colocar);
    return () => window.removeEventListener('resize', colocar);
  }, [ref]);
  useEffect(() => {
    if (lugar && ref.current && !ref.current.dataset.encendida) {
      ref.current.dataset.encendida = '1';
      encenderPantallita(ref.current);
    }
  }, [lugar, ref]);
  return lugar;
}
function PantallitaDePalabras({ palabras, onElegir }) {
  const ref = useRef(null);
  const lugar = useLugarEnLaPantallaPintada(ref);
  const [eligiendo, setEligiendo] = useState(false);
  const elegir = async (p) => {
    if (eligiendo) return;
    setEligiendo(true);
    await apagarPantallita(ref.current);
    onElegir(p);
  };
  return (
    <div
      ref={ref}
      className="pantallita-de-palabras"
      data-pantallita-de-palabras
      style={lugar ? { left: lugar.left, top: lugar.top } : { visibility: 'hidden' }}
      role="group"
      aria-label="Las palabras de la obra"
    >
      {palabras.map((p) => (
        <button key={p} type="button" disabled={eligiendo} onClick={() => void elegir(p)} className="pantallita-de-palabras__palabra">
          {p}
        </button>
      ))}
    </div>
  );
}

// La pregunta con la que entró, en la misma pantallita (Carlos, 28 nov 2026:
// «La pregunta la hemos presentado siempre con una tipografía y estilo
// emblemático»): en el globo se veía triste. Solo la pregunta, nunca sus
// palabras (D-50). Con varias formas, cada una con su nombre encima.
function PantallitaDeLaPregunta({ preguntas }) {
  const ref = useRef(null);
  const lugar = useLugarEnLaPantallaPintada(ref);
  const varias = preguntas.length > 1;
  return (
    <div
      ref={ref}
      className={`pantallita-de-palabras pantallita-de-la-pregunta${varias ? ' pantallita-de-la-pregunta--varias' : ''}`}
      data-pantallita-de-la-pregunta
      style={lugar ? { left: lugar.left, top: lugar.top } : { visibility: 'hidden' }}
    >
      {preguntas.map(({ miniverso_id: id, forma, pregunta }) => (
        <div key={id ?? pregunta} className="pantallita-de-la-pregunta__una">
          {varias && forma ? <span className="pantallita-de-la-pregunta__forma">{forma}</span> : null}
          <p className="pantallita-de-la-pregunta__texto font-display italic">{pregunta}</p>
        </div>
      ))}
    </div>
  );
}

// La caída al tercer acto (Carlos, 28 nov 2026: «aprovechar ese pozo para
// hacerlo más largo… ir presentando como a manera de animación los checkmarks,
// pero también con el efecto cinematográfico de qué fue lo que se hizo»; de la
// maqueta eligió «Sus respuestas»). La torre lleva seis tramos de túnel en vez
// de dos y cae en 17 s; en el camino pasan las cuatro fases con su
// palomita, su título y lo que la persona contestó. Al fondo quedan
// solo las dos salidas. La caída se ve una sola vez, al contestar el regreso.
const TRAMOS_DE_TUNEL = 6;
const TRAMOS_DE_LA_TORRE = TRAMOS_DE_TUNEL + 2;
const SEGUNDOS_DE_LA_CAIDA = 17;
// Lo que la persona dijo se enseña entero o no se enseña: elegir una frase o
// cortar sería interpretar (regla del 25 sep 2026, src/lib/ecosDelRecorrido.js).
// Regla (Carlos, 30 nov 2026: «un renglón o solo el título, está bien así»):
// si cabe en un renglón de la ficha y es una sola frase, se ve; si no, solo
// el título.
const LETRAS_DE_UN_RENGLON = 48;
const siCabeEnUnRenglon = (texto) => {
  const t = (texto ?? '').trim().replace(/\s+/g, ' ');
  if (!t || t.length > LETRAS_DE_UN_RENGLON || /[.!?…]\s+\S/.test(t)) return null;
  return `«${t.charAt(0).toUpperCase()}${t.slice(1).replace(/[.!?…]+$/, '')}.»`;
};
const TitulosDeLaCaida = ({ portal, gradiente }) => {
  const [fases] = useState(() => {
    const r = lsRead(portal);
    const dramaturgia = getResonanceDramaturgy(portal);
    // La frase de la obra al salir de escena llega como «Por si quieres
    // seguir: …»; aquí va sola.
    const frase = siCabeEnUnRenglon((r.l3_recommendation?.step3 ?? '').replace(/^por si quieres seguir:\s*/i, ''));
    return [
      { Icono: Eye, titulo: 'Primera intuición', dijo: siCabeEnUnRenglon(r.l1_answer) },
      // Las dos de en medio, en pasado (Carlos, 11 dic 2026: «más hacia
      // logros»); «Primera intuición» y «Memoria» se quedan como están.
      { Icono: Flame, titulo: dramaturgia.phase2Logro ?? dramaturgia.phase2Title, dijo: siCabeEnUnRenglon(r.l2_option) },
      { Icono: Sparkles, titulo: dramaturgia.phase3Logro ?? dramaturgia.phase3Title, dijo: frase },
      // La Memoria también cae (Carlos, 29 nov 2026): al fondo quedan solo
      // las dos salidas.
      // Memoria lleva corazón (Carlos, 2 dic 2026: «memoria como recordar, volver al corazón»; el librito ya es de La escritura y del camerino).
      { Icono: Heart, titulo: 'Memoria', dijo: siCabeEnUnRenglon(r.bitacora_p3_response) },
    ];
  });
  return (
    <div className="caida-titulos" aria-hidden="true">
      {fases.map(({ Icono, titulo, dijo }, i) => (
        <div key={titulo} className="caida-titulo" style={{ '--i': i }}>
          {/* Cada fase en su ficha, con la piel del pozo, en el lugar donde al
              final queda la Memoria (Carlos, 28 nov 2026: «a veces no son
              legibles porque no tienen una ficha que los retenga»). */}
          <div className="caida-titulo__ficha">
          <span className={`caida-titulo__disco bg-gradient-to-br ${gradiente}`}>
            <Icono size={24} className="text-white drop-shadow-sm" />
            <span className="palomita-de-escena caida-titulo__palomita"><Check size={11} strokeWidth={3.2} /></span>
          </span>
          {/* Sin ceja ni pregunta (Carlos, 28 nov 2026: «es muy desgastante
              pedirle que lea la ceja y el título»; eligió título y respuesta). */}
          <span className="caida-titulo__titulo">{titulo}</span>
          {dijo ? <span className="caida-titulo__dijo">{dijo}</span> : null}
          </div>
        </div>
      ))}
      <p className="caida-al-pozo__linea caida-al-pozo__linea--al-final">La pregunta te trajo hasta aquí.</p>
    </div>
  );
};

const ResonanceModal = ({ open, onClose, question, portal, onOpenNarrative, onNavigateToRecommendation, onL2QuestionReady, isMobileViewport, onRequireLogin, onBeforeNavigate, startInHolografico = false, enElVestibulo = false, startInBitacora = false, bitacoraVentana = null, bitacoraVia = null, soloEnElFoco = false, onIrALaMemoria = null, onExplorarMiniverso = null, onEmpezarOtraForma = null, onVerLasOtrasFormas = null, onVolverAlMiniverso = null, onHacerUnaPausa = null, pieza = null, cuadernoSinPantallita = false }) => {
  const modalRef = useRef(null);
  const submitBtnRef = useRef(null);
  const { user, isDevAuth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [formData, setFormData] = useState({ nombre: '', email: '', respuesta: '' });
  const [submitting, setSubmitting] = useState(false);
  // Consentimiento de investigación — Texto 1 de la ficha (§4): único punto
  // donde debe ser explícito en el tramo anónimo, porque es antes de que se
  // registre nada. Gatea el envío de la pregunta semilla.
  const [researchConsent, setResearchConsent] = useState(false);
  // Anónimo por defecto (20 sep 2026, pendiente 10). El nombre se pedía
  // obligatorio al lado de un aviso que promete anonimato: las dos cosas no
  // podían ser ciertas. Firmar pasa a ser un acto de quien quiere firmar.
  const [firmando, setFirmando] = useState(false);
  const { bursts: confettiBursts, fireConfetti } = useConfettiBursts();

  const gradient = PORTAL_GRADIENT[portal] ?? 'from-purple-400 via-fuchsia-500 to-rose-500';
  const bloom    = PORTAL_BLOOM[portal]    ?? PORTAL_BLOOM.obra;
  const poster   = PORTAL_POSTER[portal]   ?? PORTAL_POSTER.obra;
  const l2q      = LEVEL2_QUESTIONS[portal] ?? null;
  const dramaturgy = getResonanceDramaturgy(portal);
  // Fase 2 del regreso (3 nov 2026): la fila del aviso dice por dónde llegará,
  // y «Con mi correo» nombra la cuenta cuando ya hay sesión.
  const avisoCanal = lsRead(portal).bitacora_canal ?? readGlobalConsentCanal();
  const avisoDoneHint = avisoCanal === 'correo'
    ? dramaturgy.returnDoneHintCorreo
    : avisoCanal === 'whatsapp' ? dramaturgy.returnDoneHint : dramaturgy.returnDoneHintGenerico;
  // Para el bloque de la espera: en el teléfono la sesión lleva a la compu, y
  // en la compu, al celular (27 nov 2026).
  const esTelefono = typeof isMobileViewport === 'boolean'
    ? isMobileViewport
    : typeof window !== 'undefined' && Boolean(window.matchMedia?.('(max-width: 768px)').matches);
  const correoEnmascarado = user?.email ? user.email.replace(/^(.)[^@]*(@.*)$/, '$1•••$2') : null;
  const dashboardLevels = LEVELS.map((level) => {
    if (level.num === 2) {
      return { ...level, eyebrow: dramaturgy.phase2Eyebrow, title: dramaturgy.phase2Title };
    }
    if (level.num === 3) {
      return { ...level, eyebrow: dramaturgy.phase3Eyebrow, title: dramaturgy.phase3Title };
    }
    return level;
  });

  // Persistent state — lazy-init desde localStorage; si no hay, se verifica contra Supabase
  // readResonanceProgress (no lsRead crudo) para l1Done/l1ChipDone/checking/l3Step:
  // Bitácora → L3 → L2 → L1 es una escalera estricta, así que un registro con
  // bitacora_completed=true pero l1 vacío/perdido no debe mostrar el formulario
  // de L1 como si nada se hubiera contestado (Carlos, 2026-08-26).
  const [l1Done, setL1Done] = useState(() => readResonanceProgress(portal).l1Done);
  const [l1Acknowledgment, setL1Acknowledgment] = useState(() => {
    const saved = lsRead(portal);
    return saved.l1_acknowledgment ?? buildL1Acknowledgment(portal, saved.l1_answer);
  });
  // Chip de expectativa — se movió al pre-estímulo (H-LIT-2): se contesta en L1,
  // inmediatamente después del eco de la intuición y antes de abrir el artefacto.
  const [l2Selection, setL2Selection] = useState(() => lsRead(portal).l2_option ?? null);
  const [l2Acknowledgment, setL2Acknowledgment] = useState(() => {
    const saved = lsRead(portal);
    return saved.l2_acknowledgment ?? buildL2Acknowledgment(portal, saved.l2_option);
  });
  const [l1ChipDone, setL1ChipDone] = useState(() => readResonanceProgress(portal).l2Done);
  const [l2Submitting, setL2Submitting] = useState(false);
  const [dashboardActiveLevel, setDashboardActiveLevel] = useState(() => {
    const s = lsRead(portal);
    return [1, 2, 3].includes(s.dashboard_active_level) ? s.dashboard_active_level : 1;
  });
  // La fase activa ocupa siempre la primera posición, como en el prototipo
  // aprobado. Las demás conservan su orden canónico debajo.
  const orderedDashboardLevels = [...dashboardLevels].sort((a, b) => {
    if (a.num === dashboardActiveLevel) return -1;
    if (b.num === dashboardActiveLevel) return 1;
    return a.num - b.num;
  });
  const [calibrationQuestionOpen, setCalibrationQuestionOpen] = useState(() => {
    const s = lsRead(portal);
    return !!s.l2_calibration_open && !s.l2_narrative_opened;
  });
  const [checking, setChecking] = useState(() => !isDevAuth && !readResonanceProgress(portal).l1Done);

  // Nivel 2 — conversación post-experiencia
  const [l2NarrativeOpened, setL2NarrativeOpened] = useState(() => !!lsRead(portal).l2_narrative_opened);
  // El sello (D-69): experience_ts lo escribe lib/sello.js cuando el artefacto
  // anuncia el gesto. Mientras no esté, la escena sigue abierta aunque la
  // persona ya haya entrado una vez: salir sin gesto no cierra nada (11 oct
  // 2026, primera prueba de Carlos: el «atrás» del navegador lo sacó y el
  // botón de entrada había desaparecido).
  const [sellado, setSellado] = useState(() => !!lsRead(portal).experience_ts);
  // «Terminar la escena» se hace una sola vez y lleva a En el foco; sin esto,
  // el modal se cerraba y al volver ofrecía el mismo botón (bucle, Carlos, 14 oct).
  const [escenaTerminada, setEscenaTerminada] = useState(() => !!lsRead(portal).l2_escena_terminada);
  const [l2ConvDone, setL2ConvDone] = useState(() => !!lsRead(portal).l2_conv_done);
  // La pregunta con la que cierra la voz: la persona ya no la contesta, pero se
  // queda a la vista (regla de /l2-turn: «nunca cierra en silencio»). Hasta el
  // 19 nov 2026 el sitio la borraba al recibir el cierre.
  const [convCierre, setConvCierre] = useState(() => (lsRead(portal).l2_conv_done ? lsRead(portal).l2_closing_question ?? null : null));
  const [convQuestion, setConvQuestion] = useState(() => lsRead(portal).l2_current_question ?? null);
  const [convTurn, setConvTurn] = useState(() => lsRead(portal).l2_current_turn ?? 0);
  const [convAnswer, setConvAnswer] = useState('');
  const [convLoading, setConvLoading] = useState(false);
  const [convError, setConvError] = useState(() => !!lsRead(portal).l2_conv_error);

  // Nivel 3 — recomendación del siguiente miniverso
  const [l3Loading, setL3Loading]       = useState(false);
  const [l3Rec, setL3Rec]               = useState(() => lsRead(portal).l3_recommendation ?? null);
  const [isSouvenirGenerating, setIsSouvenirGenerating] = useState(false);
  const [souvenirDeliveredAt, setSouvenirDeliveredAt] = useState(() => lsRead(portal).souvenir_delivered_at ?? null);

  // Bitácora individual — seguimiento diferido
  const { autoSubscribeIfPWA } = usePushSubscription();
  const [bitacoraConsented, setBitacoraConsented]     = useState(() => !!lsRead(portal).bitacora_consented || readGlobalConsent());
  // Al dejar el número o llevarse el recuerdo, la galería abre las vitrinas
  // «En espera» (Carlos, 30 nov 2026); se le avisa por este evento, solo
  // desde el acto de guardar. No en un efecto: la galería vuelve a montar la
  // tarjeta con cada aviso y en desarrollo los efectos corren dos veces, lo
  // que dejaba el dorso en bucle y vacío.
  const avisarRegistroDeLaForma = () => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent('gatoencerrado:registro-de-la-forma'));
  };
  const [bitacoraAvailableAt, setBitacoraAvailableAt] = useState(() => lsRead(portal).bitacora_available_at ?? null);
  // En el modo de ensayo, los registros de antes no traen fecha de regreso (el
  // consentimiento de ensayo la dejaba vacía) y el bloque de la espera caía al
  // texto viejo: se pone la que pondría el servidor, para que se vea el
  // temporizador sin volver a saltar con el panel (Carlos, 2 dic 2026, noche:
  // «no estoy viendo nada en local»).
  useEffect(() => {
    if (!isDevAuth || !portal) return;
    const registro = lsRead(portal);
    if (registro.bitacora_available_at || registro.bitacora_completed || !registro.l3_recommendation?.step3) return;
    const enTresDias = new Date(Date.now() + 72 * 36e5).toISOString();
    lsPatch(portal, { bitacora_available_at: enTresDias });
    setBitacoraAvailableAt(enTresDias);
  }, [isDevAuth, portal]);
  const [bitacoraAvailabilityTick, setBitacoraAvailabilityTick] = useState(() => Date.now());
  const [bitacoraCompleted, setBitacoraCompleted]     = useState(() => !!lsRead(portal).bitacora_completed);
  // Las vecinas se abren solo cuando la persona toca «Ver las otras formas»
  // (Carlos, 30 nov 2026: «que se revelen y que estén habilitadas cuando y
  // solo si el usuario hace clic en Ver las otras formas. De lo contrario, no
  // va a poder ver las sutilezas como el cambio del copy»). Queda escrito en
  // el registro de la forma (vecinas_abiertas) y la galería lo lee de frente.
  const mientrasTanto = !bitacoraCompleted && (bitacoraConsented || Boolean(souvenirDeliveredAt));
  const abrirLasVecinas = () => {
    if (lsRead(portal).vecinas_abiertas) return;
    lsPatch(portal, { vecinas_abiertas: true });
    avisarRegistroDeLaForma();
  };
  // Fase 2 del regreso (3 nov 2026): la fila del aviso abre dos vías —con mi
  // correo (sesión, sin pedir dirección) o por WhatsApp (número, sin cuenta)—.
  // null = fila cerrada; 'elegir' = las dos vías; 'whatsapp' = pide el número.
  const [avisoPaso, setAvisoPaso]                     = useState(null);
  // Video corto de despedida — panel embebido (no pantalla completa) que
  // aparece en cuanto el recorrido se da por concluido, sin depender de si
  // dio o no su WhatsApp (Carlos, 2026-08-27: debe verse "aceptado o
  // declinado" por igual). L1/L2/L3 de este miniverso ya se contestaron sin
  // haberlo visto, así que no contamina la intuición de Fase 1. Ver
  // RESONANCE_FAREWELL_VIDEO_ENABLED en transmediaConstants.jsx.
  const [farewellVideoSeen, setFarewellVideoSeen]     = useState(() => !!lsRead(portal).farewell_video_seen);
  // El stack del clímax espera al video sólo cuando hay video que esperar. Con
  // la bandera apagada —producción, hasta que existan las nueve piezas— todo
  // se muestra como siempre, sin animación ni scroll.
  const stackClimaxRef = useRef(null);
  const revelarStack = !RESONANCE_FAREWELL_VIDEO_ENABLED || farewellVideoSeen;
  // Sólo hay cascada si el stack apareció DESPUÉS del video. Quien vuelve a
  // abrir la vitrina con el video ya visto lo encuentra puesto, sin repetirla.
  const [huboCascada, setHuboCascada] = useState(false);
  const [phoneInput, setPhoneInput]                   = useState('');
  // Después de responder En escena, la Memoria sustituye al Dashboard. Si la
  // ventana de 72 h ya venció, cualquier entrada abre directamente En escena,
  // incluso cuando la persona volvió por su cuenta.
  // Quien hizo el recorrido en la tarjeta ya vio En el foco allá: al abrir el
  // método desde la ficha no vuelve al tablero, llega al libreto, que lo deja
  // listo para su regreso (Carlos, 14 nov 2026). Desde el 15 nov 2026 también
  // en teléfono (Carlos: «sigo viendo pasajes de la vieja arquitectura […] ya
  // no debe abrir el dashboard sino la memoria»).
  const abreEnElLibreto = () => {
    const s = lsRead(portal);
    return !!s.bitacora_completed || (!soloEnElFoco && !!s.ficha_revelada && !!s.recorrido_en_tarjeta);
  };
  const [holograficoOpen, setHolograficoOpen]         = useState(() => startInHolografico || abreEnElLibreto());
  const [holograficoPoster, setHolograficoPoster]     = useState(portal);
  // En el teléfono, el póster de atrás espera al brillo del lazo mientras la
  // constelación se arma (Carlos, 3 dic 2026); lo avisa el cuaderno.
  // Si la ventana abre directo en el cuaderno, en el teléfono empieza sin él.
  const [posterDelCuadernoALaVista, setPosterDelCuadernoALaVista] = useState(() => !(
    (startInHolografico || abreEnElLibreto())
    && typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(max-width: 1023px)').matches
  ));
  useEffect(() => { if (!holograficoOpen) setPosterDelCuadernoALaVista(true); }, [holograficoOpen]);
  // Por si el cuaderno no llega a avisar: a los 5 s el póster vuelve.
  useEffect(() => {
    if (posterDelCuadernoALaVista) return undefined;
    const reloj = window.setTimeout(() => setPosterDelCuadernoALaVista(true), 5000);
    return () => window.clearTimeout(reloj);
  }, [posterDelCuadernoALaVista]);
  // La huella (D-34): se abre al terminar En escena, y desde la Memoria
  // cuando la persona quiera volver a verla, corregirla o retirarla (D-38).
  const [huellaOpen, setHuellaOpen]                   = useState(false);
  // La última pregunta del gato (D-45, diseño aprobado el 22 oct 2026): desde
  // la Memoria, la persona abre al gato con lo que dejó, elige con qué palabra
  // de la obra lo diría y se va al acto final con eso. `ultimaPregunta` lleva
  // el texto y de dónde salió; `ultimaPreguntaVista` apaga el latido del
  // emblema y de la puerta una vez que la abrió.
  const [ultimaPregunta, setUltimaPregunta]           = useState(null);
  const [terminoElegido, setTerminoElegido]           = useState(null);
  const [momento, setMomento]                         = useState(0);
  const [ultimaPreguntaVista, setUltimaPreguntaVista] = useState(() => Boolean(lsRead(portal).ultima_pregunta_abierta));
  const ultimaPreguntaOpen = Boolean(ultimaPregunta);
  // En el foco dentro de la tarjeta de la galería, con quien la lleva a la Memoria.
  const enLaTarjeta = soloEnElFoco && typeof onIrALaMemoria === 'function';
  // La caja de «Entre bambalinas» dentro de la ficha (la única que trae
  // «Volver al miniverso»): un solo botón, que voltea el bloque y devuelve la
  // ficha (Carlos, 10 dic 2026: «simplemente en volver al miniverso… Para que
  // solo se voltee la tarjeta y listo»). Sin «Hilar mi memoria»: el mismo
  // aviso se repetiría en las nueve formas, y en el iPhone ese botón tumbó la
  // app instalada.
  const cajaDeLaFicha = soloEnElFoco && typeof onVolverAlMiniverso === 'function';
  // En la tarjeta, la pausa se hace una vez por forma (Carlos, 9 dic 2026: «el
  // botón de hacer una pausa debería de pasar a un estado de desuso»). Quien
  // vuelve al dorso por la flecha del cuaderno lo encuentra apagado; si no la
  // hizo, sigue encendido para abrir las vecinas.
  const pausaHecha = enLaTarjeta && typeof onHacerUnaPausa === 'function' && Boolean(lsRead(portal).vecinas_abiertas);
  // Quien llega al portal con el método ya abierto (viene de contestar en su
  // tarjeta, o vuelve el día del regreso) lo encuentra puesto, sin fundido: con
  // el fundido la ficha se alcanzaba a ver debajo (Carlos, 15 nov 2026).
  const [sinFundidoAlLlegar] = useState(() => {
    try { return window.history.state?.usr?.portalLaunchSource === 'primera-intuicion'; } catch { return false; }
  });
  const activeBloom = holograficoOpen ? (PORTAL_BLOOM[holograficoPoster] ?? PORTAL_BLOOM.obra) : bloom;
  const [bitacoraOpen, setBitacoraOpen]               = useState(() => {
    const stored = lsRead(portal);
    const available = stored.bitacora_available_at
      ? new Date(stored.bitacora_available_at).getTime() <= Date.now()
      : false;
    return !stored.bitacora_completed && (startInBitacora || available);
  });
  // El recordatorio opcional de la pregunta (D-50, 23 sep 2026) se retiró el
  // 28 oct 2026 para todos (Carlos: «ya sobra esa gentileza»). Vuelve el 28 nov
  // 2026 solo para quien regresa por su cuenta, desde el sitio: quien llega por
  // el WhatsApp ya leyó la pregunta en el mensaje (nota del 22 oct a D-50:
  // «quien vuelve sin aviso conserva la puerta»). Carlos: «si yo abro esto 3
  // días después o 5 días después… a lo mejor ya ni me acuerdo». Las tarjetas
  // descargadas no la traen y pueden ser varias. Opcional y registrado.
  const ofreceRecordatorio = !startInBitacora;
  const [preguntasDeEntrada, setPreguntasDeEntrada]   = useState(null); // null = sin cargar
  const [recordatorioVisto, setRecordatorioVisto]     = useState(null); // null = no ofrecido
  const [recordatorioAt, setRecordatorioAt]           = useState(null);
  const primerPaso = ofreceRecordatorio && recordatorioVisto === null ? 'recordatorio' : 'p1';
  const [bitacoraStep, setBitacoraStep]               = useState(() => (ofreceRecordatorio ? 'recordatorio' : 'p1'));
  // La pregunta de cada forma la manda el servidor (GET /preguntas-madre, que
  // sigue en pie desde D-50). Si no llega, no se ofrece nada y se entra a la
  // primera pregunta, como hasta hoy.
  useEffect(() => {
    if (!open || !bitacoraOpen || bitacoraStep !== 'recordatorio' || preguntasDeEntrada !== null) return undefined;
    let vigente = true;
    const formas = bitacoraVentana?.length ? [...new Set([...bitacoraVentana, portal])] : [portal];
    (async () => {
      try {
        const anon = ensureAnonId();
        const res = await fetch(`${OBRA_API_URL}/api/bitacora/preguntas-madre?miniversos=${encodeURIComponent(formas.filter(Boolean).join(','))}${anon ? `&anon_id=${encodeURIComponent(anon)}` : ''}`);
        const data = await res.json();
        if (vigente) setPreguntasDeEntrada(res.ok && Array.isArray(data?.preguntas) ? data.preguntas : []);
      } catch {
        if (vigente) setPreguntasDeEntrada([]);
      }
    })();
    return () => { vigente = false; };
  }, [open, bitacoraOpen, bitacoraStep, preguntasDeEntrada, bitacoraVentana, portal]);
  useEffect(() => {
    if (bitacoraStep === 'recordatorio' && preguntasDeEntrada?.length === 0) setBitacoraStep('p1');
  }, [bitacoraStep, preguntasDeEntrada]);
  const [bitacoraP1, setBitacoraP1]                   = useState('');
  const [bitacoraAfirmativa, setBitacoraAfirmativa]   = useState(null);
  const [bitacoraP2, setBitacoraP2]                   = useState('');
  const [bitacoraP3, setBitacoraP3]                   = useState('');
  const [bitacoraSubmitting, setBitacoraSubmitting]   = useState(false);
  // La burbuja del gato se transforma en el campo de escritura (Carlos, 18 sep
  // 2026): mientras no se escribe, sostiene la pregunta; al tocarla, la pregunta
  // sube al lugar del preludio y el cuerpo se vuelve textarea. Así no hay un
  // formulario debajo de una ilustración: hay alguien preguntando.
  // 28 oct 2026: el regreso acaba de terminar en esta misma visita. Con eso la
  // Memoria abre el bloque sola y el gato no repite lo que se acaba de decir
  // (Carlos: «está raro regresar a la constelación después de contestar todo y
  // que tenga que volver a leerlo»). Se olvida al cerrar la tarjeta: quien
  // vuelve otro día sí recibe el recuento completo.
  const [regresoRecien, setRegresoRecien] = useState(false);
  useEffect(() => { if (!open) setRegresoRecien(false); }, [open]);
  // «Empezar otra forma», al fondo del pozo (Carlos, 28 nov 2026): la cabina
  // se retira y queda el cuaderno, con las esferas para elegir la siguiente.

  // En móvil el modal se dibuja anclado a la pantalla, no dentro de la tarjeta.
  // La tarjeta que lo hospeda no tiene tope de alto ahí —su `max-h` sólo aplica
  // en escritorio—, así que su altura la decide el contenido que hay detrás: por
  // eso unas vistas cabían y otras se cortaban, como la Memoria holográfica.
  // Tiene que ser un portal y no un `position: fixed` a secas, porque el
  // contenedor de la vitrina lleva un `transform`, y un transform convierte a
  // cualquier hijo fijo en relativo a él.
  const [enPantallaChica, setEnPantallaChica] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(max-width: 1023px)').matches;
  });
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const query = window.matchMedia('(max-width: 1023px)');
    const alCambiar = (e) => setEnPantallaChica(e.matches);
    query.addEventListener('change', alCambiar);
    return () => query.removeEventListener('change', alCambiar);
  }, []);
  const [encuadreDelPozo, setEncuadreDelPozo] = useState('vertical');
  useEffect(() => {
    if (!open || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const horizontal = window.matchMedia(POZO_HORIZONTAL);
    const bajo = window.matchMedia(TELEFONO_BAJO);
    const actualizar = () => setEncuadreDelPozo(horizontal.matches ? 'horizontal' : bajo.matches ? 'compacto' : 'vertical');
    actualizar();
    horizontal.addEventListener('change', actualizar);
    bajo.addEventListener('change', actualizar);
    return () => {
      horizontal.removeEventListener('change', actualizar);
      bajo.removeEventListener('change', actualizar);
    };
  }, [open]);
  const neoEnTelefono = encuadreDelPozo === 'compacto' ? NEO_DEL_POZO_EN_TELEFONO_BAJO : NEO_DEL_POZO_EN_TELEFONO;
  const fondoDelPozo = encuadreDelPozo === 'horizontal' ? NEO_DEL_POZO_HORIZONTAL
    : enPantallaChica ? neoEnTelefono : GATO_DEL_POZO_URL;

  // Con el modal anclado a la pantalla, el fondo no debe seguir desplazándose
  // detrás: en un teléfono eso se siente como si la página se escapara.
  useEffect(() => {
    // En la tarjeta de la galería (`soloEnElFoco`) no hay modal anclado: En el
    // foco vive dentro de la página. Con este candado puesto, en ventanas de
    // menos de 1024 la página dejaba de desplazarse en cuanto la tarjeta
    // enseñaba En el foco (Carlos, 15 nov 2026: «de pronto detecta la vitrina y
    // ya no me detecta el sitio y me atoro»).
    if (!open || !enPantallaChica || soloEnElFoco || typeof document === 'undefined') return undefined;
    const previo = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previo; };
  }, [open, enPantallaChica, soloEnElFoco]);

  const bitacoraAvailable = bitacoraAvailableAt
    ? new Date(bitacoraAvailableAt).getTime() <= bitacoraAvailabilityTick
    : false;

  useEffect(() => {
    if (!open || !bitacoraAvailableAt) return undefined;
    const remaining = new Date(bitacoraAvailableAt).getTime() - Date.now();
    if (remaining <= 0) {
      setBitacoraAvailabilityTick(Date.now());
      return undefined;
    }
    const timeoutId = window.setTimeout(
      () => setBitacoraAvailabilityTick(Date.now()),
      Math.min(remaining + 100, 2_147_000_000),
    );
    return () => window.clearTimeout(timeoutId);
  }, [open, bitacoraAvailableAt]);

  const [bitacoraP2Question, setBitacoraP2Question]         = useState(null);
  const [bitacoraP3Question, setBitacoraP3Question]         = useState(null);
  const [bitacoraQuestionLoading, setBitacoraQuestionLoading] = useState(false);
  // Los dos nombres que propone el gato, pedidos mientras se contesta el
  // permiso: así, al terminar, ya están (Carlos, 27 nov 2026).
  // Forma por forma (Carlos, 27 nov 2026: «si fuera un usuario… esperaría que
  // me dijera: de todo lo que has dicho yo detecto esto y también esto otro»):
  // en un regreso con varias formas, el gato propone el nombre de cada una, de
  // la más antigua a la más reciente, que es la que lleva a La Réplica.
  const [propuestas, setPropuestas] = useState({});
  const [ordenDePalabras, setOrdenDePalabras] = useState([]);
  const [turnoDePalabra, setTurnoDePalabra] = useState(0);
  const [elegidasEnEsteRegreso, setElegidasEnEsteRegreso] = useState([]);
  // El cursor que parpadea en el globo mientras no se ha tocado el campo.
  const [campoEnfocado, setCampoEnfocado] = useState(false);
  const propuestaPedida = useRef(false);
  // Cuando la palabra se pide desde el fondo del pozo (quien llegó ahí sin
  // elegirla): al elegirla, baja el telón al acto final con esta carga.
  const armarCargaDesdeElPozo = useRef(null);
  const [palabraDesdeElPozo, setPalabraDesdeElPozo] = useState(false);
  const pasarAlActoFinalRef = useRef(null);


  // La primera pregunta nombra la forma cuando la ventana es de una sola
  // (Carlos, 22 oct 2026: «esta experiencia» no decía de qué volvía).
  const formasDeLaVentana = bitacoraVentana?.length ? [...new Set([...bitacoraVentana, portal])] : [portal];
  const nombreDeLaForma = formasDeLaVentana.length === 1 ? getResonanceDramaturgy(formasDeLaVentana[0]).form : null;
  // Llega con el tiempo que pasó entre bambalinas (Carlos, 28 oct 2026: la
  // pregunta sola «se ve muy fría… no me refiero a lo estético, sino a la
  // resonancia de la pregunta»). Es plantilla, no modelo: la primera pregunta
  // del regreso es la del instrumento y debe ser la misma para todos.
  const lapso = lapsoEntreBambalinas(lsRead(portal));
  const preguntaP1 = nombreDeLaForma
    ? `${lapso}, ¿hay algo de ${nombreDeLaForma} que haya regresado por su cuenta?`
    : `${lapso}, ¿hay algo de lo que viviste en la obra que haya regresado por su cuenta?`;
  // Lo que de verdad se vio en la segunda y la tercera: la del modelo o, si
  // falló, la de respaldo. Lo mismo se muestra y se guarda en el servidor
  // (Carlos, 16 dic 2026, provisional), y la primera tal como estaba al
  // contestarla.
  const preguntaP2Vista = bitacoraP2Question || 'Si volvió, ¿dónde te encontró?';
  const preguntaP3Vista = bitacoraP3Question || '¿Hay algo que ahora veas de otra manera?';
  const preguntaP1VistaRef = useRef(null);

  // En móvil, la segunda y la tercera pregunta se contestan en la misma
  // burbuja, sin paso de «Responder» (Carlos, 28 oct 2026).
  const bitacoraEscribiendo = bitacoraStep === 'p2' || bitacoraStep === 'p3';

  // Una sola fuente para la pregunta en curso: la cabina (móvil) y la columna
  // de escritorio deben decir exactamente lo mismo.
  // Elegir la palabra en la cabina, un nombre a la vez (Carlos, 27 nov 2026):
  // el gato pregunta por el primero, luego por el segundo y, si ninguno se
  // acerca, se enciende la pantallita del mueble con las demás.
  const formaEnTurno = ordenDePalabras[turnoDePalabra] ?? portal;
  const variasFormas = ordenDePalabras.length > 1;
  // Las formas que llegaron juntas a este regreso, de la más antigua a la más
  // reciente (esta): bajan a un solo pozo y dejan una sola réplica (D-45, nota
  // del 14 dic 2026).
  const grupoDelRegreso = variasFormas && ordenDePalabras[ordenDePalabras.length - 1] === portal ? ordenDePalabras : null;
  const nombreEnTurno = getResonanceDramaturgy(formaEnTurno).form;
  const propuestaDelGato = propuestas[formaEnTurno] ?? null;
  const terminosDelGato = propuestaDelGato?.terminos ?? [];
  const esperandoPropuesta = bitacoraStep.startsWith('palabra') && !propuestaDelGato;
  // Cómo abre el gato cada nombre. Con varias formas dice de cuál habla; si
  // propone una palabra que la persona ya eligió para otra forma, lo nota
  // («también»): solo repite lo que ella acaba de elegir, no infiere nada.
  const repiteNombre = terminosDelGato[0] && elegidasEnEsteRegreso.includes(terminosDelGato[0]);
  const abreElNombre = !variasFormas
    ? 'Lo que dijiste todavía no tiene nombre. ¿Se parece a '
    : turnoDePalabra === 0
      ? `Lo que dijiste todavía no tiene nombre. En ${nombreEnTurno}, ¿se parece a `
      : repiteNombre
        ? `En ${nombreEnTurno} también, ¿se parece a `
        : `Y en ${nombreEnTurno}, ¿se parece a `;
  const preguntaPorTodas = !variasFormas
    ? (terminosDelGato.length ? 'Entonces, ¿cuál se acerca más?' : 'Lo que dijiste todavía no tiene nombre. ¿Cuál de estas se acerca más?')
    : terminosDelGato.length
      ? `Entonces, en ${nombreEnTurno}, ¿cuál se acerca más?`
      : turnoDePalabra === 0
        ? `Lo que dijiste todavía no tiene nombre. En ${nombreEnTurno}, ¿cuál de estas se acerca más?`
        : `Y en ${nombreEnTurno}, ¿cuál de estas se acerca más?`;
  // La puerta (D-50): la pregunta que la persona contestó en cada forma; solo si
  // no la hay, la pregunta madre (lo decide el servidor, D-67).
  const variasPreguntas = (preguntasDeEntrada?.length ?? 0) > 1;
  const preguntaDelPaso =
    bitacoraStep === 'recordatorio'
      ? (variasPreguntas ? '¿Quieres volver a leer las preguntas?' : '¿Quieres volver a leer la pregunta?')
      : bitacoraStep === 'recordatorio-pregunta'
      ? (variasPreguntas ? 'Con estas preguntas entraste.' : `Con esta pregunta entraste a ${nombreDeLaForma ?? getResonanceDramaturgy(portal).form}.`)
      : bitacoraStep === 'palabra-1'
      ? `${abreElNombre}${terminosDelGato[0] ?? '…'}?`
      : bitacoraStep === 'palabra-2'
      ? `¿Y a ${terminosDelGato[1] ?? '…'}?`
      : bitacoraStep === 'palabras'
      ? preguntaPorTodas
      : bitacoraStep === 'compartir'
      ? 'Lo que escribiste puede acompañar a alguien que se lo esté preguntando. ¿Dejas que lo encuentre, sin tu nombre?'
      : bitacoraStep === 'p1'
      ? preguntaP1
      : bitacoraStep === 'p2'
        ? (bitacoraQuestionLoading ? '…' : preguntaP2Vista)
        : (bitacoraQuestionLoading ? '…' : preguntaP3Vista);

  // En escritorio la cabina conserva la voz y la columna izquierda recibe la
  // respuesta. Estas líneas sacan la orientación del placeholder para que no
  // desaparezca en cuanto la persona empieza a escribir.
  const instruccionDelPaso =
    bitacoraStep === 'p1'
      ? 'Puede ser un recuerdo, una frase, una imagen… o nada.'
      : bitacoraStep === 'p2'
      ? 'Puede ser un lugar, una persona o lo que estabas haciendo.'
      : bitacoraStep === 'p3'
        ? 'También puede ser que nada haya cambiado.'
        : bitacoraStep === 'compartir'
          ? ''
          : bitacoraStep === 'palabras'
            ? 'Tócala en la pantalla.'
            : null;
  // En el globo, el nombre propuesto se distingue del resto de la frase.
  const preguntaEnElGlobo = esperandoPropuesta
    ? 'El gato está buscando un nombre…'
    : bitacoraStep === 'palabra-1'
      ? <>{abreElNombre}<em className="cabina-bubble__palabra">{terminosDelGato[0]}</em>?</>
      : bitacoraStep === 'palabra-2'
        ? <>¿Y a <em className="cabina-bubble__palabra">{terminosDelGato[1]}</em>?</>
        : preguntaDelPaso;

  // Un solo estilo en toda la cabina del regreso (Carlos, 28 oct 2026: «dos
  // botones para avanzar para algo tan simple… ya tenemos el otro estilo de
  // letras negras y grises que sirven de hint. No mezclemos»): la burbuja gris
  // pregunta y orienta; el avance es el botoncito oscuro dentro de ella; lo que
  // se declina es el texto gris bajo el gato. Los botones dorados quedan para
  // escoger la palabra, cuando eso viva en la cabina.
  const etiquetaDeAvance =
    bitacoraStep === 'recordatorio' ? (variasPreguntas ? 'Ver las preguntas' : 'Ver la pregunta')
      : bitacoraStep === 'recordatorio-pregunta' ? 'Seguir'
      : bitacoraStep === 'p1' ? 'Sí, algo regresó'
      : bitacoraStep === 'p2' ? 'Continuar'
        : bitacoraStep === 'p3' ? 'Terminar'
          : bitacoraStep.startsWith('palabra') ? 'Sí, eso'
          : 'Que lo encuentre';
  const etiquetaDeSalida =
    bitacoraStep === 'recordatorio' ? (variasPreguntas ? 'Seguir sin verlas' : 'Seguir sin verla')
      : bitacoraStep === 'p1' ? 'No, por ahora'
      : bitacoraStep === 'p2' ? 'Prefiero no contarlo'
        // «Esta vez no» (Carlos, 27 nov 2026): cabe en un renglón y deja abierto
        // que en otros tres días sí. Antes: «Nada de esto se movió esta vez».
        : bitacoraStep === 'p3' ? 'Esta vez no'
          : bitacoraStep === 'palabra-1' ? 'No se parece'
          : bitacoraStep === 'palabra-2' ? 'Tampoco'
          : bitacoraStep === 'palabras' ? 'Ninguna'
          : 'Prefiero que no';

  // Verifica Supabase solo si localStorage no tiene l1 (respuestas pre-deploy)
  useEffect(() => {
    if (!open || !checking) return;
    // En la vista previa DEV, localStorage es la fuente de verdad. Así un
    // reinicio visual no vuelve a hidratar respuestas históricas de Supabase.
    if (isDevAuth) {
      setChecking(false);
      return;
    }
    let cancelled = false;
    const verify = async () => {
      try {
        // Pasa por el backend, no directo a Supabase (auditoría del 23 sep
        // 2026): la tabla permitía leer las filas de todas las personas con la
        // llave pública del navegador, nombre y correo incluidos. Ahora el
        // filtro por anon_id lo impone el servidor, no el cliente.
        const respuestasPropias = await fetch(
          `${OBRA_API_URL}/api/resonance/vitrana-propias?anon_id=${encodeURIComponent(ensureAnonId())}&portal=${encodeURIComponent(portal ?? '')}`
        );
        const data = respuestasPropias.ok ? (await respuestasPropias.json()).rows : null;
        if (cancelled) return;
        if (data?.length) {
          const l1Row = data.find((r) => r.level === 1);
          const l2Row = data.find((r) => r.level === 2);
          if (l1Row) {
            const acknowledgment = buildL1Acknowledgment(portal, l1Row.respuesta);
            lsPatch(portal, { l1: Date.now(), l1_answer: l1Row.respuesta ?? null, l1_acknowledgment: acknowledgment });
            setL1Acknowledgment(acknowledgment);
            setL1Done(true);
          }
          if (l2Row) {
            const acknowledgment = buildL2Acknowledgment(portal, l2Row.respuesta);
            lsPatch(portal, { l2_option: l2Row.respuesta, l2_acknowledgment: acknowledgment, l2_ts: Date.now() });
            setL2Selection(l2Row.respuesta);
            setL2Acknowledgment(acknowledgment);
            setL1ChipDone(true);
          }
        }
      } catch (_) {}
      if (!cancelled) setChecking(false);
    };
    verify();
    return () => { cancelled = true; };
  }, [open, checking, portal, isDevAuth]);

  useEffect(() => {
    if (!open) return;
    // Solo cuando la ventana vive dentro de la página. En el teléfono, desde el
    // vestíbulo, va al final del <body> (createPortal, abajo): llevarla a la
    // vista bajaba la página entera hasta el pie sin que se notara, y al
    // cerrar el cuaderno la persona quedaba ahí, sin las nueve formas
    // (Carlos, 8 dic 2026: «cuando regreso a la pantalla ya no veo las otras
    // formas»).
    const padre = modalRef.current?.parentElement;
    if (padre && padre !== document.body && padre.parentElement !== document.body) {
      padre.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
    if (user) {
      const name  = user.user_metadata?.full_name ?? user.user_metadata?.name ?? '';
      const email = user.email ?? '';
      setFormData((prev) => ({
        ...prev,
        nombre: prev.nombre || name,
        email:  prev.email  || email,
      }));
    }
  }, [open, user]);

  const handleChange = (e) =>
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  /* Nivel 1 — formulario */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const acknowledgment = await enviarPrimeraIntuicion({
      portal,
      question,
      nombre: formData.nombre,
      email: formData.email,
      respuesta: formData.respuesta,
      userId: user?.id ?? null,
      isDevAuth,
      // En el formulario del portal el texto del aviso se lee entero junto a la casilla.
      superficie: 'portal',
      avisoCompletoALaVista: true,
    });
    setL1Acknowledgment(acknowledgment);
    fireConfetti();
    setL1Done(true);
    setDashboardActiveLevel(1);
    setCalibrationQuestionOpen(false);
    setSubmitting(false);
  };

  const selectDashboardLevel = (levelNum) => {
    setDashboardActiveLevel(levelNum);
    lsPatch(portal, { dashboard_active_level: levelNum });
  };

  const handleOpenCalibrationQuestion = () => {
    setCalibrationQuestionOpen(true);
    lsPatch(portal, { l2_calibration_open: true, dashboard_active_level: 2 });
  };

  /* Experiencia narrativa — abre la experiencia y cierra el modal */
  const handleOpenNarrativeExperience = () => {
    marcarEscenaAbierta(portal);
    setL2NarrativeOpened(true);
    setCalibrationQuestionOpen(false);
    onClose?.();
    onOpenNarrative?.();
  };

  /* Nivel 2 — turno de conversación con IA
     `context` solo se envía en el primer turno (auto-arranque): fragment_id/plano/
     initiator del párrafo leído en voz alta dentro del artefacto (Marcador
     Inteligente, Literatura) — ver resonance.js /l2-turn, se guardan una sola vez. */
  const callL2Turn = useCallback(async (respuesta = null, silent = false, context = null) => {
    setConvLoading(true);
    setConvError(false);
    lsPatch(portal, { l2_conv_error: false });
    if (isDevAuth) {
      if (silent || (respuesta != null && convTurn >= 2)) {
        const cierreDev = silent ? null : '¿Hay algo que te hubiera gustado que te preguntara y no te pregunté?';
        lsPatch(portal, { l2_conv_done: true, l2_current_question: null, l2_current_turn: null, l2_conv_error: false, l2_closing_question: cierreDev });
        setL2ConvDone(true);
        setConvCierre(cierreDev);
        setConvQuestion(null);
      } else {
        const nextTurn = respuesta == null ? 1 : convTurn + 1;
        const devQuestions = [
          '¿Qué cambió en tu primera impresión después de atravesar la experiencia?',
          '¿Qué imagen, sensación o pregunta sigue contigo ahora?',
        ];
        const nextQuestion = devQuestions[Math.min(nextTurn - 1, devQuestions.length - 1)];
        lsPatch(portal, { l2_current_question: nextQuestion, l2_current_turn: nextTurn, l2_conv_error: false });
        setConvQuestion(nextQuestion);
        setConvTurn(nextTurn);
        setConvAnswer('');
      }
      setConvLoading(false);
      onL2QuestionReady?.();
      return;
    }
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(`${OBRA_API_URL}/api/resonance/l2-turn`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          anon_id: ensureAnonId(),
          miniverso_id: portal,
          ...(user?.id ? { user_id: user.id } : {}),
          ...(respuesta != null ? { respuesta } : {}),
          ...(silent ? { silent: true } : {}),
          ...(context?.fragment_id ? { fragment_id: context.fragment_id } : {}),
          ...(context?.plano ? { plano: context.plano } : {}),
          ...(context?.initiator ? { initiator: context.initiator } : {}),
        }),
        signal: controller.signal,
      });
      if (!res.ok) {
        console.error('[ResonanceModal] l2-turn HTTP error:', res.status);
        setConvError(true);
        lsPatch(portal, { l2_conv_error: true });
        setConvLoading(false);
        clearTimeout(timeoutId);
        onL2QuestionReady?.();
        return;
      }
      const data = await res.json();
      if (data.done) {
        const cierre = typeof data.question === 'string' && data.question.trim() ? data.question.trim() : null;
        lsPatch(portal, { l2_conv_done: true, l2_current_question: null, l2_current_turn: null, l2_conv_error: false, l2_closing_question: cierre });
        setL2ConvDone(true);
        setConvCierre(cierre);
        setConvQuestion(null);
      } else {
        lsPatch(portal, { l2_current_question: data.question, l2_current_turn: data.turn, l2_conv_error: false });
        setConvQuestion(data.question);
        setConvTurn(data.turn ?? 1);
        setConvAnswer('');
      }
    } catch (err) {
      const isTimeout = err.name === 'AbortError';
      console.error('[ResonanceModal] l2-turn error:', isTimeout ? 'timeout (8s)' : err);
      setConvError(true);
      lsPatch(portal, { l2_conv_error: true });
    } finally {
      clearTimeout(timeoutId);
      setConvLoading(false);
      onL2QuestionReady?.();
    }
  }, [portal, onL2QuestionReady, isDevAuth, convTurn]);

  // Al abrir, se relee el sello: el modal queda montado mientras la escena
  // ocurre en otra ventana, y al volver tiene que saber si hubo gesto o no.
  useEffect(() => {
    if (!open) return;
    const s = lsRead(portal);
    setSellado(!!s.experience_ts);
    setEscenaTerminada(!!s.l2_escena_terminada);
    if (s.l2_narrative_opened) setL2NarrativeOpened(true);
    if (s.l2_conv_done) { setL2ConvDone(true); setConvQuestion(null); }
    setConvCierre(s.l2_conv_done ? s.l2_closing_question ?? null : null);
    if ([1, 2, 3].includes(s.dashboard_active_level)) setDashboardActiveLevel(s.dashboard_active_level);
    // Lo que pudo ocurrir en la tarjeta de la galería mientras esta ventana
    // estaba montada y cerrada: En el foco se vive allá (14 nov 2026).
    if (s.l3_recommendation?.step3) setL3Rec(s.l3_recommendation);
    if (s.farewell_video_seen) setFarewellVideoSeen(true);
    if (s.bitacora_consented) setBitacoraConsented(true);
    if (s.bitacora_available_at) setBitacoraAvailableAt(s.bitacora_available_at);
    if (abreEnElLibreto() && !bitacoraOpen) { setHolograficoPoster(portal); setHolograficoOpen(true); }
  }, [open, portal]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-arranca la conversación cuando el modal abre después de completar la experiencia.
  // Si el artefacto dejó fragment_id/plano/initiator (Marcador Inteligente, Literatura),
  // el primer turno los lleva — es la única vez que se envían.
  useEffect(() => {
    if (!open) return;
    if (CONVERSACION_EN_EL_DISPOSITIVO.has(portal)) return;
    if (!l2NarrativeOpened || l2ConvDone || convQuestion !== null || convLoading || convError) return;
    const s = lsRead(portal);
    if (!s.experience_ts) return;
    const context = (s.l2_fragment_id || s.l2_plano || s.l2_initiator)
      ? { fragment_id: s.l2_fragment_id, plano: s.l2_plano, initiator: s.l2_initiator }
      : null;
    void callL2Turn(null, false, context);
  }, [open, l2NarrativeOpened, l2ConvDone, convQuestion, convLoading, convError, portal, callL2Turn]);

  /* Nivel 1 — chip de expectativa (pre-estímulo, inmediatamente después del eco) */
  const handleExpectativaSelect = async (option) => {
    if (l1ChipDone || l2Submitting) return;
    setL2Selection(option); // optimistic
    setL2Acknowledgment(buildL2Acknowledgment(portal, option));
    setL1ChipDone(true);
    setL2Submitting(true);
    setCalibrationQuestionOpen(false);
    setDashboardActiveLevel(2);
    await enviarExpectativa({ portal, option, isDevAuth, onEco: setL2Acknowledgment });
    setL2Submitting(false);
  };

  const handleClose = () => {
    setFormData({ nombre: '', email: '', respuesta: '' });
    onClose?.();
  };

  const handleDevResetJourney = () => {
    if (!import.meta.env.DEV) return;
    const confirmed = window.confirm(
      `¿Reiniciar desde cero el recorrido de ${portal}? Se borrará su progreso y el consentimiento de prueba guardados en este navegador.`,
    );
    if (!confirmed) return;
    try {
      localStorage.removeItem(lsKey(portal));
    } catch {}
    clearGlobalConsent();
    window.location.reload();
  };

  // Salta L1 + dispositivo narrativo + L2 y aterriza al inicio de L3,
  // antes del consentimiento, solo con localStorage (nada de Supabase). La escalera
  // l1Done/l2Done/l3Done de readResonanceProgress() en bitacoraShared.js
  // hace que con l2_conv_done baste para dar las tres primeras etapas por
  // completas. Limpiamos el consentimiento global para que el atajo sirva
  // también para revisar el clímax y su promesa narrativa.
  const handleDevSkipToL3 = () => {
    if (!import.meta.env.DEV) return;
    lsPatch(portal, {
      l1: Date.now(),
      l2_narrative_opened: true,
      l2_conv_done: true,
      bitacora_consented: undefined,
      bitacora_available_at: undefined,
      bitacora_completed: undefined,
      farewell_video_seen: undefined,
      farewell_video_seen_at: undefined,
      souvenir_delivered_at: undefined,
    });
    clearGlobalConsent();
    window.location.reload();
  };

  // El boleto testifica hacia dónde sigue el recorrido, no de dónde viene —
  // por eso usa el miniverso RECOMENDADO (l3Rec.recommended_format_id), no el
  // portal actual. Sin el recomendado resuelto, cae al actual como último
  // recurso en vez de romper la descarga.
  const recommendedSouvenirPortal =
    FORMAT_ID_TO_PORTAL[l3Rec?.recommended_format_id] ?? portal;

  // El recordatorio nuevo (Carlos, 2 dic 2026, noche): si otra forma movió la
  // fecha del regreso después del último recordatorio, se ofrece uno nuevo.
  // Para los recordatorios de antes de guardar su fecha, se estima: a lo más
  // 72 h después de la descarga.
  const fechaVigenteDelRegreso = fechaDeLaVentana() ?? bitacoraAvailableAt;
  const fechaImpresaDelRecordatorio = leerRecordatorioImpreso()
    ?? (souvenirDeliveredAt ? new Date(new Date(souvenirDeliveredAt).getTime() + 72 * 36e5).toISOString() : null);
  const recordatorioViejo = Boolean(souvenirDeliveredAt && fechaImpresaDelRecordatorio && fechaVigenteDelRegreso
    && new Date(fechaVigenteDelRegreso).getTime() > new Date(fechaImpresaDelRecordatorio).getTime() + 6e4);
  // Mientras no salgan los WhatsApp, el recordatorio también para quien dejó
  // su número.
  const recordatorioParaTodos = !EL_WHATSAPP_YA_SALE || !bitacoraConsented;

  const handleDownloadSouvenir = useCallback(async () => {
    // Se puede volver a pedir (20 sep 2026). El candado de una sola descarga
    // dejaba sin recuerdo a quien perdiera el archivo, y este objeto va a
    // llevar la llave para volver a lo suyo. El stack del clímax conserva su
    // propio "ya lo tienes"; aquí no hay por qué negarlo.
    if (isSouvenirGenerating || !l3Rec?.step3) return;
    setIsSouvenirGenerating(true);
    try {
      // La fecha del regreso viaja con la imagen: el servidor la manda para
      // eso (D-35) y la tarjeta la imprime («La pregunta vuelve a partir
      // del…»), pero aquí no se le pasaba (Carlos, 2 dic 2026: «esa
      // indicación no viaja con la imagen»).
      // La fecha vigente de la persona (D-35), no la que guardó esta forma.
      const fechaDelRecordatorio = fechaDeLaVentana() ?? bitacoraAvailableAt ?? lsRead(portal).bitacora_available_at ?? null;
      const blob = await createMiniverseSouvenirBlob({
        portal: recommendedSouvenirPortal,
        step3: l3Rec.step3,
        backgroundUrl: PORTAL_POSTER[recommendedSouvenirPortal],
        regresoAt: fechaDelRecordatorio,
        // Detrás del ícono, las formas cuya pregunta vuelve en esa fecha: las
        // terminadas que esperan su regreso, la más reciente primero (la de
        // esta caja, casi siempre). Así el recordatorio nuevo no es igual al
        // anterior con otra fecha (Carlos, 2 dic 2026, noche).
        iconosDetras: (() => {
          const cuando = (v) => { const t = typeof v === 'number' ? v : new Date(v ?? 0).getTime(); return Number.isFinite(t) ? t : 0; };
          return CATALOG
            .map((f) => ({ key: f.key, progreso: readResonanceProgress(f.key) }))
            .filter(({ key, progreso }) => key !== recommendedSouvenirPortal && progreso.l3Done && !progreso.bitacoraDone)
            .map(({ key, progreso }) => ({
              key,
              t: Math.max(cuando(progreso.record.farewell_video_seen_at), cuando(progreso.record.experience_ts), cuando(progreso.record.l2_ts), cuando(progreso.record.l1)),
            }))
            .sort((a, b) => b.t - a.t)
            .slice(0, 2)
            .map(({ key }) => key);
        })(),
      });
      const filename = `boleto-miniverso-${recommendedSouvenirPortal}.png`;
      // iOS Safari: Web Share API saves directly al álbum de fotos
      const file = new File([blob], filename, { type: 'image/png' });
      if (typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
          guardarRecordatorioImpreso(fechaDelRecordatorio);
          const deliveredAt = new Date().toISOString();
          lsPatch(portal, { souvenir_delivered_at: deliveredAt });
          avisarRegistroDeLaForma();
          setSouvenirDeliveredAt(deliveredAt);
          return;
        } catch {}
      }
      downloadBlob(blob, filename);
      guardarRecordatorioImpreso(fechaDelRecordatorio);
      const deliveredAt = new Date().toISOString();
      lsPatch(portal, { souvenir_delivered_at: deliveredAt });
      avisarRegistroDeLaForma();
      setSouvenirDeliveredAt(deliveredAt);
    } catch (err) {
      console.error('[ResonanceModal] No se pudo generar el coleccionable:', err);
    } finally {
      setIsSouvenirGenerating(false);
    }
  }, [isSouvenirGenerating, souvenirDeliveredAt, l3Rec, portal, recommendedSouvenirPortal, bitacoraAvailableAt]);


  /* Bitácora — genera P2 o P3 dinámicamente según lo que ya respondió el usuario */
  const fetchNextBitacoraQuestion = useCallback(async (step, p1, p2 = null) => {
    setBitacoraQuestionLoading(true);
    if (isDevAuth) {
      // Ejemplos para la vista previa: sin modelo. Deben respetar las reglas que
      // el servidor le impone al modelo (sin «resonancia» ni «experiencia», sin
      // presuponer que algo permaneció o cambió); los anteriores no las
      // respetaban y confundieron la prueba del 28 oct 2026.
      const question = step === 'p2'
        ? '¿Recuerdas cuándo o en qué situación volvió?'
        : '¿Hay algo que ahora veas o sientas distinto?';
      if (step === 'p2') setBitacoraP2Question(question);
      else setBitacoraP3Question(question);
      setBitacoraQuestionLoading(false);
      return;
    }
    try {
      const res = await fetch(`${OBRA_API_URL}/api/bitacora/next-question`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step, p1_response: p1, ...(p2 ? { p2_response: p2 } : {}) }),
      });
      const data = await res.json();
      if (data.ok && data.question) {
        if (step === 'p2') setBitacoraP2Question(data.question);
        else setBitacoraP3Question(data.question);
      }
    } catch (_) {}
    setBitacoraQuestionLoading(false);
  }, [isDevAuth]);

  /* Bitácora — registra consentimiento */
  const handleBitacoraConsent = useCallback(async (canal, phoneNumber) => {
    const anonId = ensureAnonId();
    const bienvenidaAnonId = (() => { try { return localStorage.getItem('bienvenida_anon_id') || null; } catch { return null; } })();
    if (isDevAuth) {
      // Sin servidor, la fecha que pondría él (desde el 18 sep la ventana se
      // abre para todos a las 72 h), para que el ensayo enseñe el
      // temporizador; «[dev] simular regreso» la sigue abriendo de golpe.
      const enTresDias = lsRead(portal).bitacora_available_at ?? new Date(Date.now() + 72 * 36e5).toISOString();
      lsPatch(portal, { bitacora_consented: true, bitacora_available_at: enTresDias, bitacora_canal: canal });
      avisarRegistroDeLaForma();
      writeGlobalConsent();
      writeGlobalConsentCanal(canal);
      setBitacoraConsented(true);
      setBitacoraAvailableAt(enTresDias);
      return;
    }
    try {
      const res = await fetch(`${OBRA_API_URL}/api/bitacora/consent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          anon_id: anonId,
          miniverso_id: portal,
          canal,
          bienvenida_anon_id: bienvenidaAnonId,
          phone_number: phoneNumber ?? null,
          ...(user?.id ? { user_id: user.id } : {}),
        }),
      });
      const data = await res.json();
      if (data.ok) {
        lsPatch(portal, { bitacora_consented: true, bitacora_available_at: data.available_at, bitacora_canal: canal });
        avisarRegistroDeLaForma();
        writeGlobalConsent();
        writeGlobalConsentCanal(canal);
        setBitacoraConsented(true);
        setBitacoraAvailableAt(data.available_at);
      }
    } catch (_) {}
  }, [portal, isDevAuth, user?.id]);

  // «Con mi correo»: con sesión, un toque; sin sesión, se abre la pantalla de
  // entrar (código al correo, Google o Apple) y la intención queda guardada. No
  // se pide ni se guarda ninguna dirección: el aviso sale al correo de la cuenta.
  const handleAvisoPorCorreo = useCallback(() => {
    if (user?.id) {
      void handleBitacoraConsent('correo');
      return;
    }
    writePendingAvisoCanal('correo');
    onRequireLogin?.();
  }, [user?.id, handleBitacoraConsent, onRequireLogin]);

  // Cuando la sesión llega (en esta pestaña, o tras la recarga de Google/Apple),
  // se registra el aviso que quedó pendiente.
  useEffect(() => {
    if (!user?.id || bitacoraConsented) return;
    if (readPendingAvisoCanal() !== 'correo') return;
    clearPendingAvisoCanal();
    void handleBitacoraConsent('correo');
  }, [user?.id, bitacoraConsented, handleBitacoraConsent]);

  // Marca el video de despedida como visto — al arrancar la reproducción o
  // al saltarlo, cualquiera de los dos cuenta. Independiente de si dio o no
  // su WhatsApp: debe verse una sola vez sin importar esa decisión.
  const handleFarewellVideoSeen = useCallback(() => {
    lsPatch(portal, { farewell_video_seen: true, farewell_video_seen_at: new Date().toISOString() });
    setHuboCascada(true);
    setFarewellVideoSeen(true);
  }, [portal]);

  // Scroll automático, no chevron: lo que aparece llega donde están los ojos
  // (Carlos, bloque 6). Se espera a que la primera pieza haya entrado para no
  // perseguir un elemento que todavía se está animando.
  useEffect(() => {
    if (!huboCascada || !stackClimaxRef.current) return undefined;
    const id = window.setTimeout(() => {
      stackClimaxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 220);
    return () => window.clearTimeout(id);
  }, [huboCascada]);

  // Si el usuario está en la PWA instalada, suscribe push en silencio
  // en cuanto se completa el Nivel 3 (el momento en que aparece En el foco).
  useEffect(() => {
    const l3Done = Boolean(l3Rec?.step3) && !l3Rec?.error;
    if (isDevAuth || !l3Done || bitacoraConsented) return;
    const bienvenidaAnonId = (() => { try { return localStorage.getItem('bienvenida_anon_id') || null; } catch { return null; } })();
    autoSubscribeIfPWA({ anonId: ensureAnonId(), miniversoId: portal, bienvenidaAnonId });
  }, [l3Rec, bitacoraConsented, portal, autoSubscribeIfPWA, isDevAuth]);

  /* Bitácora — envía respuestas */
  const handleBitacoraSubmit = useCallback(async ({
    p1Response = bitacoraP1,
    p1Afirmativa = bitacoraAfirmativa,
  } = {}) => {
    setBitacoraSubmitting(true);
    const anonId = ensureAnonId();
    if (!isDevAuth) {
      try {
        await fetch(`${OBRA_API_URL}/api/bitacora/respond`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            anon_id:        anonId,
            // Bloque 7: la misma marca, leída ahora; contra baseline_at dice si
            // el paso por el Intermedio fue durante la retención.
            ...(readIntermedioVistoAt() ? { intermedio_visto_at: readIntermedioVistoAt() } : {}),
            // D-35: cuando se llega por el aviso (un enlace por persona), la
            // respuesta cubre toda la ventana y el servidor decide a qué formas
            // aplica. Sin ventana, sigue siendo por esta forma.
            ...(bitacoraVentana ? {} : { miniverso_id: portal }),
            ...(user?.id ? { user_id: user.id } : {}),
            // Fase 2: por dónde volvió. El enlace del aviso lo trae (via); dentro
            // del sitio es directo; desde un enlace sin via no se afirma nada.
            ...(bitacoraVia ? { canal_regreso: bitacoraVia } : startInBitacora ? {} : { canal_regreso: 'directo' }),
            // D-50: si se le ofreció la puerta, lo que eligió.
            ...(recordatorioVisto !== null
              ? { recordatorio_visto: recordatorioVisto, ...(recordatorioAt ? { recordatorio_at: recordatorioAt } : {}) }
              : {}),
            p1_response:    p1Response,
            p1_afirmativa:  p1Afirmativa,
            p2_response:    bitacoraP2 || null,
            p3_response:    bitacoraP3 || null,
            // El texto de las tres preguntas tal como se vieron (Carlos, 16 dic
            // 2026). Con «no», la segunda y la tercera no se preguntaron.
            p1_question:    preguntaP1VistaRef.current || preguntaP1,
            p2_question:    p1Afirmativa ? preguntaP2Vista : null,
            p3_question:    p1Afirmativa ? preguntaP3Vista : null,
          }),
        });
      } catch (_) {}
    }
    const portalsDone = bitacoraVentana?.length ? [...new Set([...bitacoraVentana, portal])] : [portal];
    // Lo contestado queda también en este navegador (28 oct 2026): en la vista
    // previa DEV es la única fuente, y así el gato cuenta lo que se escribió
    // aquí y no un ejemplo (Carlos: «se quedó grabado el machote y no las que
    // pongo en local»); en el sitio permite citar las preguntas segunda y
    // tercera tal como se mostraron, que el servidor todavía no guarda.
    portalsDone.forEach((p) => lsPatch(p, {
      bitacora_completed: true,
      bitacora_completed_at: new Date().toISOString(),
      bitacora_p1_response: p1Response ?? null,
      bitacora_p1_afirmativa: p1Afirmativa,
      bitacora_p2_response: bitacoraP2 || null,
      bitacora_p3_response: bitacoraP3 || null,
      bitacora_p2_question: bitacoraP2 ? preguntaP2Vista : null,
      bitacora_p3_question: bitacoraP3 ? preguntaP3Vista : null,
      dashboard_active_level: 3,
    }));
    setBitacoraCompleted(true);
    setDashboardActiveLevel(3);
    setRegresoRecien(true);
    setBitacoraSubmitting(false);
    // D-37 §3.2 · el permiso de compartir vuelve a existir (20 sep 2026).
    // Perdió su casilla con el rediseño del 19 y, sin él, nadie podía
    // autorizar nada: la coda del apuntador sólo tenía voces del Laboratorio.
    // No vuelve como casilla de preferencias sino como la última pregunta del
    // acto, en la misma cabina que hizo las otras tres. Es el único momento en
    // que todo el mundo está y acaba de escribir lo que se va a compartir.
    setBitacoraStep('compartir');
  }, [portal, bitacoraP1, bitacoraAfirmativa, bitacoraP2, bitacoraP3, preguntaP1, preguntaP2Vista, preguntaP3Vista, isDevAuth, user?.id, bitacoraVentana, bitacoraVia, startInBitacora, recordatorioVisto, recordatorioAt]);

  // El cierre que antes ocurría al guardar: vuelve primero a la Memoria, y la
  // huella queda disponible dentro de ese mapa para cuando ella quiera abrirla.
  const cerrarElActo = useCallback(() => {
    setBitacoraOpen(false);
    setHolograficoOpen(true);
    setHuellaOpen(false);
    setBitacoraStep('p1');
  }, []);

  // ── El gato te lleva al acto final (Carlos, 27 oct 2026) ────────────
  // Desde el cuadro de la Memoria, con la palabra ya elegida en el paso previo
  // (LoQueQuedo). Aquí el gato solo cuenta, en tres momentos: lo que dejaste,
  // lo que volvió y lo que sigue. Nada que escoger; una sola salida.
  const abrirUltimaPregunta = useCallback((carga) => {
    if (!carga?.texto || !Array.isArray(carga.momentos) || carga.momentos.length === 0) return;
    lsPatch(portal, { ultima_pregunta_abierta: true });
    setUltimaPreguntaVista(true);
    setTerminoElegido(carga.termino ?? null);
    setMomento(0);
    setUltimaPregunta(carga);
  }, [portal]);

  const volverAlLibreto = useCallback(() => {
    setUltimaPregunta(null);
  }, []);

  const seguirConElGato = useCallback(() => {
    setMomento((m) => Math.min((ultimaPregunta?.momentos?.length ?? 1) - 1, m + 1));
  }, [ultimaPregunta]);

  // Misma salida al sitio que usa la Memoria (ver onGoToSite abajo).
  const irAlSitio = useCallback((hash) => {
    setHuellaOpen(false);
    handleClose();
    onBeforeNavigate?.();
    // Rumbo a La Réplica la escena ya está cruzada: quien viene del pozo está
    // dentro de la obra. Sin esto, un aparato que no la recuerda (el celular
    // donde se abre el WhatsApp, o la misma computadora pasados siete días)
    // caía en la fase cero de la portada en lugar de en #provoca (27 nov 2026).
    // Y La Réplica está bajo candado hasta que el navegador sabe que la
    // persona pasó por el Primer acto: quien tiene regreso ya pasó, aunque haya
    // sido en otro aparato. App escucha este aviso y abre el candado.
    if (hash) {
      writeHeroActivatedToSession(true);
      window.dispatchEvent(new CustomEvent('gatoencerrado:tercera-llamada-completed'));
    }
    navigate(hash ? { pathname: '/', hash } : '/');
  }, [navigate, onBeforeNavigate]); // eslint-disable-line react-hooks/exhaustive-deps
  // «Ver las otras formas», segundo estado de la caja (30 nov 2026): en la
  // tarjeta, esta se queda abierta y el carril se asoma a los lados (Carlos:
  // «la tarjeta activa, la que tiene hilar memoria, permanezca abierta»); en
  // la ficha, la cierra y baja al carril, donde las vecinas ya se abrieron.
  const verLasOtrasFormas = () => {
    abrirLasVecinas();
    if (enLaTarjeta) { onVerLasOtrasFormas?.(); return; }
    irAlSitio('#transmedia');
  };

  const irAlActoFinal = useCallback(() => {
    if (!ultimaPregunta) return;
    const termino = ultimaPregunta.termino ?? terminoElegido ?? null;
    // La caja de La Réplica recibe la respuesta tentativa con «quizá» de la
    // palabra elegida (D-45, 22 oct); si no hay propuesta, su texto tal cual.
    const quote = (termino && ultimaPregunta.respuestas?.[termino]) || ultimaPregunta.texto;
    escribirBorradorDeReplica({
      quote,
      borradorId: ultimaPregunta.borradorId ?? null,
      portal,
      huella: {
        anonId: ultimaPregunta.anonId,
        sessionId: ultimaPregunta.sessionId,
        campo: ultimaPregunta.campo,
        original: ultimaPregunta.original,
      },
      termino,
    });
    setUltimaPregunta(null);
    irAlSitio('#provoca');
  }, [ultimaPregunta, terminoElegido, irAlSitio, portal]);

  const momentoActual = ultimaPregunta?.momentos?.[momento] ?? null;
  const esUltimoMomento = ultimaPregunta ? momento >= ultimaPregunta.momentos.length - 1 : false;

  // Debajo del gato: en qué momento va y un solo paso a la vez. En móvil va
  // debajo del gato; en escritorio, en la columna izquierda mientras el gato
  // habla a la derecha.
  const avanceDelGato = (
    <button
      type="button"
      onClick={esUltimoMomento ? irAlActoFinal : seguirConElGato}
      className="cabina-escritura-accion"
    >
      {esUltimoMomento ? 'Ir al acto final' : 'Seguir'}
      {/* La flecha, ícono y no letra (15 dic 2026): en el iPhone, con el texto partido en dos renglones, la «→» de la fuente se dibujaba como una raya a lo ancho del botón. */}
      <ArrowRight size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />
    </button>
  );
  const renderUltimaPregunta = (variante) => (
    <div className={`ultima-pregunta ultima-pregunta--${variante}`}>
      <p className="ultima-pregunta__contador">
        {momento + 1} de {ultimaPregunta?.momentos?.length ?? 3} · {
          ultimaPregunta?.momentos?.some((m) => m.preludio === 'Lo que volvió')
            ? 'lo que dejaste, lo que volvió, lo que sigue'
            : 'lo que dejaste, lo que sigue'
        }
      </p>
      {/* El mismo estilo que el resto de la cabina del regreso (Carlos, 28 oct
          2026): en móvil el avance va dentro de la burbuja del gato; aquí, en
          escritorio, en el zócalo de la columna. */}
      {variante === 'escritorio' ? (
        <div className="bitacora-escritorio-escritura bitacora-escritorio-escritura--sin-campo">
          <div className="bitacora-escritorio-escritura__zocalo">
            <button type="button" onClick={volverAlLibreto} className="bitacora-escritorio-escritura__salida">
              Volver al libreto
            </button>
            {avanceDelGato}
          </div>
        </div>
      ) : (
        <button type="button" onClick={volverAlLibreto} className="cabina-respuesta-salida">
          Volver al libreto
        </button>
      )}
    </div>
  );

  // Las dos respuestas pasan por aquí: autorizar y no autorizar se guardan
  // igual, porque un "no" también es una decisión que hay que poder revocar.
  const responderCompartir = useCallback(async (autorizado) => {
    setBitacoraSubmitting(true);
    if (!isDevAuth) {
      try {
        await fetch(`${OBRA_API_URL}/api/huella/compartir`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            anon_id: ensureAnonId(),
            autorizado,
            ...(user?.id ? { user_id: user.id } : {}),
          }),
        });
      } catch (_) {}
    }
    setBitacoraSubmitting(false);
    setBitacoraStep('palabra-1');
  }, [isDevAuth, user?.id]);

  // La propuesta se pide al llegar al permiso (las respuestas ya se guardaron).
  // Con varias formas, una propuesta por forma, todas a la vez.
  useEffect(() => {
    if (bitacoraStep !== 'compartir' || propuestaPedida.current) return;
    propuestaPedida.current = true;
    const formas = bitacoraVentana?.length ? [...new Set([...bitacoraVentana, portal])] : [portal];
    const orden = [...formas.filter((f) => f !== portal).reverse(), portal];
    setOrdenDePalabras(orden);
    setTurnoDePalabra(0);
    setElegidasEnEsteRegreso([]);
    const anonId = ensureAnonId();
    orden.forEach((forma) => {
      void pedirPropuestaDelGato({ portal: forma, anonId, isDevAuth })
        .then((p) => setPropuestas((previas) => ({ ...previas, [forma]: p })));
    });
  }, [bitacoraStep, portal, isDevAuth, bitacoraVentana]);
  // Sin nombres propuestos, directo a la pantallita con todas.
  useEffect(() => {
    if (bitacoraStep === 'palabra-1' && propuestaDelGato && !propuestaDelGato.terminos.length) setBitacoraStep('palabras');
  }, [bitacoraStep, propuestaDelGato]);
  // La palabra elegida se queda para el fondo del pozo y el acto final; luego, la caída.
  const elegirPalabra = useCallback((termino) => {
    guardarPalabraElegida(formaEnTurno, termino);
    // Queda otra forma de este regreso: el gato pasa a ella.
    if (turnoDePalabra + 1 < ordenDePalabras.length) {
      setElegidasEnEsteRegreso((previas) => [...previas, termino]);
      setTurnoDePalabra((t) => t + 1);
      setBitacoraStep('palabra-1');
      return;
    }
    const armar = armarCargaDesdeElPozo.current;
    if (armar) {
      armarCargaDesdeElPozo.current = null;
      pasarAlActoFinalRef.current?.(armar(termino), { conTelon: true, desdeLaCabina: true });
      setPalabraDesdeElPozo(false);
      setBitacoraOpen(false);
      setBitacoraStep('p1');
      return;
    }
    cerrarElActo();
  }, [formaEnTurno, turnoDePalabra, ordenDePalabras.length, cerrarElActo]);
  // También desde el cuaderno (1 dic 2026), donde la ficha cumplida puede ser
  // la de otra forma: la palabra se pide y se guarda para esa forma.
  const pedirPalabraDesdeElPozo = useCallback(({ propuesta, armarCarga, portal: forma = portal }) => {
    armarCargaDesdeElPozo.current = armarCarga;
    propuestaPedida.current = true;
    setPropuestas((previas) => ({ ...previas, [forma]: propuesta }));
    setOrdenDePalabras([forma]);
    setTurnoDePalabra(0);
    setElegidasEnEsteRegreso([]);
    setPalabraDesdeElPozo(true);
    setBitacoraStep('palabra-1');
    setBitacoraOpen(true);
  }, [portal]);
  // La flecha del globo, si la palabra se pidió desde el pozo: de vuelta a él.
  const volverAlPozo = useCallback(() => {
    armarCargaDesdeElPozo.current = null;
    setPalabraDesdeElPozo(false);
    setBitacoraOpen(false);
    setBitacoraStep('p1');
  }, []);

  // Avanzar desde P2 o P3: lo llama el botón dentro del campo y el de saltar.
  // Saltar no manda texto: no hay respuesta inventada (§1.5 del handoff).
  const avanzarDesdePregunta = useCallback(({ saltando = false } = {}) => {
    if (bitacoraStep === 'p2') {
      if (saltando) setBitacoraP2('');
      setBitacoraStep('p3');
      void fetchNextBitacoraQuestion('p3', bitacoraP1, saltando ? '' : bitacoraP2);
      return;
    }
    if (saltando) setBitacoraP3('');
    void handleBitacoraSubmit();
    // handleBitacoraSubmit cambia con cada letra de la tercera respuesta; sin
    // tenerlo aquí, este callback guardaba el de antes de escribirla y la
    // tercera respuesta se mandaba vacía (hallado el 28 oct 2026).
  }, [bitacoraStep, bitacoraP1, bitacoraP2, fetchNextBitacoraQuestion, handleBitacoraSubmit]);

  // La primera pregunta: sí (sigue a la segunda) o no, por ahora (cierra).
  const responderP1Si = () => {
    preguntaP1VistaRef.current = preguntaP1;
    const response = 'Sí, regresó algo';
    setBitacoraP1(response);
    setBitacoraAfirmativa(true);
    setBitacoraStep('p2');
    void fetchNextBitacoraQuestion('p2', response);
  };
  const responderP1No = () => {
    preguntaP1VistaRef.current = preguntaP1;
    setBitacoraP1('');
    setBitacoraAfirmativa(false);
    void handleBitacoraSubmit({ p1Response: null, p1Afirmativa: false });
  };
  // El avance por paso, en móvil dentro de la burbuja y en escritorio en el zócalo.
  const avanzarPaso = () => {
    if (bitacoraStep === 'recordatorio') {
      setRecordatorioVisto(true);
      setRecordatorioAt(new Date().toISOString());
      return setBitacoraStep('recordatorio-pregunta');
    }
    if (bitacoraStep === 'recordatorio-pregunta') return setBitacoraStep('p1');
    if (bitacoraStep === 'p1') return responderP1Si();
    if (bitacoraStep === 'compartir') return void responderCompartir(true);
    if (bitacoraStep === 'palabra-1') return elegirPalabra(terminosDelGato[0]);
    if (bitacoraStep === 'palabra-2') return elegirPalabra(terminosDelGato[1]);
    return avanzarDesdePregunta();
  };
  const declinarPaso = () => {
    if (bitacoraStep === 'recordatorio') {
      setRecordatorioVisto(false);
      setRecordatorioAt(null);
      return setBitacoraStep('p1');
    }
    if (bitacoraStep === 'p1') return responderP1No();
    if (bitacoraStep === 'compartir') return void responderCompartir(false);
    if (bitacoraStep === 'palabra-1') return setBitacoraStep(terminosDelGato.length > 1 ? 'palabra-2' : 'palabras');
    if (bitacoraStep === 'palabra-2') return setBitacoraStep('palabras');
    if (bitacoraStep === 'palabras') return elegirPalabra(FUERA_DE_LA_LISTA);
    return avanzarDesdePregunta({ saltando: true });
  };
  // La flecha del globo regresa un paso (Carlos, 28 nov 2026): quiso volver al
  // primer nombre que le propuso el gato, la flecha lo sacó de la cabina y ya
  // no pudo volver al mismo punto. Solo saca en el primer paso y en el permiso
  // de compartir, que llega cuando las tres respuestas ya se guardaron (volver
  // a ellas sería mandarlas dos veces). Desde el pozo, la primera palabra
  // regresa al pozo, como antes.
  const volverUnPaso = () => {
    const paso = bitacoraStep;
    if (paso === 'recordatorio-pregunta') return setBitacoraStep('recordatorio');
    if (paso === 'p1' && ofreceRecordatorio && recordatorioVisto !== null) return setBitacoraStep('recordatorio');
    if (paso === 'p2') return setBitacoraStep('p1');
    if (paso === 'p3') return setBitacoraStep('p2');
    if (paso === 'palabra-2') return setBitacoraStep('palabra-1');
    if (paso === 'palabras' && terminosDelGato.length) {
      return setBitacoraStep(terminosDelGato.length > 1 ? 'palabra-2' : 'palabra-1');
    }
    if (paso === 'palabra-1' || paso === 'palabras') {
      // Con varias formas, a la palabra de la forma anterior: elegirla de
      // nuevo reemplaza la que quedó guardada.
      if (turnoDePalabra > 0) {
        setElegidasEnEsteRegreso((previas) => previas.slice(0, -1));
        setTurnoDePalabra((t) => t - 1);
        return setBitacoraStep('palabra-1');
      }
      if (palabraDesdeElPozo) return volverAlPozo();
      return setBitacoraStep('compartir');
    }
    if (palabraDesdeElPozo) return volverAlPozo();
    return handleClose();
  };
  const avanceDeshabilitado = bitacoraSubmitting || bitacoraQuestionLoading || esperandoPropuesta
    || (bitacoraStep === 'recordatorio' && preguntasDeEntrada === null)
    || (bitacoraStep === 'p2' && !bitacoraP2.trim())
    || (bitacoraStep === 'p3' && !bitacoraP3.trim());

  /* ── render ── */
  // Gatea la revelación ambiental del gato en la columna derecha (ver más
  // abajo) — ya no gatea ningún modal ni burbuja narrada, esa función la
  // absorbió el video del autor (Carlos, 2026-08-27).
  const l3Active = dashboardActiveLevel === 3 && !!l3Rec && !l3Rec.error && !l3Rec.all_complete;
  // El gato se enciende cuando toma la palabra, no cuando el usuario llega al
  // tercer nivel (Carlos, 21 sep 2026). Con la regla anterior la cabina ya
  // estaba encendida durante «En el foco», que es el momento del autor: el
  // escenario es suyo y el gato mira desde la penumbra. Encenderlo sólo cuando
  // vuelven las preguntas de los tres días hace que el encendido signifique
  // algo — anuncia el relevo.
  // Y también cuando el gato hace su última pregunta desde la Memoria (22 oct 2026).
  // Desde el 14 nov 2026 (Carlos): en escritorio el regreso no cambia el lado
  // izquierdo —«ya no tiene caso mostrar el dashboard. Deberíamos de conservar
  // en ese espacio la constelación. Tal cual»— y contestarle al gato ocurre a
  // la derecha, con él: la pregunta en su globo y la respuesta abajo, sobre el
  // mueble de la cabina. (El 21 sep la izquierda era «quien responde»; con el
  // libreto en ese lugar, pregunta y respuesta quedan juntas en la cabina.)
  // Ya no hay «Es tu turno»: el día que la pregunta vuelve, el gato la hace.
  const regresoEnEscritorio = bitacoraOpen && !enPantallaChica;
  useEffect(() => {
    // Desde el vestíbulo, en teléfono también: aparece el gato en la cabina.
    if (!open || (enPantallaChica && !enElVestibulo)) return;
    if (bitacoraAvailable && !bitacoraCompleted && !bitacoraOpen && !ultimaPreguntaOpen) {
      setBitacoraStep(primerPaso);
      setBitacoraOpen(true);
    }
  }, [open, enPantallaChica, enElVestibulo, bitacoraAvailable, bitacoraCompleted, bitacoraOpen, ultimaPreguntaOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  // El globo del gato se reserva para el día del regreso (Carlos, 18 nov 2026:
  // «reservar el globo de texto del gato para el día de regreso y poner la
  // cabina del gato en oscuridad porque se pelea con el bloque morado»).
  // Durante la espera la cabina vuelve a la penumbra y el aviso lo da el bloque
  // morado, como en teléfono. (Del 15 al 18 nov el gato daba el aviso en su
  // globo, con la cabina encendida.)
  const cabinaEncendida = bitacoraOpen || ultimaPreguntaOpen;

  // ── La Memoria en escritorio, al fondo del pozo (Carlos, 14 nov 2026) ──
  // «Adaptemos el bloque morado en el panel de la derecha, pero ahora usemos
  // la estética… del gato en el pozo… el gato Neo al fondo del pozo». Con el
  // regreso contestado, la cabina le deja el panel derecho al gato del pozo y
  // el bloque «Lo que falta · Contestarle a la obra» va ahí, con otra piel; a
  // la izquierda quedan la constelación y la línea. La caída de la cabina al
  // pozo (un scroll hacia abajo: la cabina, un tile dos veces y el pozo) es un
  // paso posterior: por ahora la cabina se funde con el pozo.
  // Mientras el regreso sigue abierto (el permiso para compartir llega con la
  // bitácora ya guardada) la cabina no se va: el pozo espera a que cierre.
  const enElPozoBase = !enPantallaChica && bitacoraCompleted && holograficoOpen && !bitacoraOpen;
  // «Empezar otra forma» al fondo del pozo (Carlos, 1 dic 2026, maqueta «El
  // fondo del pozo»): el cuaderno se abre alrededor de la ficha, que ya está
  // en el lugar de su bloque. El gato se va, la esfera de la ficha pulsa y se
  // va, y aparece en la constelación; la ficha se queda. «saliendo» mientras
  // el pozo se apaga encima del cuaderno; «hecho» cuando ya solo queda el
  // cuaderno.
  const [pozoAlCuaderno, setPozoAlCuaderno] = useState(null);
  useEffect(() => { if (!open) setPozoAlCuaderno(null); }, [open]);
  // El pozo se vive una vez: al bajar por el túnel, en la visita en que se
  // contestó el regreso (Carlos, 28 nov 2026: «La caída al pozo se ve una
  // sola vez»; 1 dic: «solamente hay un momento que es el cinematográfico… Y
  // ahí tiene una bifurcación»). Quien vuelve otro día no regresa al pozo: se
  // abre el cuaderno, con la ficha de la forma cumplida en su lugar (cerrada
  // si ya saltó a La Réplica, LoQueQuedo).
  const enElPozo = enElPozoBase && !pozoAlCuaderno && regresoRecien;
  // El bloque sigue a la forma del primer plano de la constelación, si esa
  // forma ya tiene su Memoria; con otra forma al centro, el pozo calla.
  const formaAlCentro = holograficoPoster ?? portal;
  const centroConMemoria = formaAlCentro === portal
    ? bitacoraCompleted
    : readResonanceProgress(formaAlCentro).bitacoraDone;
  // Con otra forma en el primer plano de la constelación, el panel derecho se
  // queda a oscuras (Carlos, 14 nov 2026: «de lo contrario, uno puede continuar
  // contestando y el usuario ya está viendo otra cosa en el panel izquierdo»).
  // Vale para el regreso y para el pozo; nada se desmonta, así que lo escrito
  // sigue ahí al volver a la esfera propia. La excepción: una forma que ya
  // tiene su Memoria trae su propia tarjeta.
  const panelEnOscuro = !enPantallaChica
    && (holograficoOpen || regresoEnEscritorio)
    && formaAlCentro !== portal
    && !(enElPozo && centroConMemoria);
  // La caída (Carlos, 14 nov 2026: «del gato de la cabina se hace una caída
  // hacia el pozo»; «la imagen de la cabina, un tile que se repite 2 veces y
  // luego la conexión con el pozo»). Es la torre del primer acto: cuatro tramos
  // que suben con la misma curva y la misma duración (7 s, power3.inOut). Solo
  // ocurre cuando el regreso se acaba de contestar; quien vuelve otro día ya
  // está abajo. Con las animaciones reducidas, la cabina se funde con el pozo.
  const sinMovimiento = useReducedMotion();
  const [caidaHecha, setCaidaHecha] = useState(false);
  useEffect(() => { if (!open) setCaidaHecha(false); }, [open]);
  // El día del regreso, como en el iPhone y en todos los aparatos (Carlos, 26
  // nov 2026): la cabina a pantalla completa hace las preguntas y, al
  // terminar, esa misma torre cae al pozo, sin cambiar de cabina. Al fondo, la
  // tarjeta del nombre; de ahí, el telón hacia La Réplica.
  const caidaEnLaCabina = bitacoraCompleted && holograficoOpen && !bitacoraOpen && regresoRecien;
  // Del 27 nov al 1 dic 2026, «Tu memoria» abría el pozo directo, sin caída;
  // ya no (ver enElPozo): el pozo es solo el de la caída.
  const hayCaida = enElPozo && regresoRecien && !sinMovimiento && !caidaEnLaCabina;
  const cayendo = hayCaida && !caidaHecha;
  // En teléfono, lo mismo a pantalla completa (Carlos, 15 nov 2026: «el usuario
  // no tendría que volver a ver la memoria después de contestar las preguntas
  // diferidas. Debería de hacerse el scroll de la torre. Llegar hasta abajo y
  // ver lo que ya se muestra en el escritorio»). El pozo cubre la Memoria: la
  // tarjeta arriba, el gato Neo al fondo y el recuerdo al pie.
  const pozoEnTelefono = enPantallaChica && bitacoraCompleted && holograficoOpen && !bitacoraOpen && !caidaEnLaCabina && pozoAlCuaderno !== 'hecho'
    && regresoRecien;
  const hayCaidaEnTelefono = pozoEnTelefono && regresoRecien && !sinMovimiento;
  const cayendoEnTelefono = hayCaidaEnTelefono && !caidaHecha;
  const laCaida = (
    <div className="caida-al-pozo" data-caida={caidaHecha ? 'hecha' : 'cayendo'}>
      <motion.div
        aria-hidden="true"
        className="caida-al-pozo__torre"
        initial={{ '--bajada': 0 }}
        animate={{ '--bajada': 1 }}
        transition={{ duration: 7, ease: [0.65, 0, 0.35, 1] }}
        onAnimationComplete={() => setCaidaHecha(true)}
      >
        <img src={CAT_CABINA_URL} alt="" className="caida-al-pozo__tramo caida-al-pozo__tramo--cabina" />
        <img src={TUNEL_DEL_POZO_INICIO_URL} alt="" className="caida-al-pozo__tramo" />
        <img src={TUNEL_DEL_POZO_URL} alt="" className="caida-al-pozo__tramo" />
        <img src={fondoDelPozo} alt="" className="caida-al-pozo__tramo" />
      </motion.div>
      {/* Una sola línea a media caída, en el túnel, que se va antes de llegar:
          el anuncio del final sin volver a los globos (Carlos, 14 nov 2026). */}
      <p className="caida-al-pozo__linea">La pregunta te trajo hasta aquí.</p>
    </div>
  );
  // Del pozo se pasa directo al acto final (Carlos, 14 nov 2026: «nos vamos a
  // saltar esos pasos de globo de texto dentro del pozo»): la palabra elegida
  // y la respuesta tentativa viajan a La Réplica igual que antes.
  const pasarDelPozoAlActoFinal = (carga, { conTelon = false, desdeLaCabina = false, desdeElCuaderno = false } = {}) => {
    if (!carga?.texto) return;
    // La marca es también el candado (1 dic 2026): la forma que ya saltó a La
    // Réplica queda cerrada. Va en la forma de la carga, que en el cuaderno
    // puede ser otra forma cumplida.
    const formaDeLaCarga = carga.portal ?? portal;
    // Con un grupo, todas sus formas quedan cerradas: una sola réplica las lleva.
    const formasDeLaCarga = Array.isArray(carga.formas) && carga.formas.length > 1 ? carga.formas : [formaDeLaCarga];
    formasDeLaCarga.forEach((f) => lsPatch(f, { ultima_pregunta_abierta: true }));
    if (formasDeLaCarga.includes(portal)) setUltimaPreguntaVista(true);
    const termino = carga.termino ?? null;
    escribirBorradorDeReplica({
      quote: (termino && carga.respuestas?.[termino]) || carga.texto,
      borradorId: carga.borradorId ?? null,
      portal: formaDeLaCarga,
      formas: formasDeLaCarga.length > 1 ? formasDeLaCarga : null,
      huella: { anonId: carga.anonId, sessionId: carga.sessionId, campo: carga.campo, original: carga.original },
      termino,
    });
    if (conTelon) {
      // El gato de neón se va, la cabecera de La Réplica se compone al fondo
      // del pozo y el sitio aparece debajo, ya en esa sección (26 nov 2026).
      // Desde la cabina (la palabra se pidió desde el pozo), el telón cubre
      // con la misma cabina, con su encuadre, para que nada brinque.
      // Desde el cuaderno (la ficha de la forma cumplida), sin imagen: el
      // cuaderno se oscurece y la cabecera llega en su lugar (1 dic 2026).
      bajarElTelonHaciaLaReplica(desdeLaCabina
        ? { fondo: enPantallaChica ? CAT_CABINA_URL : CABINA_DE_ESCRITORIO_URL, encuadre: enPantallaChica ? 'center top' : '50% 28%' }
        : desdeElCuaderno ? {} : { fondo: fondoDelPozo });
      window.setTimeout(() => irAlSitio('#provoca'), 2300);
      return;
    }
    irAlSitio('#provoca');
  };
  pasarAlActoFinalRef.current = pasarDelPozoAlActoFinal;
  const abrirElCuadernoDesdeElPozo = () => {
    if (pozoAlCuaderno) return;
    // Solo donde el cuaderno de debajo es el del vestíbulo (la Memoria sola
    // del sitio, que además lleva a las nueve vitrinas al volver). Desde las
    // otras puertas —la ficha de cada forma, las páginas de portal, el enlace
    // del correo— debajo queda la cabina dividida de antes: ahí el botón sigue
    // bajando a las vitrinas, como del 29 nov al 1 dic (Carlos, 1 dic 2026:
    // «Yo pensé que ya no existía esta arquitectura»).
    if (!enElVestibulo || !onEmpezarOtraForma) {
      onEmpezarOtraForma?.();
      irAlSitio('#transmedia');
      return;
    }
    // El sitio, debajo, se prepara con todas las tarjetas (30 nov 2026): al
    // volver del cuaderno con la flecha, la persona que quiso otra forma ve
    // las vitrinas, no una sola tarjeta.
    onEmpezarOtraForma();
    setPozoAlCuaderno('saliendo');
    // La esfera de la ficha pulsa y se va; en el cuaderno la constelación se
    // dibuja y la elegida llega al final, después de las otras ocho.
    window.setTimeout(() => setPozoAlCuaderno('hecho'), 760);
  };

  /* Nivel 3 — fetch recomendación */
  const fetchL3Recommendation = useCallback(async () => {
    // Caché legacy (formato viejo con .message pero sin .step1) → refetch
    if (l3Rec && !l3Rec.step1 && !l3Rec.all_complete && !l3Rec.error) {
      lsPatch(portal, { l3_recommendation: undefined });
      setL3Rec(null);
    }
    if ((l3Rec && l3Rec.step1) || l3Rec?.error || l3Loading) return;
    setL3Loading(true);
    if (isDevAuth) {
      const devRecommendation = {
        step1: 'Tu recorrido de prueba ya tiene suficiente información para continuar.',
        step2: 'La siguiente forma puede ayudarte a contrastar lo que apareció aquí.',
        step3: 'Vista previa completada. Este resultado solo existe en tu navegador.',
        forma: 'otro miniverso',
        recommended_format_id: 'literatura',
      };
      setL3Rec(devRecommendation);
      lsPatch(portal, { l3_recommendation: devRecommendation });
      // Como el servidor: al terminar la escena se abre la ventana del regreso.
      if (!lsRead(portal).bitacora_available_at) {
        const enTresDias = new Date(Date.now() + 72 * 36e5).toISOString();
        lsPatch(portal, { bitacora_available_at: enTresDias });
        setBitacoraAvailableAt(enTresDias);
        moverLaVentanaEnElNavegador(enTresDias, portal);
      }
      setL3Loading(false);
      return;
    }
    try {
      const completedIds = Object.keys(PORTAL_GRADIENT)
        .filter((p) => p !== portal && !!lsRead(p).l2_conv_done);
      const res = await fetch(`${OBRA_API_URL}/api/resonance/recommend-next`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          anon_id:       ensureAnonId(),
          miniverso_id:  portal,
          completed_ids: completedIds,
          ...(user?.id ? { user_id: user.id } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error();
      setL3Rec(data);
      lsPatch(portal, { l3_recommendation: data });
      // D-35: completar esta forma desplazó la ventana del regreso, para todos
      // desde el 18 sep. El plazo lo manda el servidor; aquí no se calcula. El
      // servidor la mueve en todas las formas pendientes de la persona, y el
      // navegador también, para que el temporizador y el recordatorio de las
      // otras no se queden con la fecha vieja (2 dic 2026, noche).
      if (data?.bitacora_available_at) {
        lsPatch(portal, { bitacora_available_at: data.bitacora_available_at });
        setBitacoraAvailableAt(data.bitacora_available_at);
        moverLaVentanaEnElNavegador(data.bitacora_available_at, portal);
      }
    } catch (_) {
      setL3Rec({ error: true });
    } finally {
      setL3Loading(false);
    }
  }, [l3Rec, l3Loading, portal, isDevAuth, user?.id]);

  // «Terminar la escena» (el emblema, lo último de la conversación): una sola
  // vez, y lleva a En el foco; no cierra el modal. Para las formas con la
  // conversación en el dispositivo, el dispositivo lo hace y el sitio solo lo
  // recibe (l2_escena_terminada ya viene escrito).
  const terminarEscena = useCallback(() => {
    lsPatch(portal, { l2_escena_terminada: true, dashboard_active_level: 3 });
    setEscenaTerminada(true);
    setDashboardActiveLevel(3);
    fetchL3Recommendation();
  }, [portal, fetchL3Recommendation]);

  // Con la escena terminada y En el foco al frente, la recomendación se pide sola.
  useEffect(() => {
    // Sin artefacto no hay conversación que esperar: la escena se dio por
    // pasada «sin gesto» y En el foco sigue (15 nov 2026).
    const sinGesto = !!lsRead(portal).escena_sin_gesto;
    if (!open || !escenaTerminada || !(l2ConvDone || sinGesto) || dashboardActiveLevel !== 3) return;
    if (bitacoraCompleted || l3Loading) return;
    if (l3Rec && (l3Rec.step1 || l3Rec.error || l3Rec.all_complete)) return;
    fetchL3Recommendation();
  }, [open, escenaTerminada, l2ConvDone, dashboardActiveLevel, bitacoraCompleted, l3Loading, l3Rec, fetchL3Recommendation]);


  const handleBackToDashboard = () => {
    onClose?.();
    navigate('/#transmedia', { replace: true });
  };

  const handleGoldenHashtag = () => {
    onClose?.();
    if (!user) {
      onRequireLogin?.();
      return;
    }
    navigate('/#transmedia');
  };

  // Sin llamador desde que se quitó el CTA "Explorar {forma}" (dinámica de
  // recomendación algorítmica, obsoleta — Carlos, 2026-08-27). Se deja sin
  // borrar por si el reemplazo de orden canónico la reutiliza.
  const handleNavigateToRecommendation = () => {
    if (!l3Rec?.recommended_format_id) return;
    if (!user) {
      writePendingContinuation({
        source: 'l3-next-act',
        showcaseId: l3Rec.recommended_format_id,
        forma: l3Rec.forma,
        presentation: 'narrative-video',
      });
      onClose?.();
      onRequireLogin?.();
      return;
    }
    onClose?.();
    if (onNavigateToRecommendation) {
      onNavigateToRecommendation(l3Rec.recommended_format_id);
      return;
    }
    const portalRoute = resolvePortalRoute({ formatId: l3Rec.recommended_format_id });
    if (portalRoute) {
      navigate(portalRoute, {
        state: createPortalLaunchState(location, 'l3-recommendation', {
          showcaseId: l3Rec.recommended_format_id,
        }),
      });
    }
  };

  // En el foco, fuera del tablero desde el 14 nov 2026: lo dibujan el tablero
  // de la ficha y la tarjeta de la galería (`soloEnElFoco`), que es adonde
  // vuelve quien entró al artefacto desde la tarjeta. Es la misma pieza, con
  // el mismo estado: el video del autor, la retención y sus tres filas.
  const nivelTres = dashboardLevels.find((nivel) => nivel.num === 3);
  const l3RecVista = Boolean(l3Rec?.step3) && !l3Rec?.error;
  const enElFoco = (
    <div className="space-y-3">

      {/* Cargando */}
      {l3Loading && (
        <div className="flex items-center gap-2 text-xs text-slate-400/80">
          <Sparkles size={11} className="animate-pulse text-purple-400/70" />
          <span>Leyendo tu recorrido…</span>
        </div>
      )}

      {/* Cierre — el video del autor absorbe la narración que antes
          daban los pasos 1/2 del gato (Carlos, 2026-08-27: simplificar,
          sin pasos intermedios). */}
      {l3RecVista && !l3Rec.all_complete && (
        <>
          {/* Clímax: el autor entra a cuadro. El recuerdo vive pegado a
              la despedida, no después del cierre académico — son un
              mismo momento (Carlos, 2026-08-27, congruencia). */}
          {RESONANCE_FAREWELL_VIDEO_ENABLED && (
            <div data-video-del-autor>
            <FarewellVideoPanel
              portal={portal}
              onSeen={handleFarewellVideoSeen}
              mediaAspectClassName="aspect-square"
              caption="El autor toma la palabra"
              unavailableLabel="El autor toma la palabra"
              intro={dramaturgy.appearanceCue}
              showUnavailablePlaceholder={import.meta.env.DEV}
            />
            </div>
          )}

          {/* Cascada del clímax (Carlos, bloque 6 + mockup del 18 sep): mientras el
              video corre, nada compite con él. Al terminar —o al saltarlo— entra la
              cabecera de la retención y debajo el stack, escalonados, y el scroll los
              lleva a donde están los ojos. Con la bandera del video apagada
              (producción, hasta que existan las nueve piezas) se muestra todo de una
              vez, como siempre. */}
          {revelarStack && (
            <motion.div
              ref={stackClimaxRef}
              className="space-y-3"
              initial={huboCascada ? "oculto" : false}
              animate="visible"
            >
              {/* La retención encabeza lo que sigue, no lo contiene: es la marca de
                  cierre del detonante y el anuncio de la espera. D-42 se sostiene —la
                  espera no ofrece nada— porque lo que hay debajo cierra En el foco, no
                  ocupa los tres días. */}
              {/* En la tarjeta de la galería, una sola caja (Carlos, 15 nov 2026, con
                  una maqueta: el dato de contacto a la vista, la descarga y la
                  salida). Pide el teléfono, no el correo: «no pongamos el correo y
                  pongamos el teléfono ¡y ya! Ya sé que todavía no está listo, por lo
                  menos lo parchamos hoy». El número se registra por el camino del
                  aviso por WhatsApp, que ya existía y estaba oculto desde el 3 nov
                  porque todavía no hay cuenta de WhatsApp que envíe: hoy se guarda
                  el consentimiento y nada sale. La salida se enciende al elegir al
                  menos una de las dos. */}
              {/* Desde la noche del 15 nov 2026 la caja es la única versión: también
                  dentro de la ficha, donde quedaban las tres filas viejas (Carlos:
                  «sigue teniendo la tabla vieja […] habría que cambiarlo también»). */}
              {/* Dos estados (maqueta que Carlos trajo de otro hilo, 30 nov
                  2026): primero, los tres días y el recordatorio; en cuanto
                  deja el número o baja el recordatorio, «Mientras tanto…»:
                  hilar la memoria o ver las otras formas, que ya se abrieron.
                  Así en teléfono también se entera de que se abrieron, sin
                  toast ni modal («ahí mismo en el copy»). La confirmación de
                  WhatsApp solo si dejó número. */}
              {(() => {
                return (
                <>
                {/* En la ficha, la caja tiene la forma del verso fundacional que
                    lleva a sus espaldas: el rótulo afuera, el mismo alto, el
                    mismo color (Carlos, 10 dic 2026: «para que sea un efecto
                    coreografiado»; los colores llegan de la ficha). */}
                {cajaDeLaFicha ? <p className="caja-de-bambalinas__rotulo">Entre bambalinas</p> : null}
                <motion.div variants={PIEZA_DE_CASCADA} custom={1} layout transition={{ layout: { duration: 0.45, ease: 'easeInOut' } }} className="caja-de-bambalinas" data-caja-de-bambalinas data-mientras-tanto={mientrasTanto ? '' : undefined}>
                  <div className="caja-de-bambalinas__cabecera">
                    <span className="caja-de-bambalinas__icono" aria-hidden="true"><CalendarDays size={22} /></span>
                    <div className="min-w-0">
                      {cajaDeLaFicha ? null : <p className="caja-de-bambalinas__ceja">{mientrasTanto ? 'Entre bambalinas' : 'Tres días'}</p>}
                      <p className="caja-de-bambalinas__titulo">{mientrasTanto ? dramaturgy.bambalinasMientrasTantoTitulo : cajaDeLaFicha ? 'Tres días' : 'Entre bambalinas'}</p>
                    </div>
                  </div>
                  <div>
                    <p className="caja-de-bambalinas__texto">{mientrasTanto ? (cajaDeLaFicha ? dramaturgy.bambalinasMientrasTantoEnLaFicha : dramaturgy.bambalinasMientrasTanto) : dramaturgy.bambalinasCajaTexto}</p>
                  </div>
                  {bitacoraCompleted ? null : bitacoraConsented ? (
                    <p className="caja-de-bambalinas__hecho" data-aviso-hecho>
                      <Check size={15} aria-hidden="true" />
                      <span>{avisoDoneHint}</span>
                    </p>
                  ) : mientrasTanto ? null : (
                    <form
                      className="caja-de-bambalinas__aviso"
                      onSubmit={(e) => { e.preventDefault(); if (phoneInput.trim().length >= 8) void handleBitacoraConsent('whatsapp', phoneInput.trim()); }}
                    >
                      <input
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        placeholder={dramaturgy.bambalinasCajaPlaceholder}
                        aria-label={dramaturgy.bambalinasCajaPlaceholder}
                        className="caja-de-bambalinas__campo"
                      />
                      <button type="submit" disabled={phoneInput.trim().length < 8} className="caja-de-bambalinas__avisar">
                        {dramaturgy.bambalinasCajaAvisar}
                      </button>
                    </form>
                  )}
                  {/* Mientras no salgan los WhatsApp, también para quien dejó su
                      número; y si otra forma movió la fecha, el nuevo (2 dic
                      2026, noche). */}
                  {/* En la caja de la ficha, ya en «Mientras tanto», solo si la
                      fecha cambió desde el que se llevó (10 dic 2026). */}
                  {(mientrasTanto && !souvenirDeliveredAt && !recordatorioParaTodos)
                    || (cajaDeLaFicha && mientrasTanto && !recordatorioViejo) ? null : (
                  <button
                    type="button"
                    onClick={handleDownloadSouvenir}
                    disabled={isSouvenirGenerating || (Boolean(souvenirDeliveredAt) && !recordatorioViejo)}
                    className="caja-de-bambalinas__recuerdo"
                    data-recuerdo-de-la-caja
                  >
                    {souvenirDeliveredAt && !recordatorioViejo ? <Check size={15} aria-hidden="true" /> : <Download size={15} aria-hidden="true" />}
                    {isSouvenirGenerating
                      ? 'Preparando el recordatorio…'
                      : souvenirDeliveredAt && !recordatorioViejo
                        ? 'Recordatorio entregado'
                        : recordatorioViejo ? dramaturgy.souvenirCtaNuevo : dramaturgy.souvenirCta}
                  </button>
                  )}
                  {/* «Hilar mi memoria» (Carlos, 24 nov 2026): primero la Memoria,
                      con la constelación; de ahí, «Explorar miniverso» lleva a
                      la ficha. En la tarjeta, la ficha se abre por el revés
                      (irALaMemoriaDesdeLaTarjeta); dentro de la ficha, la
                      Memoria se abre aquí mismo. Antes la salida cerraba y
                      dejaba la ficha. */}
                  {/* En la ficha, «Volver al miniverso» toma este lugar: apagado
                      hasta elegir una de las dos, como estaba la salida
                      (10 dic 2026). */}
                  {cajaDeLaFicha ? (
                    <button
                      type="button"
                      onClick={onVolverAlMiniverso}
                      disabled={!(bitacoraConsented || souvenirDeliveredAt || bitacoraCompleted)}
                      className="tarjeta-del-pozo__salida"
                      data-salida-de-bambalinas
                      data-volver-al-miniverso
                    >
                      Volver al miniverso
                    </button>
                  ) : (
                  <button
                    type="button"
                    onClick={() => {
                      // «Hilar mi memoria» también abre las vecinas (Carlos,
                      // 8 dic 2026: «el resto de las vitrinas quedan en espera
                      // si el usuario hace clic en hilar mi memoria y no en
                      // ver las demás formas»). Retira la regla del 30 nov
                      // («cuando y solo si… Ver las otras formas»).
                      if (mientrasTanto) abrirLasVecinas();
                      if (enLaTarjeta && onHacerUnaPausa) { onHacerUnaPausa(); return; }
                      if (enLaTarjeta) { onIrALaMemoria(); return; }
                      setHolograficoPoster(portal);
                      setHolograficoOpen(true);
                    }}
                    disabled={!(bitacoraConsented || souvenirDeliveredAt || bitacoraCompleted) || pausaHecha}
                    className="tarjeta-del-pozo__salida"
                    data-salida-de-bambalinas
                    data-pausa-hecha={pausaHecha ? '' : undefined}
                  >
                    {enLaTarjeta && onHacerUnaPausa ? dramaturgy.bambalinasPausa : (
                      <>{dramaturgy.bambalinasCta}<span aria-hidden="true">→</span></>
                    )}
                  </button>
                  )}
                  {/* En la ficha como tablero, «Ver las otras formas» se vuelve
                      «Volver al miniverso»: el bloque gira, queda el verso
                      fundacional y la ficha regresa con sus esferas en el recuadro
                      (Carlos, 2 dic 2026, noche). En la tarjeta de la galería,
                      como estaba. */}
                  {/* En la tarjeta, «Hacer una pausa» ya enciende las vecinas: «Ver las
                      otras formas» sobra (Carlos, 8 dic 2026: «quita "Ver las otras
                      formas"»). En la ficha sigue «Volver al miniverso». */}
                  {mientrasTanto && !cajaDeLaFicha && !(enLaTarjeta && onHacerUnaPausa) ? (
                    <button type="button" onClick={verLasOtrasFormas} className="caja-de-bambalinas__otras" data-ver-otras-formas>
                      {dramaturgy.bambalinasOtrasFormas}
                    </button>
                  ) : null}
                  {!(bitacoraConsented || souvenirDeliveredAt || bitacoraCompleted) ? (
                    <p className="bambalinas-salida__pista">{dramaturgy.bambalinasCtaPista}</p>
                  ) : null}
                </motion.div>
                </>
                );
              })()}

              {!bitacoraCompleted && (
                <div className="space-y-2 px-1">
              {import.meta.env.DEV && !bitacoraConsented && (
                <button
                  type="button"
                  onClick={() => {
                    const enTresDias = lsRead(portal).bitacora_available_at ?? new Date(Date.now() + 72 * 36e5).toISOString();
                    lsPatch(portal, { bitacora_consented: true, bitacora_available_at: enTresDias });
                    avisarRegistroDeLaForma();
                    writeGlobalConsent();
                    setBitacoraConsented(true);
                    setBitacoraAvailableAt(enTresDias);
                  }}
                  className="text-[10px] text-slate-500/60 underline underline-offset-2 hover:text-slate-400/80"
                >
                  [dev] bypass envío de número
                </button>
              )}

              {import.meta.env.DEV && bitacoraConsented && !bitacoraAvailable && (
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date().toISOString();
                    lsPatch(portal, { bitacora_available_at: now });
                    setBitacoraAvailableAt(now);
                    setBitacoraAvailabilityTick(Date.now());
                  }}
                  className="text-[10px] text-slate-500/60 underline underline-offset-2 hover:text-slate-400/80"
                >
                  [dev] simular regreso después de 72 h
                </button>
              )}
                </div>
              )}
            </motion.div>
          )}
        </>
      )}

      {/* Seguimiento longitudinal — solo después de la ventana diferida */}
      {!bitacoraCompleted && bitacoraConsented && bitacoraAvailable && (
        <button
          type="button"
          onClick={() => { setBitacoraStep(primerPaso); setBitacoraOpen(true); }}
          className="w-full rounded-full border border-amber-400/60 bg-amber-900/25 px-4 py-2.5 text-xs uppercase tracking-[0.2em] text-amber-100 transition hover:bg-amber-900/40"
        >
          En escena →
        </button>
      )}

      {/* Aquí hubo "Ir al camerino →" durante la espera (Carlos,
          2026-08-27). Retirado por D-42 (11 sep 2026): la retención
          está vacía. */}

      {/* Bitácora — completada */}
      {bitacoraCompleted && (
        <div className="flex flex-col items-center pt-1 text-center">
          <div className="flex items-center gap-2 text-sm text-slate-300 lg:text-xs">
            <Check size={12} className="shrink-0 text-emerald-400/70" />
            <span className="italic">Registro completo</span>
          </div>

          <motion.button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              setHolograficoPoster(portal);
              setHolograficoOpen(true);
            }}
            className="flex w-full flex-col items-center gap-3 pt-4 transition active:scale-[0.98]"
            whileHover={{ scale: 1.015 }}
          >
            <img
              src="/assets/header-logo.png"
              alt="Emblema de #GatoEncerrado"
              className={`h-24 w-24 object-contain drop-shadow-[0_0_24px_rgba(168,85,247,0.45)] lg:h-28 lg:w-28${ultimaPreguntaVista ? '' : ' emblema-late'}`}
            />
            <span className="text-sm font-semibold tracking-wide text-purple-200">
              Abrir mi memoria
            </span>
          </motion.button>
        </div>
      )}

      {/* Dev reset — siempre visible cuando hay rec */}
      {import.meta.env.DEV && l3Rec && !l3Rec.error && !l3Rec.all_complete && (
        <button
          type="button"
          onClick={() => {
            lsPatch(portal, {
              l3_recommendation: undefined,
              bitacora_consented: undefined,
              bitacora_available_at: undefined,
              bitacora_completed: undefined,
              farewell_video_seen: undefined,
              farewell_video_seen_at: undefined,
              souvenir_delivered_at: undefined,
            });
            clearGlobalConsent();
            setL3Rec(null);
            setBitacoraConsented(false);
            setBitacoraAvailableAt(null);
            setBitacoraAvailabilityTick(Date.now());
            setBitacoraCompleted(false);
            setFarewellVideoSeen(false);
            setAvisoPaso(null);
            setPhoneInput('');
            setSouvenirDeliveredAt(null);
          }}
          className="text-[10px] text-slate-500/60 underline underline-offset-2 hover:text-slate-400/80"
        >
          [dev] reset recomendación
        </button>
      )}

      {/* Completó todo */}
      {!l3Loading && l3Rec?.all_complete && (
        <p className="text-xs leading-relaxed text-slate-300/70 italic">
          Has recorrido todas las formas. El universo está completo.
        </p>
      )}

      {/* Error */}
      {!l3Loading && l3Rec?.error && (
        <p className="text-xs leading-relaxed text-slate-400/60 italic">
          No pudimos leer tu recorrido ahora. Vuelve pronto.
        </p>
      )}

      {/* Sin rec aún */}
      {!l3Loading && !l3Rec && (
        <p className="text-xs leading-relaxed text-slate-400/60 italic">
          {nivelTres?.pendingDesc}
        </p>
      )}
    </div>
  );

  // El instrumento de la respuesta diferida en escritorio: el rótulo del paso,
  // el campo y los botones. Vive al pie de la cabina, bajo el gato.
  const instrumentoDeRespuesta = (
    <AnimatePresence mode="wait">
      <motion.div
        key={`bitacora-escritorio-${bitacoraStep}`}
        className="bitacora-escritorio-instrumento w-full"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.24, ease: 'easeOut' }}
      >
        <div className="bitacora-escritorio-instrumento__cabecera">
          <span>Tu respuesta</span>
          <span aria-hidden="true" className="bitacora-escritorio-instrumento__marca" />
        </div>
    
      {/* PENDIENTE DE DISEÑO (Carlos, 22 sep 2026): los
          botones tipo zócalo ya no terminan de funcionar
          en esta columna izquierda. Explorar controles
          con más vida —quizá esféricos— que anticipen y
          dialoguen con los satélites de la pantalla
          siguiente, la Memoria holográfica. No alterar
          todavía su comportamiento ni el flujo. */}
      {(bitacoraStep === 'p1' || bitacoraStep === 'recordatorio' || bitacoraStep === 'recordatorio-pregunta') && (
        <div className="bitacora-escritorio-escritura bitacora-escritorio-escritura--sin-campo">
          <div className="bitacora-escritorio-escritura__zocalo">
            {bitacoraStep !== 'recordatorio-pregunta' ? (
              <button type="button" disabled={bitacoraSubmitting} onClick={declinarPaso} className="bitacora-escritorio-escritura__salida">
                {etiquetaDeSalida}
              </button>
            ) : null}
            <button type="button" disabled={avanceDeshabilitado} onClick={avanzarPaso} className="cabina-escritura-accion">
              {etiquetaDeAvance}
              {/* La flecha, ícono y no letra (15 dic 2026): en el iPhone, con el texto partido en dos renglones, la «→» de la fuente se dibujaba como una raya a lo ancho del botón. */}
              <ArrowRight size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    
      {/* P2 y P3 — la escritura y sus acciones forman una sola pieza. */}
      {(bitacoraStep === 'p2' || bitacoraStep === 'p3') && (
        <div className="bitacora-escritorio-escritura">
          <textarea
            autoFocus
            value={bitacoraStep === 'p2' ? bitacoraP2 : bitacoraP3}
            onChange={(e) => (bitacoraStep === 'p2' ? setBitacoraP2 : setBitacoraP3)(e.target.value)}
            rows={4}
            className="bitacora-escritorio-escritura__campo"
            placeholder="Escribe aquí…"
          />
          <div className="bitacora-escritorio-escritura__zocalo">
            <button
              type="button"
              disabled={bitacoraSubmitting}
              onClick={() => avanzarDesdePregunta({ saltando: true })}
              className="bitacora-escritorio-escritura__salida"
            >
              {etiquetaDeSalida}
            </button>
            <button
              type="button"
              disabled={bitacoraSubmitting || !(bitacoraStep === 'p2' ? bitacoraP2 : bitacoraP3).trim()}
              onClick={() => avanzarDesdePregunta()}
              className="cabina-escritura-accion"
            >
              {bitacoraSubmitting ? 'Guardando…' : bitacoraStep === 'p2' ? 'Continuar' : 'Terminar'}
              {/* La flecha, ícono y no letra (15 dic 2026): en el iPhone, con el texto partido en dos renglones, la «→» de la fuente se dibujaba como una raya a lo ancho del botón. */}
              <ArrowRight size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    
      {/* El permiso final usa el mismo tablero de decisiones. */}
      {bitacoraStep === 'compartir' && (
        <div className="bitacora-escritorio-escritura bitacora-escritorio-escritura--sin-campo">
          <div className="bitacora-escritorio-escritura__zocalo">
            <button type="button" disabled={bitacoraSubmitting} onClick={declinarPaso} className="bitacora-escritorio-escritura__salida">
              {etiquetaDeSalida}
            </button>
            <button type="button" disabled={avanceDeshabilitado} onClick={avanzarPaso} className="cabina-escritura-accion">
              {etiquetaDeAvance}
              {/* La flecha, ícono y no letra (15 dic 2026): en el iPhone, con el texto partido en dos renglones, la «→» de la fuente se dibujaba como una raya a lo ancho del botón. */}
              <ArrowRight size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      </motion.div>
    </AnimatePresence>
  );

  // El cuaderno en el vestíbulo sideral (Carlos, 26 nov 2026): abierto desde
  // «Hilar mi memoria», la Memoria se dibuja sola, sin la ventana del método
  // (ni póster, ni cabina, ni cierre): el vestíbulo pone el manto estelar, el
  // perímetro y la flecha de regreso. Lo demás —el regreso, la última
  // pregunta— sigue en la ventana de siempre, dentro del mismo perímetro.
  // En teléfono no (Carlos, 27 nov 2026: «antes ya funcionaba bien»): ahí la
  // Memoria es la ventana de siempre, con la bandeja de vidrio translúcida
  // encima de la constelación, como antes del 26 nov. La columna sólida que
  // la sustituyó fue un error. El gato en la cabina del regreso sigue igual.
  // El cuaderno del teléfono a la vista, con «Salir de #Miniversos» al pie: el
  // mismo orden con que se escoge la vista de la ventana (10 dic 2026).
  const cuadernoConSalida = enPantallaChica && !checking
    && !(l1Done && l2NarrativeOpened && !l2ConvDone && convQuestion !== null)
    && !ultimaPreguntaOpen && holograficoOpen && !bitacoraOpen;
  const vistaCuadernoEnElVestibulo = enElVestibulo && !enPantallaChica && open && !checking
    && !(l1Done && l2NarrativeOpened && !l2ConvDone && convQuestion !== null)
    && !ultimaPreguntaOpen && holograficoOpen && !bitacoraOpen;
  const cuadernoHolografico = (
                    <CuadernoHolografico
                      enElVestibulo={enElVestibulo && vistaCuadernoEnElVestibulo}
                      bloqueQuieto={Boolean(pozoAlCuaderno)}
                      /* De vuelta de la ficha por la flecha (teléfono): sin la
                         pantallita hasta tocar una esfera (10 dic 2026). */
                      sinPantallitaAlLlegar={cuadernoSinPantallita}
                      /* «Salir de #Miniversos», al pie (teléfono, 10 dic 2026). */
                      onSalir={enPantallaChica ? handleClose : null}
                      onPedirPalabra={pedirPalabraDesdeElPozo}
                      portal={portal}
                      onDownloadSouvenir={l3Rec?.step3 ? handleDownloadSouvenir : null}
                      souvenirGenerando={isSouvenirGenerating}
                      isMobileViewport={isMobileViewport}
                      readOnly={bitacoraCompleted || !bitacoraAvailable || !enPantallaChica}
                      bloqueEnLaCabina={!enPantallaChica}
                      alFondoDelPozo={enElPozo}
                      /* El día del regreso, en escritorio, de este lado solo
                         el título y el póster oscuro (Carlos, 19 nov 2026). */
                      soloElTitulo={regresoEnEscritorio}
                      /* En teléfono no hay gato a un lado que dé el aviso de
                         la espera: lo da el bloque morado, al pie de la
                         Memoria (Carlos, 15 nov 2026). */
                      /* El bloque morado de la espera es un acordeón, como el
                         de otra forma (Carlos, 16 nov 2026): cerrado enseña el
                         nombre de la forma y un renglón; desplegado, la
                         instrucción y solo lo que falte pedir. Si el número ya
                         se dejó en la tarjeta, aquí no se vuelve a pedir; si el
                         recuerdo ya se bajó, no se vuelve a ofrecer. */
                      /* En escritorio el bloque es el mismo (Carlos, 17 nov
                         2026: «en el escritorio también necesitamos ver la
                         homogeneidad»; «repartir la información del copy para
                         que no se repita lo que hay en el bloque morado y en el
                         globo del gato»). Allá el gato dice lo que viene —los
                         tres días y el aviso— y el bloque guarda lo de la
                         forma: cómo quedó la escena y el recuerdo. */
                      /* 18 nov 2026 (Carlos): el globo queda para el día del
                         regreso, así que en escritorio el bloque vuelve a ser
                         el de teléfono —la instrucción, el número y el
                         recuerdo—. Y el día del regreso el bloque sigue ahí,
                         con la ceja «El Regreso»: el nombre de la forma ya no
                         queda suelto fuera de él, y el recuerdo deja el pie de
                         la cabina para vivir en el bloque, como en la espera. */
                      avisoDeEspera={!bitacoraCompleted ? {
                        regreso: !!bitacoraAvailable,
                        /* Sin el renglón «La obra sigue en ti.»: esa frase es el
                           botón del bloque, en teléfono y en escritorio (Carlos,
                           30 nov 2026). */
                        titulo: null,
                        /* Carlos, 27 nov 2026: ya no repite lo de la tarjeta
                           «Tres días»; dice si se puede seguir en el celular.
                           Hoy la caja solo pide WhatsApp; el correo queda para
                           los avisos viejos de la fase 2. */
                        /* Desde el principio, el temporizador (Carlos, 2 dic 2026,
                           noche: «no tenemos que enseñar "Cuando vuelve la pregunta
                           te escribo…" en ese bloque […] porque el mensaje se repite
                           en el recuadro»). Sin fecha todavía, los textos de antes.
                           El 9 dic 2026 el temporizador sale (Carlos: «va a ser más
                           contundente cuando el usuario lo descubra por sí mismo en
                           el área de la réplica»): con fecha, el bloque no dice nada
                           aquí; los tres días ya están en la línea. */
                        instruccion: bitacoraAvailable || fechaVigenteDelRegreso ? null
                          : bitacoraConsented
                            ? (avisoCanal === 'correo'
                              ? `En tres días, una nueva pregunta volverá a buscarte. ${avisoDoneHint}`
                              : esTelefono ? dramaturgy.esperaWhatsAppTelefono : dramaturgy.esperaWhatsAppEscritorio)
                            : souvenirDeliveredAt ? dramaturgy.esperaConRecordatorio : dramaturgy.bambalinasCajaTexto,
                        /* «Seguir en mi compu / celular» se quitó (Carlos, 27
                           nov 2026): iniciar sesión no lleva el recorrido a
                           otro aparato (las lecturas van por anon_id), así que
                           el botón prometía algo que no pasa. Vuelve el
                           refuerzo de antes: el número o el recuerdo. */
                        /* Sin «Mientras tanto, toca otra esfera…»: se repetía y el
                           bloque ya tiene el temporizador (Carlos, 2 dic 2026,
                           noche: «Sí, quítala»). */
                        pista: null,
                        /* Maquetas de Carlos (27–28 nov 2026): la pista va al
                           final, debajo de la salida. La salida dice «La obra
                           sigue en ti…» en teléfono y en escritorio (Carlos, 30
                           nov 2026: «es un CTA que solo funciona en el recuadro
                           morado del cuaderno […] como CTA de la forma que está
                           en espera de la pregunta diferida»; antes escritorio
                           decía «Conoce este miniverso»). */
                        /* «La obra sigue en ti…» es para la primera vez, para que se
                           sepa que esto continúa; después, «Volver al miniverso»
                           (Carlos, 2 dic 2026, noche: «ya no hay que
                           reconfirmárselo»). La marca la pone MemoriaSola al abrir
                           la ficha desde este bloque. */
                        /* Desde el 9 dic 2026, «Abrir en #Miniversos» (Carlos, con
                           DevTools): «La obra sigue en ti» se fue a la tarjeta. La
                           segunda vez sigue «Entrar a #Miniversos». */
                        salida: lsRead(portal).volver_al_miniverso ? 'Entra a su miniverso' : 'Vuelve a su miniverso',
                        pistaAlFinal: true,
                        /* Solo en este bloque (Carlos, 30 nov 2026, noche): con
                           el número dado ya no se insiste con el recordatorio,
                           y con el recordatorio bajado ya no se pide el número.
                           La caja de la tarjeta sigue como estaba. */
                        telefono: bitacoraConsented || bitacoraAvailable || souvenirDeliveredAt ? null : {
                          valor: phoneInput,
                          onCambio: setPhoneInput,
                          onEnviar: () => { if (phoneInput.trim().length >= 8) void handleBitacoraConsent('whatsapp', phoneInput.trim()); },
                          placeholder: dramaturgy.bambalinasCajaPlaceholder,
                          boton: dramaturgy.bambalinasCajaAvisar,
                        },
                        /* El recordatorio ya no va en el cuaderno (Carlos, 9 dic
                           2026: «ya no hay que insistir con el llevarme el
                           recordatorio porque ese ya lo tenemos en la tarjeta de
                           tras bambalinas, que ahora ya es accesible con el botón
                           de retorno»). La caja de la tarjeta lo sigue dando, y
                           también el nuevo cuando otra forma movió la fecha. */
                        recuerdo: null,
                      } : null}
                      onStartBitacora={() => { setHolograficoOpen(false); setBitacoraOpen(true); }}
                      /* «Explorar miniverso», en la bandeja del bloque morado:
                         vuelve a la ficha (Carlos, 24 nov 2026). */
                      onExplorarMiniverso={onExplorarMiniverso ?? handleClose}
                      huellaOpen={huellaOpen}
                      onHuellaOpenChange={setHuellaOpen}
                      /* «Pasar al acto final» de la ficha de la forma cumplida, en el
                         cuaderno, va al acto final como desde el pozo, con el
                         telón (1 dic 2026); sin los globos del gato (14 nov). */
                      onUltimaPregunta={(carga) => pasarDelPozoAlActoFinal(carga, { conTelon: true, desdeElCuaderno: true })}
                      ultimaPreguntaVista={ultimaPreguntaVista}
                      regresoRecien={regresoRecien}
                      recommendedFormatId={l3Rec?.recommended_format_id ?? null}
                      /* Desde el vestíbulo la ficha se abre ahí mismo, también
                         en el teléfono (una sola ficha, 9 dic 2026): avisa que
                         ya quedó resuelto, para que el cuaderno no navegue. */
                      onNavigate={(showcaseId) => { if (enElVestibulo) { onNavigateToRecommendation?.(showcaseId); return true; } setHolograficoOpen(false); handleClose(); onNavigateToRecommendation?.(showcaseId); return false; }}
                      /* En Desktop este modal vive DENTRO de la vitrina de
                         Transmedia.jsx: cerrarlo a él no cierra la vitrina, que
                         se queda encima con el `overflow-hidden` puesto en el
                         body, así que el salto al acto final ocurre pero no se
                         ve. onBeforeNavigate (handleCloseShowcase) libera las
                         dos cosas. Mismo patrón que el CTA del Apuntador en
                         RelatedReadingTooltipButton (Carlos, 21 sep 2026). */
                      onGoToSite={(hash) => {
                        setHuellaOpen(false);
                        handleClose();
                        onBeforeNavigate?.();
                        navigate(hash ? { pathname: '/', hash } : '/');
                      }}
                      onPosterChange={setHolograficoPoster}
                      onBrilloDelLazo={setPosterDelCuadernoALaVista}
                      onRequireLogin={onRequireLogin}
                    />
  );

  const modal = (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={modalRef}
          role="dialog"
          aria-modal="false"
          aria-labelledby="resonance-modal-title"
          className={`z-50 flex flex-col overflow-hidden lg:absolute lg:inset-0 lg:flex-row lg:rounded-[2.5rem] ${
            enPantallaChica ? 'fixed inset-0' : 'absolute inset-0 rounded-[2.5rem]'
          }`}
          style={enPantallaChica ? { height: '100dvh' } : undefined}
          initial={sinFundidoAlLlegar ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          {/* Bloom background */}
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background: `radial-gradient(ellipse 160% 45% at 50% -5%, ${activeBloom[0]}, ${activeBloom[1]} 40%, transparent 65%), rgb(5,3,9)`,
            }}
          />

          {confettiBursts.map((burst) => (
            <ConfettiBurst key={burst.id} x={burst.x} y={burst.y} />
          ))}

          {/* Botón cerrar. Bajo la barra de estado del iPhone (la app
              instalada dibuja debajo de ella): a 1 rem quedaba tapado por la
              batería y no había cómo salir del cuaderno (Carlos, 10 dic 2026:
              «en mi iPhone no se alcanza a ver la salida»). En el cuaderno del
              teléfono ya no va: ahí sale «Salir de #Miniversos», al pie (Carlos,
              10 dic 2026: «Quita el ✓, deja solo Salir del miniverso»). En las
              otras pantallas de esta ventana (la cabina del regreso, las
              preguntas) sigue siendo la salida. */}
          {cuadernoConSalida || (hayCaida && !caidaHecha) ? null : (
          <button
            data-cerrar-la-ventana
            type="button"
            onClick={handleClose}
            className="absolute right-4 z-30 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/35 text-base text-slate-300 backdrop-blur-md transition hover:border-white/35 hover:text-white"
            style={{ top: 'calc(env(safe-area-inset-top, 0px) + 1rem)' }}
            aria-label="Cerrar"
          >
            <Check size={18} />
          </button>
          )}

          {import.meta.env.DEV && (
            <div className="absolute left-4 top-4 z-30 flex items-center gap-2">
              <button
                type="button"
                onClick={handleDevResetJourney}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-amber-300/35 bg-black/55 px-3 text-[0.62rem] uppercase tracking-[0.14em] text-amber-100/90 backdrop-blur-md transition hover:border-amber-300/60 hover:bg-black/70"
                aria-label={`Reiniciar recorrido de ${portal}`}
              >
                <RotateCcw size={14} />
                <span className="hidden sm:inline">DEV · Reiniciar</span>
              </button>
              <button
                type="button"
                onClick={handleDevSkipToL3}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-cyan-300/35 bg-black/55 px-3 text-[0.62rem] uppercase tracking-[0.14em] text-cyan-100/90 backdrop-blur-md transition hover:border-cyan-300/60 hover:bg-black/70"
                aria-label={`Saltar L1, dispositivo y L2 en ${portal}`}
              >
                <FastForward size={14} />
                <span className="hidden sm:inline">DEV · Saltar a L3</span>
              </button>
            </div>
          )}

          {/* ── Columna izquierda ── */}
          <div className="relative min-w-0 flex-1 overflow-hidden">
            {/* Poster en mobile (fondo con fade) */}
            {/* Con la Memoria abierta, el fondo es el de la forma al centro de
                la constelación, no el de la propia (Carlos, 24 nov 2026: «cada
                vez que se cambia el fondo de la constelación, permanece el de
                la forma inicial»). Se funde al cambiar. */}
            <FondoQueSeFunde
              url={holograficoOpen ? (PORTAL_POSTER[holograficoPoster] ?? poster) : poster}
              className="absolute inset-0 lg:hidden transition-opacity duration-500"
              opacidad={holograficoOpen && enPantallaChica && !posterDelCuadernoALaVista ? 0 : (l2NarrativeOpened && convQuestion !== null && !l2ConvDone) ? 0.1 : 0.5}
            />
            {/* Desktop conserva dos columnas: el póster vive detrás del
                formulario izquierdo, con el mismo oscurecimiento progresivo
                que protege la lectura en móvil. Al fondo del pozo la
                constelación se apaga y el póster de la forma sube (Carlos,
                18 nov 2026: «aparezca más nítida la imagen de fondo que
                corresponde a la forma»). */}
            <FondoQueSeFunde
              url={holograficoOpen ? (PORTAL_POSTER[holograficoPoster] ?? poster) : poster}
              className="absolute inset-0 hidden lg:block transition-opacity duration-1000"
              data-poster-del-pozo={enElPozo ? 'nitido' : undefined}
              opacidad={(l2NarrativeOpened && convQuestion !== null && !l2ConvDone) ? 0.08 : enElPozo ? 0.92 : 0.42}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 lg:hidden"
              style={{ background: 'linear-gradient(180deg, rgba(5,3,9,0.28) 0%, rgba(5,3,9,0.60) 45%, rgba(5,3,9,0.92) 100%)' }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 hidden lg:block transition-opacity duration-1000"
              style={{ background: 'linear-gradient(180deg, rgba(5,3,9,0.34) 0%, rgba(5,3,9,0.76) 43%, rgba(5,3,9,0.98) 100%)', opacity: enElPozo ? 0 : 1 }}
            />
            {/* Al fondo del pozo, un velo más ligero: arriba deja ver el
                póster y abajo oscurece lo justo para leer la ceja, el nombre
                y la frase. */}
            <div
              aria-hidden="true"
              className="absolute inset-0 hidden lg:block transition-opacity duration-1000"
              style={{ background: 'linear-gradient(180deg, rgba(5,3,9,0.04) 0%, rgba(5,3,9,0.12) 40%, rgba(5,3,9,0.62) 68%, rgba(5,3,9,0.9) 100%)', opacity: enElPozo ? 1 : 0 }}
            />

            <div className="relative z-10 h-full overflow-y-auto">
              <AnimatePresence mode="wait">
                {checking ? (
                  /* ── Verificando respuestas anteriores ── */
                  <motion.div
                    key="checking"
                    className="flex h-full items-center justify-center px-8 py-16"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="flex flex-col items-center gap-3">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/10 border-t-white/50" />
                      <p className="text-xs uppercase tracking-[0.25em] text-white/30">Cargando tu progreso</p>
                    </div>
                  </motion.div>
                ) : l1Done && l2NarrativeOpened && !l2ConvDone && convQuestion !== null ? (
                  /* ── Nivel 2: conversación post-experiencia ── */
                  <motion.div
                    key="l2-conversation"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div aria-hidden="true" className="h-16 sm:h-24 lg:hidden" />

                    {/* Desktop: pregunta prominente */}
                    <div className="hidden lg:block lg:px-10 lg:pb-5 lg:pt-14">
                      <p className="mb-3 text-[0.62rem] uppercase tracking-[0.32em] text-white/50">
                        Nivel 2 · Contacto con la experiencia
                      </p>
                      {convLoading && !convQuestion ? (
                        <div className="flex items-center gap-3">
                          <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/10 border-t-white/50" />
                          <p className="text-sm text-slate-400/70">Procesando tu experiencia…</p>
                        </div>
                      ) : (
                        <p
                          className="font-display leading-snug question-voice"
                          style={{ fontSize: 'clamp(1.3rem, 2.3vw, 2.1rem)' }}
                        >
                          {convQuestion}
                        </p>
                      )}
                    </div>

                    <div
                      aria-hidden="true"
                      className="hidden lg:block mx-8 mb-5 h-px question-divider-voice"
                    />

                    <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-5 lg:pb-10 lg:px-10">
                      <div className="space-y-3">
                        {/* Mobile: pregunta */}
                        <div className="lg:hidden">
                          <div className="space-y-2">
                            <div className="inline-flex rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[0.62rem] uppercase tracking-[0.32em] text-white/70">
                              {convTurn > 0 ? `Turno ${convTurn}` : 'Nivel 2'}
                            </div>
                            {convLoading && !convQuestion ? (
                              <div className="flex items-center gap-2 py-2">
                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/10 border-t-white/50" />
                                <p className="text-sm text-slate-400/70">Procesando…</p>
                              </div>
                            ) : (
                              <h3 className="font-display text-2xl leading-tight tracking-tight question-voice">
                                {convQuestion}
                              </h3>
                            )}
                          </div>
                        </div>

                        {convError ? (
                          <div className="space-y-3 text-center">
                            <p className="text-xs text-slate-400/80">
                              No pudimos conectar con el servidor. Intenta de nuevo.
                            </p>
                            <button
                              type="button"
                              onClick={() => { lsPatch(portal, { l2_conv_error: false }); void callL2Turn(); }}
                              className="relative w-full rounded-full border border-purple-500/70 px-4 py-2.5 text-xs uppercase tracking-[0.25em] text-purple-100 transition hover:bg-purple-500/20"
                            >
                              Reintentar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                lsPatch(portal, { l2_narrative_opened: false });
                                setL2NarrativeOpened(false);
                              }}
                              className="w-full py-1 text-center text-xs text-slate-500/70 transition hover:text-slate-300/70"
                            >
                              Volver al dashboard →
                            </button>
                          </div>
                        ) : convQuestion ? (
                          <>
                            <textarea
                              value={convAnswer}
                              onChange={(e) => setConvAnswer(e.target.value)}
                              rows={4}
                              disabled={convLoading}
                              className="form-surface w-full resize-none px-3 py-2 text-sm"
                              placeholder="Escribe lo que puedas, aunque sea poco…"
                            />
                            <button
                              type="button"
                              disabled={convLoading || !convAnswer.trim()}
                              onClick={() => void callL2Turn(convAnswer.trim())}
                              className="relative w-full rounded-full border border-purple-400/80 bg-purple-600/30 px-4 py-3 text-xs uppercase tracking-[0.25em] text-white backdrop-blur-sm shadow-[0_8px_32px_rgba(67,56,202,0.5)] transition hover:bg-purple-500/45 disabled:opacity-40"
                            >
                              {convLoading ? 'Procesando…' : 'Continuar'}
                            </button>
                            <button
                              type="button"
                              disabled={convLoading}
                              onClick={() => void callL2Turn(null, true)}
                              className="w-full py-1.5 text-center text-xs text-slate-400/80 transition hover:text-slate-200 disabled:opacity-40"
                            >
                              Nada de esto se movió esta vez. Continuar →
                            </button>
                          </>
                        ) : null}
                      </div>
                    </div>
                  </motion.div>
                ) : ultimaPreguntaOpen ? (
                  /* ── La última pregunta del gato (escritorio): la hoja a la izquierda,
                     el gato encendido a la derecha. En móvil va en su capa, abajo. ── */
                  <motion.div
                    key="ultima-pregunta"
                    className="hidden h-full lg:flex lg:items-center"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className="w-full px-8 py-14">
                      <div className="mx-auto w-full max-w-[34rem]">
                        <p className="text-[0.6rem] uppercase tracking-[0.3em] text-slate-400/70">Memoria holográfica · {dramaturgy.form}</p>
                        <p className="ultima-pregunta__titulo mt-3">El gato te lleva al acto final</p>
                        <div className="mt-6">{renderUltimaPregunta('escritorio')}</div>
                      </div>
                    </div>
                  </motion.div>
                ) : (holograficoOpen || regresoEnEscritorio) ? (
                  /* ── Memoria holográfica: lo que queda después de En escena ── */
                  <motion.div
                    key="holografico"
                    className="h-full"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    {cuadernoHolografico}
                  </motion.div>
                ) : bitacoraOpen ? (
                  /* ── El regreso en teléfono: la cabina se dibuja en su propia
                     capa, anclada a la pantalla (ver el final del componente).
                     En escritorio este lado conserva la constelación y la
                     respuesta vive a la derecha, con el gato. ── */
                  <motion.div key="bitacora-questions" className="h-full" />
                ) : l1Done ? (
                  /* ── Dashboard de viaje ── */
                  <motion.div
                    key="dashboard"
                    className="flex flex-col gap-5 px-6 pb-8 pt-10 lg:px-8 lg:pt-10"
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.4 }}
                  >
                    {/* Título accesible del diálogo — el copy visual ya vive
                        fusionado dentro de la tarjeta activa de cada nivel,
                        no duplicado aquí arriba (Carlos, 2026-08-27). */}
                    <h2 id="resonance-modal-title" className="sr-only">
                      {dashboardLevels.find((lvl) => lvl.num === dashboardActiveLevel)?.title}
                    </h2>

                    {/* Niveles */}
                    <div className="relative flex flex-col gap-0">

                      {orderedDashboardLevels.map((level, i) => {
                        const Icon = level.icon;
                        const isL1 = level.num === 1;
                        const isL2 = level.num === 2;
                        const isL3 = level.num === 3;
                        // l3RecSeen: la recomendación ya fue recibida → congela el acordeón y muestra coleccionable
                        // bitacoraCompleted: el usuario cerró la bitácora → pone el círculo en verde
                        const l3RecSeen    = isL3 && Boolean(l3Rec?.step3) && !l3Rec?.error;
                        const isCompleted  = isL1 || (isL2 && (l1ChipDone || l2ConvDone)) || (isL3 && bitacoraCompleted);
                        const isAvailable  = (isL2 && !l1ChipDone) || (isL3 && l2ConvDone && !bitacoraCompleted);
                        const isSelected   = dashboardActiveLevel === level.num;
                        const levelIsOpen  = isSelected && (
                          isL1 ||
                          isL2 ||
                          (isL3 && l2ConvDone)
                        );
                        const canSelect    = isL1 || isL2 || (isL3 && l2ConvDone);
                        const handleSelect = () => {
                          if (!canSelect) return;
                          selectDashboardLevel(level.num);
                          if (isL2 && !l1ChipDone && !l2NarrativeOpened) {
                            handleOpenCalibrationQuestion();
                            return;
                          }
                          if (isL3 && !l3RecSeen && !bitacoraCompleted) fetchL3Recommendation();
                        };

                        return (
                          <motion.div
                            key={level.num}
                            layout
                            className="flex items-start py-2"
                            initial={{ opacity: 0, x: -12 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{
                              layout: { type: 'spring', stiffness: 300, damping: 30 },
                              opacity: { delay: 0.08 + i * 0.06, duration: 0.25 },
                              x: { delay: 0.08 + i * 0.06, duration: 0.25 },
                            }}
                          >
                            {/* Card con acordeón */}
                            <div
                              role={canSelect ? 'button' : undefined}
                              tabIndex={canSelect ? 0 : undefined}
                              onClick={canSelect ? handleSelect : undefined}
                              onKeyDown={canSelect ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSelect(); } } : undefined}
                              className={`relative grid min-w-0 flex-1 grid-cols-[3.5rem_minmax(0,1fr)] gap-x-3 gap-y-2 rounded-2xl border px-4 py-4 pb-7 transition-colors lg:grid-cols-[4.5rem_minmax(0,1fr)_auto] lg:gap-x-4 ${canSelect ? 'cursor-pointer' : ''} ${
                              /* La escena activa ya no se anuncia con una etiqueta en la
                                 esquina: la lleva el bloque entero (Carlos, 18 sep 2026).
                                 Está contenida, no señalada. */
                              isAvailable
                                ? 'border-sky-400/50 bg-sky-500/[0.07] shadow-[0_0_28px_rgba(56,189,248,0.18)]'
                                : isSelected
                                ? 'border-purple-300/45 bg-black/60 shadow-[0_0_20px_rgba(168,85,247,0.10)]'
                                : isCompleted
                                ? 'border-white/20 bg-black/55'
                                : 'border-white/[0.08] bg-black/35'
                            }`}>
                              {/* La pastilla ya no anuncia el estado —eso lo hace el bloque—,
                                  así que baja a la esquina y pierde el latido, que se fue al
                                  icono. Se queda para nombrar lo que se ve. Decía «Escena
                                  activa», que chocaba con el nodo «En escena» de la línea de
                                  la forma (Carlos, 27 oct 2026). */}
                              {isAvailable && (
                                <span className="pointer-events-none absolute bottom-2 right-3 text-[0.52rem] uppercase tracking-[0.16em] text-sky-200/70">
                                  Aquí vas
                                </span>
                              )}

                              {/* Fila cabecera — siempre visible */}
                              <div className="contents">
                                {/* Ícono */}
                                {/* El icono es lo que late. Antes latía el puntito de la
                                    pastilla, que además era lo único que decía "aquí vas":
                                    ahora el pulso está en lo que representa la fase. */}
                                <div className={`row-span-2 flex h-14 w-14 shrink-0 items-center justify-center rounded-full lg:h-[4.5rem] lg:w-[4.5rem] ${
                                  isAvailable ? 'animate-pulse ' : ''
                                }${
                                  isCompleted
                                    ? `bg-gradient-to-br ${gradient} shadow-[0_0_10px_rgba(0,0,0,0.25)]`
                                    : isAvailable
                                      ? 'border border-sky-300/50 bg-sky-500/10 shadow-[0_0_18px_rgba(56,189,248,0.35)]'
                                      : 'border border-white/8 bg-black/25'
                                  }`}>
                                  {isCompleted || isAvailable
                                    ? <Icon className="h-6 w-6 text-white lg:h-8 lg:w-8" />
                                    : <Lock className="h-5 w-5 text-white/20 lg:h-7 lg:w-7" />
                                  }
                                </div>

                                {/* Texto */}
                                <div className="flex min-h-14 min-w-0 flex-1 items-center self-center lg:min-h-[4.5rem]">
                                  <div className="min-w-0 space-y-1">
                                    <p className={`text-[0.56rem] uppercase tracking-[0.18em] ${
                                      isCompleted || isAvailable ? 'text-slate-400/70' : 'text-white/20'
                                    }`}>
                                      {level.eyebrow}
                                    </p>
                                    <p className={`font-display text-base leading-tight ${
                                      isCompleted || isAvailable ? 'text-white' : 'text-white/30'
                                    }`}>
                                      {level.title}
                                    </p>
                                    {isL1 && (
                                      <p className="text-xs leading-relaxed text-slate-300/75">
                                        {level.desc.replace(/^✓\s*/, '')}
                                      </p>
                                    )}
                                    {/* La descripción es el anzuelo de la fase cerrada. Al
                                        abrirla estorba: la pregunta, que va abajo y en grande,
                                        dice lo mismo mejor (Carlos, 18 sep 2026). */}
                                    {isL2 && !l1ChipDone && !levelIsOpen && (
                                      <p className="text-xs leading-relaxed text-slate-300/75">
                                        {l2q?.preview}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                {/* Badge + chevron */}
                                <div className={`${isAvailable ? 'flex' : 'hidden lg:flex'} col-start-2 row-start-2 shrink-0 items-center gap-1.5 self-start lg:col-start-3 lg:row-start-1 lg:self-center`}>
                                  {isAvailable ? (
                                    <ChevronDown
                                      size={13}
                                      className="text-white/30"
                                    />
                                  ) : !isCompleted ? (
                                    <Lock size={11} className="text-white/[0.18]" />
                                  ) : null}
                                </div>
                              </div>

                              {/* Cuerpo colapsable */}
                              <AnimatePresence initial={false}>
                                {levelIsOpen && (
                                  <motion.div
                                    key="body"
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                                    /* El cuerpo ocupa la tarjeta entera, como ya hacía en
                                       móvil. En escritorio arrancaba en la segunda columna
                                       para alinearse con el título, y eso dejaba muertos los
                                       4.5 rem del icono más su gap: con texto casi no se
                                       nota, pero el video —que mide el ancho de lo que lo
                                       contiene— quedaba empujado unos 44 px a la derecha y
                                       descentrado respecto de su propia tarjeta (Carlos, 21
                                       sep 2026). La cabecera conserva sus columnas. */
                                    className="col-span-full overflow-hidden"
                                  >
                                    <div className="space-y-3 pt-1 lg:pt-0">
                                      {isL1 && (
                                        <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm leading-relaxed text-slate-200/90">
                                          {l1Acknowledgment || 'Tu primera intuición quedó registrada.'}
                                        </p>
                                      )}

                                      {isL2 && !l1ChipDone && l2q && (
                                        <div className="space-y-3 pt-1">
                                          <p className="font-display text-2xl leading-snug question-voice lg:text-[1.75rem]">
                                            {l2q.question}
                                          </p>
                                          <div className="flex flex-wrap gap-1.5">
                                            {l2q.options.map((opt) => (
                                              <button
                                                key={opt}
                                                type="button"
                                                onClick={(event) => {
                                                  event.stopPropagation();
                                                  void handleExpectativaSelect(opt);
                                                }}
                                                disabled={l2Submitting}
                                                className={`rounded-full border px-3 py-1.5 text-xs transition disabled:cursor-default ${
                                                  l2Selection === opt
                                                    ? 'border-amber-300/80 bg-amber-500/25 text-amber-50 shadow-[0_0_14px_rgba(251,191,36,0.22)]'
                                                    : 'border-amber-400/30 bg-amber-900/20 text-amber-100/90 hover:border-amber-400/55 hover:bg-amber-900/35 hover:text-amber-50 disabled:opacity-40'
                                                }`}
                                              >
                                                {opt}
                                              </button>
                                            ))}
                                          </div>
                                        </div>
                                      )}

                                      {isL2 && l2Selection && (
                                        <p className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm leading-relaxed text-slate-200/90">
                                          {l2Acknowledgment || buildL2Acknowledgment(portal, l2Selection)}
                                        </p>
                                      )}

                                      {/* La entrada se ofrece mientras no haya sello (D-69): quien
                                          salió antes del gesto vuelve a la escena, no se queda fuera. */}
                                      {isL2 && l1ChipDone && onOpenNarrative && (!sellado || (CONVERSACION_EN_EL_DISPOSITIVO.has(portal) && !l2ConvDone)) && (
                                        <motion.div
                                          className="flex flex-col items-center px-2 pb-1 pt-2 text-center"
                                          initial={{ opacity: 0, scale: 0.97, y: 8 }}
                                          animate={{ opacity: 1, scale: 1, y: 0 }}
                                          transition={{ type: 'spring', stiffness: 210, damping: 22 }}
                                        >
                                          <p className="font-display text-lg uppercase leading-tight tracking-[0.1em] text-amber-100">
                                            {(l2NarrativeOpened || sellado) ? `${dramaturgy.form} sigue en escena` : `${dramaturgy.form} entra en escena`}
                                          </p>
                                          <p className="mt-1 max-w-[30ch] text-xs leading-relaxed text-slate-300/75">
                                            {sellado
                                              ? 'La conversación quedó abierta en la escena. Vuelve para terminarla.'
                                              : l2NarrativeOpened
                                                ? 'Saliste antes del gesto. La forma queda abierta donde la dejaste.'
                                                : (dramaturgy.entranceDesc ?? dramaturgy.entranceCoda)}
                                          </p>
                                          {/* La esfera es el botón y el texto su pista (Carlos, 11 oct 2026).
                                              El emblema redondo de la forma, el del libreto holográfico, late;
                                              sustituye a la moneda del GAToken, que giraba. */}
                                          <motion.button
                                            type="button"
                                            onClick={(event) => {
                                              event.stopPropagation();
                                              handleOpenNarrativeExperience();
                                            }}
                                            className="flex w-full flex-col items-center gap-3 pt-4 transition active:scale-[0.98]"
                                            whileHover={{ scale: 1.03 }}
                                            aria-label={(l2NarrativeOpened || sellado) ? 'Volver a la escena' : 'Habitar la forma'}
                                          >
                                            <span
                                              className="relative block h-24 w-24 overflow-hidden rounded-full bg-black ring-2 ring-white/25 lg:h-28 lg:w-28 motion-safe:animate-[latido_3.2s_ease-in-out_infinite]"
                                              style={{ boxShadow: '0 0 60px rgba(0,0,0,0.55)' }}
                                            >
                                              <img
                                                src={PORTAL_EMBLEM_URL[portal] ?? PORTAL_EMBLEM_URL.obra}
                                                alt=""
                                                className="absolute h-[104%] w-[104%] max-w-none object-cover"
                                                style={{ left: '-2%', top: '-2%' }}
                                              />
                                              <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_-16px_-18px_28px_rgba(0,0,0,0.42),inset_10px_9px_18px_rgba(255,255,255,0.14)]" />
                                            </span>
                                            <span className="text-sm font-semibold tracking-wide text-amber-200">
                                              {(l2NarrativeOpened || sellado) ? 'Volver a la escena' : 'Habitar la forma'}
                                            </span>
                                          </motion.button>
                                        </motion.div>
                                      )}

                                      {isL3 && enElFoco}
                                      {isL2 && l2ConvDone && !escenaTerminada && (
                                        <div className="flex flex-col gap-4">
                                          {convCierre && (
                                            <p data-pregunta-de-cierre className="font-display text-lg leading-snug question-voice">
                                              {convCierre}
                                            </p>
                                          )}
                                          <div className="flex items-center gap-2 text-sm text-slate-300 lg:text-xs">
                                            <Check size={12} className="shrink-0 text-emerald-400/70" />
                                            <span className="italic">Conversación completada</span>
                                          </div>
                                          {/* El emblema es siempre lo último: regresa a donde la persona
                                              estaba (Carlos, 11 oct 2026). Nunca en un momento intermedio. */}
                                          <button
                                            type="button"
                                            onClick={(event) => { event.stopPropagation(); terminarEscena(); }}
                                            className="flex w-full flex-col items-center gap-2 pt-1 transition active:scale-[0.98]"
                                            aria-label="Terminar la escena"
                                          >
                                            <span className="relative block h-16 w-16 overflow-hidden rounded-full bg-black ring-2 ring-white/25" style={{ boxShadow: '0 0 40px rgba(0,0,0,0.5)' }}>
                                              <img src={PORTAL_EMBLEM_URL[portal] ?? PORTAL_EMBLEM_URL.obra} alt="" className="absolute h-[104%] w-[104%] max-w-none object-cover" style={{ left: '-2%', top: '-2%' }} />
                                              <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_-10px_-12px_20px_rgba(0,0,0,0.48),inset_7px_7px_13px_rgba(255,255,255,0.12)]" />
                                            </span>
                                            <span className="text-sm font-semibold tracking-wide text-amber-200">Terminar la escena</span>
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>

                    {/* Footer privacidad */}
                    <div className="flex items-start gap-3 rounded-2xl border border-white/10 bg-black/40 px-4 py-3.5">
                      <ShieldCheck size={16} className="mt-0.5 shrink-0 text-slate-300/80" />
                      <p className="text-xs leading-relaxed text-slate-300/80">
                        {/* La línea del procesamiento externo la decidió Carlos el 8 sep
                            2026 (handoff §3.1): el aviso anterior no cubría que lo escrito
                            sale del sitio para poder devolverse. Sin nombrar tecnología ni
                            proveedores, según la regla de copy del proyecto. */}
                        Lo que escribes se procesa fuera de este sitio para poder devolvértelo.
                        Es anónimo y se usa solo con fines de investigación.{' '}
                        <span className="text-purple-300/90">Gracias por ser parte de este experimento colectivo.</span>
                      </p>
                    </div>
                  </motion.div>
                ) : (
                  /* ── Formulario Nivel 1 ── */
                  <motion.div
                    key="form"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    {/* Spacer mobile (poster visible arriba) */}
                    <div aria-hidden="true" className="h-32 sm:h-40 lg:hidden" />

                    {/* Desktop: pregunta prominente */}
                    {question ? (
                      <div className="hidden lg:block lg:px-10 lg:pb-5 lg:pt-14 space-y-3">
                        <p
                          className="font-display leading-snug question-voice"
                          style={{ fontSize: 'clamp(1.5rem, 2.6vw, 2.4rem)' }}
                        >
                          {question}
                        </p>
                      </div>
                    ) : (
                      <div aria-hidden="true" className="hidden lg:block lg:h-14" />
                    )}

                    <div
                      aria-hidden="true"
                      className="hidden lg:block mx-8 mb-5 h-px question-divider-voice"
                    />

                    {/* Campos */}
                    <div className="px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-5 lg:pb-10 lg:px-10">
                      <div className="w-full space-y-3">
                        <div className="space-y-0.5 lg:hidden">
                          <h3
                            id="resonance-modal-title"
                            className="font-display text-3xl leading-tight tracking-tight question-voice"
                          >
                            {question ?? 'Formas de habitar'}
                          </h3>
                        </div>

                        <form
                          onSubmit={handleSubmit}
                          className="space-y-2.5"
                        >
                          <div className="space-y-1">
                            <label className="text-xs font-medium text-slate-200">Cómo firmas</label>
                            {firmando || formData.nombre.trim() ? (
                              <input
                                name="nombre"
                                value={formData.nombre}
                                onChange={handleChange}
                                autoFocus={firmando}
                                className="form-surface w-full px-3 py-2 text-sm"
                                placeholder="Tu nombre o seudónimo"
                              />
                            ) : (
                              <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                                <span className="text-sm text-slate-300">Anónimo</span>
                                <button
                                  type="button"
                                  onClick={() => setFirmando(true)}
                                  className="shrink-0 text-[0.7rem] text-purple-200/85 underline underline-offset-4 transition hover:text-white"
                                >
                                  Firmar con mi nombre o seudónimo
                                </button>
                              </div>
                            )}
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-medium text-slate-200">Tu intuición</label>
                            <textarea
                              name="respuesta"
                              value={formData.respuesta}
                              onChange={handleChange}
                              required
                              rows={4}
                              className="form-surface w-full resize-none px-3 py-2 text-sm"
                              placeholder=""
                            />
                          </div>
                          <label className="flex items-start gap-2 pt-1 text-[0.7rem] leading-relaxed text-slate-300/90">
                            <input
                              type="checkbox"
                              checked={researchConsent}
                              onChange={(e) => setResearchConsent(e.target.checked)}
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-white/30 bg-transparent accent-purple-500"
                            />
                            <span>
                              Tus respuestas forman parte de una investigación doctoral sobre cómo se interpretan y se recuerdan las experiencias narrativas. Se guardan sin tu nombre —salvo que decidas firmarlas— y puedes detenerte cuando quieras. Lo que escribes se procesa fuera de este sitio para poder devolvértelo. La investigación la realiza Carlos A. Pérez H. en el marco del doctorado en ICONOS.
                              <br />
                              Entiendo y acepto participar.
                            </span>
                          </label>
                          <button
                            ref={submitBtnRef}
                            type="submit"
                            disabled={submitting || !researchConsent}
                            className="relative w-full rounded-full border border-purple-500/70 px-4 py-2.5 text-xs uppercase tracking-[0.25em] text-purple-100 shadow-[0_15px_45px_rgba(67,56,202,0.45)] transition hover:bg-purple-500/20 disabled:opacity-50"
                          >
                            {submitting ? 'Enviando…' : 'Enviar'}
                          </button>
                        </form>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* ── Columna derecha: gato de la cabina — solo desktop ── */}
          <div
            className="hidden lg:block lg:w-[42%] shrink-0 relative overflow-hidden bg-[rgb(5,3,9)]"
            data-panel-derecho={panelEnOscuro ? 'a-oscuras' : 'encendido'}
            {...(panelEnOscuro ? { inert: '' } : {})}
          >
            {/* El recuerdo, otra vez al alcance (Carlos, 20 sep 2026). Sólo se
                podía descargar dentro de la cascada del clímax y una única vez;
                quien no lo tomara ahí se quedaba sin él para siempre. Aquí, al
                pie de la cabina y con el mismo zócalo del stack, está siempre
                que la Memoria esté abierta. */}
            {regresoEnEscritorio ? (
              <div className="absolute inset-x-5 bottom-6 z-20" data-respuesta-en-la-cabina>
                {instrumentoDeRespuesta}
              </div>
            ) : null}
            {/* Durante la espera el recuerdo ya no va al pie de la cabina: vive
                en el bloque morado, del lado de la constelación (Carlos, 17 nov
                2026). Desde el 18 nov tampoco el día del regreso («del lado de
                la cabina del gato sigue estando el botón viejo para
                descargar»), y esa misma noche tampoco en el pozo (Carlos: «hay
                que quitar el botón de llevarme el recuerdo del lado derecho»).
                En teléfono el pozo conserva el suyo. */}
            {/* La misma presencia permanece en escena: en penumbra mientras
                habla el autor, revelada cuando toma la palabra. */}
            <img
              src={CAT_CABINA_URL}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover object-top transition-all duration-1000"
              style={{
                opacity: cabinaEncendida ? 1 : 0.26,
                filter: cabinaEncendida
                  ? 'brightness(1) saturate(1) contrast(1)'
                  : 'brightness(0.48) saturate(0.65) contrast(1.08)',
              }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 transition-opacity duration-1000"
              style={{
                background: 'radial-gradient(circle at 50% 32%, rgba(82,62,118,0.12), rgba(5,3,9,0.74) 68%, rgba(5,3,9,0.92) 100%)',
                opacity: cabinaEncendida ? 0.08 : 0.4,
              }}
            />
            {/* Campo de estrellas CSS: una capa liviana con screen que deja
                respirar los negros y acompaña la revelación de L3. */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 mix-blend-screen transition-opacity duration-1000"
              style={{ opacity: cabinaEncendida ? 0.96 : 0.72 }}
            >
              <div
                className="star-pulse absolute inset-0"
              />
            </div>
            {/* El fondo del pozo: se trae desde que el regreso se está
                contestando, para que al terminar la cabina se funda con él sin
                esperar la imagen. */}
            {!enPantallaChica && (bitacoraOpen || bitacoraCompleted) ? (
              <div
                aria-hidden="true"
                data-fondo-del-pozo={enElPozo ? 'a-la-vista' : 'en-espera'}
                className="fondo-del-pozo"
                style={{ opacity: enElPozo ? 1 : 0 }}
              >
                <img src={fondoDelPozo} alt="" className="fondo-del-pozo__imagen" />
                <img src={TUNEL_DEL_POZO_INICIO_URL} alt="" hidden />
                <img src={TUNEL_DEL_POZO_URL} alt="" hidden />
              </div>
            ) : null}
            {hayCaida ? laCaida : null}
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-24"
              style={{ background: 'linear-gradient(to right, rgb(5,3,9), transparent)' }}
            />
            {/* La tarjeta del pozo, arriba, sobre la grieta. Llega cuando la
                caída termina. */}
            {enElPozo && centroConMemoria && !cayendo && !caidaEnLaCabina ? (
              <div className="absolute inset-x-5 top-[4.5rem] z-20" hidden={ultimaPreguntaOpen}>
                <LoQueQuedo
                  key={formaAlCentro}
                  enElPozo
                  variante="pozo"
                  gradiente={PORTAL_GRADIENT[formaAlCentro]}
                  portal={formaAlCentro}
                  entry={CATALOG.find((f) => f.key === formaAlCentro)}
                  late={!ultimaPreguntaVista}
                  regresoRecien={regresoRecien}
                  onUltimaPregunta={pasarDelPozoAlActoFinal}
                  onPedirPalabra={pedirPalabraDesdeElPozo}
                  onGoToSite={irAlSitio}
                  grupo={formaAlCentro === portal ? grupoDelRegreso : null}
                />
              </div>
            ) : null}
            {/* El globo, el mismo de la cabina de móvil y con la misma fuente de
                texto (preguntaDelPaso), para que las dos versiones digan
                exactamente lo mismo. Aquí no se transforma en campo —el campo
                vive del otro lado—, así que la pregunta sigue a la vista
                mientras se escribe. */}
            {ultimaPreguntaOpen && (
              <div className="cabina-bubble cabina-bubble--escritorio">
                {momentoActual ? (
                  <>
                    <p className="cabina-bubble__preludio">{momentoActual.preludio}</p>
                    <p className="cabina-bubble__texto">{momentoActual.texto}</p>
                  </>
                ) : null}
              </div>
            )}
            {/* Durante la espera el gato ya no habla: su globo queda para el
                día del regreso (Carlos, 18 nov 2026). El aviso y los tres días
                los dice el bloque morado, a la izquierda. */}
            {bitacoraOpen && (
              <div className="cabina-bubble cabina-bubble--escritorio">
                <p className="cabina-bubble__preludio">La cabina te escucha</p>
                <p className="cabina-bubble__texto" style={{ whiteSpace: 'pre-line' }}>{preguntaDelPaso}</p>
                {instruccionDelPaso ? (
                  <p className="cabina-bubble__instruccion">{instruccionDelPaso}</p>
                ) : null}
              </div>
            )}
            {/* El oscuro no es un negro: es la misma cabina con la luz apagada
                (Carlos, 17 nov 2026: «el oscuro no queda 100% oscuro, es la
                misma cabina del gato, pero con opacidad para que pareciera que
                la luz está apagada»). */}
            <div aria-hidden="true" className="panel-a-oscuras" style={{ opacity: panelEnOscuro ? 1 : 0 }}>
              <img src={CAT_CABINA_URL} alt="" className="panel-a-oscuras__cabina" />
            </div>
          </div>
          {/* Mientras se contesta el regreso en teléfono, las imágenes de la
              caída se van trayendo. */}
          {enPantallaChica && bitacoraOpen ? (
            <div hidden aria-hidden="true">
              <img src={TUNEL_DEL_POZO_INICIO_URL} alt="" />
              <img src={TUNEL_DEL_POZO_URL} alt="" />
              <img src={fondoDelPozo} alt="" />
            </div>
          ) : null}
          {pozoEnTelefono ? (
            <div className="pozo-en-telefono" data-pozo-en-telefono={cayendoEnTelefono ? 'cayendo' : 'al-fondo'} data-pozo-al-cuaderno={pozoAlCuaderno === 'saliendo' ? 'saliendo' : undefined}>
              <div aria-hidden="true" className="fondo-del-pozo">
                <img src={fondoDelPozo} alt="" className="fondo-del-pozo__imagen" />
              </div>
              {hayCaidaEnTelefono ? laCaida : null}
              {!cayendoEnTelefono ? (
                <div className="pozo-en-telefono__contenido torre-del-regreso__fondo--quinta" hidden={ultimaPreguntaOpen}>
                  <LoQueQuedo
                    key={portal}
                    enElPozo
                    variante="pozo"
                    gradiente={PORTAL_GRADIENT[portal]}
                    portal={portal}
                    entry={CATALOG.find((f) => f.key === portal)}
                    late={!ultimaPreguntaVista}
                    regresoRecien={regresoRecien}
                    onUltimaPregunta={pasarDelPozoAlActoFinal}
                    onPedirPalabra={pedirPalabraDesdeElPozo}
                    onGoToSite={irAlSitio}
                    grupo={grupoDelRegreso}
                  />
                  {/* El recuerdo deja el fondo del pozo también en teléfono
                      (Carlos, 19 nov 2026: «en teléfonos se te ha olvidado
                      quitar el botón de descargar la imagen»), como en
                      escritorio desde el 18 nov. Se ofrece en la espera. */}
                </div>
              ) : null}
            </div>
          ) : null}
        </motion.div>
      )}
    </AnimatePresence>
  );

  // En la tarjeta de la galería solo va En el foco, sin ventana ni tablero.
  if (soloEnElFoco) {
    // `pieza` (la ficha como tablero, 30 nov 2026): la misma escena En el
    // foco repartida en dos cuadrantes de la ficha, el video del autor en el
    // espacio de la obra de origen y la caja de los tres días donde se vació
    // el recorrido. Cada instancia enseña solo su pieza (index.css).
    return <div data-en-el-foco-en-la-tarjeta data-pieza={pieza ?? undefined}>{enElFoco}</div>;
  }


  return (
    <>
      {/* Con la cabina del regreso encima, debajo solo quedan las estrellas
          (y no se dibuja dos veces la tarjeta del pozo). Con «Empezar otra
          forma» (1 dic 2026), el cuaderno se dibuja debajo mientras el pozo se
          apaga encima: la ficha queda en el mismo lugar. */}
      {enElVestibulo && (bitacoraOpen || caidaEnLaCabina) && (!pozoAlCuaderno || bitacoraOpen)
        ? null
        : vistaCuadernoEnElVestibulo
          ? cuadernoHolografico
          : enElVestibulo && !enPantallaChica
          /* Fuera del cuaderno, la ventana de siempre, con su marco, en el
             perímetro. Las capas de abajo (la cabina, la última pregunta) se
             dibujan igual. */
          ? <div className="cuaderno-vestibulo__ventana" data-vestibulo-ventana>{modal}</div>
          : enPantallaChica && typeof document !== 'undefined'
            /* Desde el vestíbulo, la ventana del método va por encima de su capa. */
            ? createPortal(enElVestibulo ? <div className="relative z-[160]" data-ventana-sobre-el-vestibulo>{modal}</div> : modal, document.body)
            : modal}
      {/* ── La última pregunta del gato, en móvil: su propia capa, como la cabina
          del regreso. El gato arriba con lo que la persona dejó; abajo, la hoja
          con las palabras de la obra y la salida al acto final (22 oct 2026). */}
      {open && ultimaPreguntaOpen && typeof document !== 'undefined'
        ? createPortal(
            <div
              className="fixed inset-0 z-[300] overscroll-contain bg-[rgb(5,3,9)] lg:hidden"
              style={{ height: '100dvh' }}
              role="dialog"
              aria-modal="true"
              aria-label="Dilo con tus palabras"
            >
              <div className="capa-gato relative flex h-full flex-col overflow-hidden pt-[max(3.5rem,calc(env(safe-area-inset-top)+2.5rem))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                <img
                  src={CAT_CABINA_URL}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-y-[6rem] inset-x-0 h-[calc(100%+12rem)] w-full object-cover object-top"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0"
                  style={{ background: 'linear-gradient(to bottom, rgba(5,3,9,0.55) 0%, rgba(5,3,9,0.12) 34%, rgba(5,3,9,0.9) 62%, rgb(5,3,9) 78%)' }}
                />
                <div className="cabina-bubble cabina-bubble--en-flujo relative z-10 mt-3 shrink-0">
                  {momentoActual ? (
                    <>
                      <p className="cabina-bubble__preludio">{momentoActual.preludio}</p>
                      <p className="cabina-bubble__texto">{momentoActual.texto}</p>
                      <div className="mt-3 flex justify-end">{avanceDelGato}</div>
                    </>
                  ) : null}
                </div>
                <div aria-hidden="true" className="min-h-0 flex-1" />
                <div className="relative z-10 mx-auto w-[min(360px,92vw)] shrink-0 overflow-y-auto">
                  {renderUltimaPregunta('movil')}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
      {/* ── La cabina, en capa propia ───────────────────────────────────────
          Las preguntas del regreso no caben en la tarjeta: en móvil la tarjeta
          no tiene tope de alto —su `max-h` sólo aplica en escritorio—, así que
          crece con su contenido y la pantalla deja de ser la medida. Ninguna
          altura calculada adentro puede arreglar eso.
          Por eso esta vista se dibuja aparte, anclada al viewport: mide
          exactamente la pantalla, sin adivinar el modelo de teléfono. Es lo
          que daba la ruta separada de la versión anterior, pero sin cambiar de
          ruta: no se pierde el estado ni se recarga nada (Carlos, 18 sep 2026). */}
      {open && (bitacoraOpen || (caidaEnLaCabina && pozoAlCuaderno !== 'hecho')) && typeof document !== 'undefined'
        ? createPortal(
            <motion.div
              className="cabina-del-regreso fixed inset-0 z-[300] overscroll-contain bg-[rgb(5,3,9)]"
              style={{ height: '100dvh' }}
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: enElVestibulo ? 1.2 : 0.3, ease: 'easeOut' }}
              data-cabina-del-regreso={caidaEnLaCabina ? (caidaHecha || sinMovimiento ? 'al-fondo' : 'cayendo') : 'preguntas'}
              data-pozo-al-cuaderno={pozoAlCuaderno === 'saliendo' ? 'saliendo' : undefined}
            >
          {/* Una sola torre: la cabina arriba, el túnel dos veces y el gato de
              neón al fondo. Las preguntas se hacen sobre el primer tramo; al
              terminar, la misma torre cae (7 s), como la del primer acto. */}
          <div aria-hidden="true" className="torre-del-regreso">
            <motion.div
              className="torre-del-regreso__torre"
              initial={false}
              animate={{ '--bajada': caidaEnLaCabina ? 1 : 0 }}
              transition={{ duration: sinMovimiento || !caidaEnLaCabina ? 0 : SEGUNDOS_DE_LA_CAIDA, ease: [0.65, 0, 0.35, 1] }}
              onAnimationComplete={() => { if (caidaEnLaCabina) setCaidaHecha(true); }}
              style={{ '--tramos': TRAMOS_DE_LA_TORRE }}
            >
              <img src={enPantallaChica ? CAT_CABINA_URL : CABINA_DE_ESCRITORIO_URL} alt="" className="torre-del-regreso__tramo torre-del-regreso__tramo--cabina" />
              {Array.from({ length: TRAMOS_DE_TUNEL }, (_, i) => (
                <img key={i} src={i === 0 ? TUNEL_DEL_POZO_INICIO_URL : TUNEL_DEL_POZO_URL} alt="" className="torre-del-regreso__tramo" />
              ))}
              <img src={fondoDelPozo} alt="" className="torre-del-regreso__tramo" />
            </motion.div>
          </div>
          {caidaEnLaCabina && !caidaHecha && !sinMovimiento ? (
            <TitulosDeLaCaida portal={portal} gradiente={PORTAL_GRADIENT[portal] ?? PORTAL_GRADIENT.obra} />
          ) : null}
          {caidaEnLaCabina && (caidaHecha || sinMovimiento) ? (
            <div className="pozo-en-telefono__contenido torre-del-regreso__fondo torre-del-regreso__fondo--quinta" hidden={ultimaPreguntaOpen}>
              <LoQueQuedo
                key={portal}
                enElPozo
                variante="pozo"
                gradiente={PORTAL_GRADIENT[portal]}
                portal={portal}
                entry={CATALOG.find((f) => f.key === portal)}
                late={!ultimaPreguntaVista}
                regresoRecien={regresoRecien}
                onUltimaPregunta={(carga) => pasarDelPozoAlActoFinal(carga, { conTelon: true })}
                onPedirPalabra={pedirPalabraDesdeElPozo}
                onGoToSite={irAlSitio}
                grupo={grupoDelRegreso}
                /* Sin «Empezar otra forma» desde el 10 dic 2026 (Carlos: era
                   lo que dejaba la réplica pendiente): la única salida es
                   «Pasar al acto final». Del 1 dic a ese día abría el cuaderno
                   alrededor de la ficha. */
              />
            </div>
          ) : null}
          {bitacoraOpen ? (<>
        {/* ── Móvil: la cabina ──
            El gato al fondo y la pregunta en su burbuja. Antes esto
            era un formulario sobre un póster: tres preguntas sin
            nadie que las hiciera. La burbuja, su pico y su flotación
            ya existían en index.css, portadas de la Bienvenida y sin
            usar desde entonces (Carlos, 18 sep 2026). */}
        <div className="relative flex h-full flex-col overflow-hidden pt-[max(1rem,calc(env(safe-area-inset-top)+0.75rem))] pb-[max(5rem,calc(env(safe-area-inset-bottom)+4rem))]">
          {/* La cabina es el primer tramo de la torre (arriba). */}
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{ background: 'linear-gradient(to bottom, rgba(5,3,9,0.55) 0%, rgba(5,3,9,0.12) 38%, rgba(5,3,9,0.88) 100%)' }}
          />

          {/* En la segunda y la tercera pregunta la burbuja es ya el campo: la
              pregunta arriba, en gris, y debajo el lugar para contestarla. Sin
              «Responder» de por medio y sin otra pregunta escrita en el campo
              (Carlos, 28 oct 2026: «se están chocando los alcances de las
              burbujas… que las preguntas estén en modo gris/opaco y que no
              requiera un botón de seguir»). La pregunta se queda a la vista
              mientras se escribe; el placeholder sólo orienta y se va al
              escribir. Sin autoFocus: que primero se lea la pregunta. */}
          {/* Globo cuando el gato pregunta (con su pico); campo quieto cuando se
              escribe. La flecha de regreso va dentro, en su esquina, como en el
              dorso de las tarjetas: arriba no queda nada que tape al gato
              (Carlos, 27 nov 2026). */}
          {/* En escritorio el globo baja hasta la cabeza del gato: sin hueco
              entre su pico y el gato (Carlos, 27 nov 2026). */}
          <div className="cabina-globo-ancla relative z-10 shrink-0">
            <div className={`cabina-bubble cabina-bubble--en-flujo${bitacoraEscribiendo ? ' cabina-bubble--escribiendo' : ''} relative z-10 mt-3 shrink-0`}>
              <button
                type="button"
                onClick={volverUnPaso}
                aria-label="Volver"
                className="cabina-bubble__volver"
              >
                <ArrowLeft size={15} />
              </button>
              <div className="flex flex-col gap-2">
                <p
                  className={`cabina-bubble__pregunta pr-7${bitacoraQuestionLoading || esperandoPropuesta ? ' cabina-bubble__texto--leyendo' : ''}`}
                  style={{ whiteSpace: 'pre-line' }}
                >
                  {bitacoraQuestionLoading ? 'El gato está pensando la siguiente pregunta…' : preguntaEnElGlobo}
                </p>
                {/* La raya y el cursor solo cuando toca escribir: «aquí te
                    toca a ti». Cuando se contesta con botones, la pista entra
                    debajo un momento después, como los subtítulos del hero, y
                    la pregunta se queda (Carlos, 27 nov 2026: la raya hacía
                    parecer que el gato preguntaba dos cosas). */}
                {bitacoraEscribiendo ? (
                  <div className="relative">
                    {!(bitacoraStep === 'p2' ? bitacoraP2 : bitacoraP3) && !campoEnfocado && !bitacoraQuestionLoading ? (
                      <span aria-hidden="true" className="cabina-bubble__cursor" />
                    ) : null}
                    <textarea
                      disabled={bitacoraQuestionLoading}
                      aria-label={preguntaDelPaso}
                      value={bitacoraStep === 'p2' ? bitacoraP2 : bitacoraP3}
                      onChange={(e) => (bitacoraStep === 'p2' ? setBitacoraP2 : setBitacoraP3)(e.target.value)}
                      onFocus={() => setCampoEnfocado(true)}
                      onBlur={() => setCampoEnfocado(false)}
                      rows={3}
                      placeholder={bitacoraStep === 'p2' ? 'Un lugar, una persona, lo que estabas haciendo…' : 'También puede ser que nada haya cambiado…'}
                      className={`cabina-bubble__campo w-full resize-none border-0 bg-transparent p-0 text-[0.95rem] leading-relaxed text-[#1b1d22] outline-none placeholder:text-[#1b1d22]/45 disabled:opacity-50${!(bitacoraStep === 'p2' ? bitacoraP2 : bitacoraP3) && !campoEnfocado ? ' cabina-bubble__campo--con-cursor' : ''}`}
                    />
                  </div>
                ) : instruccionDelPaso && !bitacoraQuestionLoading ? (
                  <p key={bitacoraStep} className="cabina-bubble__pista cabina-bubble__pista--subtitulo">{instruccionDelPaso}</p>
                ) : null}
                {/* El avance vive dentro de la burbuja: con el teclado abierto, lo de
                    abajo de la pantalla queda tapado (Carlos, 18 sep 2026). */}
                {/* El sí y el no van juntos en el globo, en todos los pasos
                    (Carlos, 27 nov 2026: «esta diferencia kilométrica es
                    inaceptable. Tiene que estar ahí mismo»; y luego «súbelos
                    también al globo»). Con la pantallita encendida se escoge
                    en ella: aquí solo queda «Ninguna». */}
                <div className={`cabina-globo-botones${bitacoraStep === 'palabras' ? ' cabina-globo-botones--uno' : bitacoraStep === 'recordatorio-pregunta' ? ' cabina-globo-botones--avance' : ''}`}>
                  {bitacoraStep !== 'recordatorio-pregunta' ? (
                    <button type="button" disabled={bitacoraSubmitting || bitacoraQuestionLoading || esperandoPropuesta} onClick={declinarPaso} className="cabina-escritura-alterna">
                      {etiquetaDeSalida}
                    </button>
                  ) : null}
                  {bitacoraStep !== 'palabras' ? (
                    <button type="button" disabled={avanceDeshabilitado} onClick={avanzarPaso} className="cabina-escritura-accion">
                      {etiquetaDeAvance}
                      {/* La flecha, ícono y no letra (15 dic 2026): en el iPhone, con el texto partido en dos renglones, la «→» de la fuente se dibujaba como una raya a lo ancho del botón. */}
                      <ArrowRight size={14} strokeWidth={2} className="shrink-0" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          {bitacoraStep === 'recordatorio-pregunta' && preguntasDeEntrada?.length ? (
            <PantallitaDeLaPregunta preguntas={preguntasDeEntrada} />
          ) : null}
          {bitacoraStep === 'palabras' ? (
            <PantallitaDePalabras
              palabras={[...terminosDelGato.filter((p) => !PALABRAS_DE_LA_OBRA.includes(p)), ...PALABRAS_DE_LA_OBRA]}
              onElegir={elegirPalabra}
            />
          ) : null}

          {/* El gato ocupa lo que sobre entre la burbuja y las
              respuestas: así manda el alto real y no un porcentaje. */}
          <div aria-hidden="true" className="min-h-0 flex-1" />

          {/* Donde estaba el chevron: aquí se responde. */}
          {/* Abajo ya no hay salida: el no vive en el globo (27 nov 2026). */}
        </div>

          </>) : null}
              {/* Sin controles arriba: la flecha va dentro del globo y, después
                  de las preguntas, la caída y el fondo del pozo tienen su salida. */}
              {/* Ni durante la caída ni al fondo mientras «Pasar al acto final»
                  esté a la mano (index.css, [data-salida-del-pozo]): no hay
                  otra salida que dejar la réplica (Carlos, 10 dic 2026: «Es
                  muy importante»). Si «Pasar al acto final» no está (este navegador
                  no encuentra lo escrito), la flecha vuelve, para que nadie se
                  quede adentro. */}
              {!bitacoraOpen && !(caidaEnLaCabina && !caidaHecha && !sinMovimiento) ? (
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Volver"
                  className="cabina-del-regreso__salida absolute right-4 top-4 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/45 text-slate-200 backdrop-blur-md transition hover:border-white/35 hover:text-white"
                >
                  <ArrowLeft size={18} />
                </button>
              ) : null}
            </motion.div>,
            document.body,
          )
        : null}

    </>
  );
};

export default ResonanceModal;
