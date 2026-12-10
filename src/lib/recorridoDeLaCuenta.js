// El recorrido de la cuenta, traído al iniciar sesión (9 dic 2026). En el
// iPhone, la app instalada y Safari no comparten almacenamiento: al entrar con
// la misma cuenta en la app, el recorrido empezaba en blanco (Carlos: «en
// Safari sí hay vínculo entre cuentas pero en PWA es como borrón y cuenta
// nueva»). El servidor junta lo que sabe de cada forma desde todos los
// anon_id ligados a la cuenta (GET /api/resonance/mi-recorrido); aquí se
// completa el registro local de cada forma con lo que le falte, sin pisar
// nada de lo que ya tenga.
//
// Lo que no viene: la frase de la obra (la recomendación del tercer paso no se
// guarda en el servidor); el sitio la vuelve a pedir cuando hace falta.
import { ensureAnonId } from '@/lib/identity';
import { supabase } from '@/lib/supabaseClient';

const OBRA_API_URL = (import.meta.env.VITE_OBRA_API_URL ?? 'https://api.gatoencerrado.ai').replace(/\/+$/, '');
const CLAVE = (portal) => `gatoencerrado:resonance:${portal}`;
const ms = (fecha) => { const t = Date.parse(fecha ?? ''); return Number.isFinite(t) ? t : null; };

// Completa un registro local con lo que el servidor sabe de esa forma. Puro:
// devuelve el registro nuevo y si cambió algo.
export function completarRegistro(registro = {}, f = {}) {
  const r = { ...registro };
  let cambio = false;
  const poner = (campo, valor) => {
    if (valor === null || valor === undefined || valor === '') return;
    if (r[campo] !== undefined && r[campo] !== null && r[campo] !== '') return;
    r[campo] = valor;
    cambio = true;
  };
  if (f.l1_answer) {
    poner('l1', ms(f.l1_at) ?? Date.now());
    poner('l1_answer', f.l1_answer);
    poner('l1_acknowledgment', f.l1_eco);
  }
  if (f.expectativa) {
    poner('l2_option', f.expectativa);
    poner('l2_ts', ms(f.expectativa_at) ?? Date.now());
  }
  // La escena terminada: con gesto, con la conversación hecha o, si el
  // servidor ya abrió la ventana del regreso, «sin gesto».
  const terminada = f.gesto_resultado || f.conversacion_at || f.completado_at || f.regreso_desde;
  if (terminada && !r.l2_escena_terminada) {
    poner('l2_escena_terminada', true);
    r.dashboard_active_level = Math.max(Number(r.dashboard_active_level) || 0, 3);
    poner('recorrido_en_tarjeta', true);
    if (f.gesto_resultado) {
      poner('gesto_resultado', f.gesto_resultado);
      poner('gesto_ts', ms(f.gesto_at));
      poner('experience_ts', ms(f.gesto_at));
    } else if (f.conversacion_at) {
      poner('l2_conv_done', true);
    } else {
      poner('escena_sin_gesto', true);
    }
  }
  poner('bitacora_available_at', f.regreso_desde);
  if (f.regreso_completado_at) {
    poner('bitacora_completed', true);
    poner('bitacora_completed_at', f.regreso_completado_at);
    poner('bitacora_p1_response', f.regreso_p1);
    poner('bitacora_p1_afirmativa', f.regreso_p1_afirmativa);
    poner('bitacora_p2_response', f.regreso_p2);
    poner('bitacora_p3_response', f.regreso_p3);
  }
  return { registro: r, cambio };
}

// Pide el recorrido y lo completa en este navegador. Devuelve cuántas formas
// cambiaron (0 si no hubo nada que traer o si algo falló: nunca rompe).
export async function traerElRecorridoDeLaCuenta(accessToken) {
  if (!accessToken || typeof window === 'undefined') return 0;
  try {
    const anon = ensureAnonId();
    const respuesta = await fetch(`${OBRA_API_URL}/api/resonance/mi-recorrido?anon_id=${encodeURIComponent(anon ?? '')}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!respuesta.ok) return 0;
    const { formas = {}, primer_acto: primerActo = false } = await respuesta.json();
    let cambiadas = 0;
    for (const [portal, f] of Object.entries(formas)) {
      let actual = {};
      try { actual = JSON.parse(localStorage.getItem(CLAVE(portal)) || '{}') || {}; } catch { actual = {}; }
      const { registro, cambio } = completarRegistro(actual, f);
      if (cambio) {
        localStorage.setItem(CLAVE(portal), JSON.stringify(registro));
        cambiadas += 1;
      }
    }
    if (primerActo && localStorage.getItem('gatoencerrado:bienvenida-completed') !== '1') {
      localStorage.setItem('gatoencerrado:bienvenida-completed', '1');
      localStorage.setItem('gatoencerrado:transmedia-unlocked:v1', '1');
      cambiadas += 1;
    }
    return cambiadas;
  } catch {
    return 0;
  }
}

// ── El marcador en la cuenta (9 dic 2026, noche) ─────────────────────────────
// Lo de arriba solo rellena lo vacío con lo que el servidor sabe. No bastaba:
// con la misma cuenta, cada navegador mostraba un punto distinto (Carlos, con
// capturas de Chrome y Safari: «Cada navegador tiene su propia versión de
// avance usando la misma cuenta»), porque momentos como «vio el video del
// autor» nunca subían. Desde aquí el registro completo de cada forma vive
// también en la cuenta (tabla recorrido_de_la_cuenta, una fila por forma, solo
// legible por su dueña): cada navegador sube sus cambios y, al abrir o al
// volver a la pestaña, toma lo más avanzado de cada forma.

export const PORTALES = ['obra', 'literatura', 'artesanias', 'cine', 'grafico', 'sonoridades', 'movimiento', 'juegos', 'oraculo'];
const GLOBAL = '_global';
const CLAVES_GLOBALES = [
  'gatoencerrado:bienvenida-completed',
  'gatoencerrado:transmedia-unlocked:v1',
  'gatoencerrado:oraculo-recommended-showcase',
  // El consentimiento de investigación y su canal (9 dic 2026, noche): con él la
  // tarjeta de una forma Entre bambalinas lleva el cuaderno. Sin viajar, Chrome
  // enseñaba el cuaderno y Safari el botón «Entre bambalinas →» (capturas de
  // Carlos con la misma cuenta).
  'gatoencerrado:bitacora:consented',
  'gatoencerrado:bitacora:canal',
  'gatoencerrado:recordatorio-impreso',
  // El recuerdo del Primer acto (la tarjeta de la Tercera llamada, 10 dic 2026).
  'gatoencerrado:recuerdo-primer-acto',
  // La música del Segundo acto, callada al abrir el cuaderno (10 dic 2026).
  'gatoencerrado:musica-del-segundo-acto-callada',
  // El aviso de la investigación, ya aceptado al escribir (10 dic 2026).
  'gatoencerrado:acepto-el-aviso',
];

// Qué tan adelante va una forma, con los momentos de la línea.
export const avanceDe = (r = {}) => {
  if (r.bitacora_completed) return 7;
  if (r.bitacora_available_at && Date.parse(r.bitacora_available_at) <= Date.now()) return 6;
  if (r.farewell_video_seen) return 5;
  if (r.l3_recommendation?.step3) return 4;
  if (r.l2_escena_terminada) return 3;
  if (r.l2_option || r.l2_conv_done) return 2;
  if (r.l1) return 1;
  return 0;
};

const lleno = (v) => !(v === undefined || v === null || v === '' || v === false);

// Junta dos registros de la misma forma: manda el más avanzado y, de lo que
// al más avanzado le falte, se queda lo que el otro sí tenga.
export function fundirRegistros(a = {}, b = {}) {
  const [menos, mas] = avanceDe(a) <= avanceDe(b) ? [a, b] : [b, a];
  const r = { ...menos, ...mas };
  for (const [k, v] of Object.entries(menos)) if (!lleno(r[k]) && lleno(v)) r[k] = v;
  return r;
}

const ordenar = (v) => (Array.isArray(v) ? v.map(ordenar) : v && typeof v === 'object'
  ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, ordenar(v[k])])) : v);
const igual = (a, b) => JSON.stringify(ordenar(a ?? {})) === JSON.stringify(ordenar(b ?? {}));
const leerLocal = (portal) => { try { return JSON.parse(localStorage.getItem(CLAVE(portal)) || '{}') || {}; } catch { return {}; } };
const leerGlobalLocal = () => Object.fromEntries(CLAVES_GLOBALES.map((k) => [k, localStorage.getItem(k)]).filter(([, v]) => v !== null));

// Lo último que se subió de cada forma en esta pestaña.
const subido = new Map();

// Baja el marcador de la cuenta y lo junta con el de este navegador. Devuelve
// cuántas formas cambiaron aquí.
export async function bajarElMarcador(userId) {
  if (!userId) return 0;
  const { data, error } = await supabase.from('recorrido_de_la_cuenta').select('portal, registro').eq('user_id', userId);
  if (error || !Array.isArray(data)) return 0;
  let cambiadas = 0;
  for (const { portal, registro } of data) {
    if (portal === GLOBAL) {
      for (const k of CLAVES_GLOBALES) {
        if (registro?.[k] != null && localStorage.getItem(k) === null) { localStorage.setItem(k, String(registro[k])); cambiadas += 1; }
      }
      subido.set(GLOBAL, registro ?? {});
      continue;
    }
    const local = leerLocal(portal);
    const junto = fundirRegistros(local, registro ?? {});
    if (!igual(junto, local)) { localStorage.setItem(CLAVE(portal), JSON.stringify(junto)); cambiadas += 1; }
    subido.set(portal, registro ?? {});
  }
  return cambiadas;
}

// Sube lo que cambió en este navegador. Antes de subir una forma, la junta
// con lo que la cuenta tenga en ese momento, para no pisar lo que otro
// navegador haya subido mientras tanto.
export async function subirElMarcador(userId) {
  if (!userId) return;
  const porSubir = [];
  for (const portal of PORTALES) {
    const local = leerLocal(portal);
    if (!Object.keys(local).length || igual(local, subido.get(portal))) continue;
    porSubir.push(portal);
  }
  const globalLocal = leerGlobalLocal();
  const conGlobal = Object.keys(globalLocal).length && !igual(globalLocal, subido.get(GLOBAL));
  if (!porSubir.length && !conGlobal) return;
  const { data: enLaCuenta } = porSubir.length
    ? await supabase.from('recorrido_de_la_cuenta').select('portal, registro').eq('user_id', userId).in('portal', porSubir)
    : { data: [] };
  const remoto = new Map((enLaCuenta ?? []).map((f) => [f.portal, f.registro ?? {}]));
  const ahora = new Date().toISOString();
  const filas = porSubir.map((portal) => {
    const junto = fundirRegistros(leerLocal(portal), remoto.get(portal) ?? {});
    if (!igual(junto, leerLocal(portal))) localStorage.setItem(CLAVE(portal), JSON.stringify(junto));
    return { user_id: userId, portal, registro: junto, updated_at: ahora };
  });
  if (conGlobal) filas.push({ user_id: userId, portal: GLOBAL, registro: { ...(subido.get(GLOBAL) ?? {}), ...globalLocal }, updated_at: ahora });
  const { error } = await supabase.from('recorrido_de_la_cuenta').upsert(filas, { onConflict: 'user_id,portal' });
  if (!error) for (const f of filas) subido.set(f.portal, f.registro);
}

// De qué cuenta es el registro de este navegador. Si en el mismo navegador
// entra otra cuenta, lo de la anterior no se mezcla: se deja y se toma lo de
// la cuenta nueva. Lo hecho sin cuenta sí se suma a la primera que entre.
const DUENO = 'gatoencerrado:recorrido-dueno';
export function prepararDueno(userId) {
  try {
    const dueno = localStorage.getItem(DUENO);
    if (dueno && dueno !== userId) {
      for (const portal of PORTALES) localStorage.removeItem(CLAVE(portal));
    }
    localStorage.setItem(DUENO, userId);
  } catch { /* sin almacenamiento */ }
}
