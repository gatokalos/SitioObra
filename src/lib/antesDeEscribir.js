// D-81 (Carlos, 6 dic 2026): con la primera escritura de una forma viaja lo
// que el navegador sabe de lo que la persona traía antes de escribir, y que
// aceptó el aviso. El servidor lo limpia, le suma lo que consta en el registro
// del Primer acto (las cartas, la forma mostrada) y lo guarda una sola vez
// (backend: lib/antesDeEscribir.js; columna resonance_sessions.antes_de_escribir).
import { safeGetItem, safeSetItem } from '@/lib/safeStorage';
import { CATALOG } from '@/lib/bitacoraShared';

// El texto de la casilla que la persona acepta. Si el texto cambia, cambia
// esta marca, para saber qué aceptó cada quien.
//   v1  «Entiendo y acepto participar en una investigación doctoral.» (hasta
//       el 6 dic 2026; ninguna aceptación llegó a guardarse con esta marca).
//   v2  «…investigación doctoral. Puedo detenerme cuando quiera.» (D-81,
//       Carlos, 6 dic 2026). En el portal el texto completo ya estaba a la
//       vista junto a la casilla.
export const AVISO_VIGENTE = 'casilla-investigacion-doctoral-v2';

// Quien ya aceptó este aviso al escribir en una forma lo encuentra marcado en
// las demás (Carlos, 10 dic 2026: «mantener el checkbox del consentimiento
// activado para no causar fricción»). Se recuerda solo al enviar, y solo para
// el texto vigente: si el aviso cambia, se vuelve a pedir. Viaja con la cuenta
// (recorridoDeLaCuenta.js). La primera vez sigue vacía (D-81, condición b).
const AVISO_ACEPTADO_KEY = 'gatoencerrado:acepto-el-aviso';
export const avisoYaAceptado = () => safeGetItem(AVISO_ACEPTADO_KEY) === AVISO_VIGENTE;
export const recordarAvisoAceptado = () => { safeSetItem(AVISO_ACEPTADO_KEY, AVISO_VIGENTE); };

// La misma clave que ORACULO_RECOMMENDED_SHOWCASE_KEY (transmediaConstants.jsx);
// se repite aquí para no arrastrar ese archivo a quien solo necesita leerla.
const RECOMENDADA_KEY = 'gatoencerrado:oraculo-recommended-showcase';

export const leerAntesDeEscribir = ({ portal, conCuenta = false, superficie = null, avisoCompletoALaVista = null }) => {
  const recomendada = CATALOG.find((f) => f.showcase === safeGetItem(RECOMENDADA_KEY))?.key ?? null;
  // Sin Primer acto, la forma que dio la ruleta (Carlos, 8 dic 2026; misma
  // clave que FORMA_SORTEADA_KEY en Transmedia.jsx).
  const sorteada = CATALOG.find((f) => f.showcase === safeGetItem('gatoencerrado:forma-sorteada'))?.key ?? null;
  return {
    // El Primer acto, hecho en este navegador.
    primer_acto: safeGetItem('gatoencerrado:bienvenida-completed') === '1',
    // La forma recomendada, con la misma clave que miniverso_id. Con cuenta
    // no se guarda en el navegador: llega vacía y la dice el registro.
    forma_recomendada: recomendada,
    escribe_en_la_recomendada: recomendada ? recomendada === portal : null,
    // La forma que la ruleta sorteó a quien llegó sin Primer acto, y si la
    // persona escribe en esa (D-81, condición a).
    forma_sorteada: sorteada,
    escribe_en_la_sorteada: sorteada ? sorteada === portal : null,
    // «Habitar la pregunta…» sin Primer acto (antes «Elegir mi forma…») y
    // con él (antes «Cambiar de forma…»; desde el 8 dic 2026, el mismo botón).
    eligio_sin_primer_acto: safeGetItem('gatoencerrado:eligio-sin-primer-acto') === '1',
    cambio_de_forma: safeGetItem('gatoencerrado:curiosidad-gano') === '1',
    con_cuenta: Boolean(conCuenta),
    // La casilla es obligatoria: sin ella no se llega aquí.
    acepto_el_aviso: true,
    aviso: AVISO_VIGENTE,
    aviso_completo_a_la_vista: avisoCompletoALaVista,
    superficie,
  };
};
