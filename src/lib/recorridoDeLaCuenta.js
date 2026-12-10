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
