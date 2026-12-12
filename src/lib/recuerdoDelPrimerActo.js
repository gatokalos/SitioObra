// El recuerdo del Primer acto (Carlos, 8 dic 2026).
//
// El Primer acto es de un solo uso: quien ya lo hizo no vuelve a verlo, y en la
// Tercera llamada, en lugar de «¿Una vez más?», encuentra una tarjeta. Habla el
// Gato: le cuenta a Carlos, quien lo creó, algo de lo que la persona escogió, y
// le deja su frase; Carlos firma con su avatar y su agradecimiento. Reemplaza
// lo del 2 dic, «Una obra dentro de otra» («Puedes empezar fresco las veces que
// quieras»).
//
// El Primer acto vive en otro dominio: el recuerdo llega con el boleto, en el
// aviso `bienvenida:open-transmedia` (`payload.recuerdo`), y se guarda en este
// navegador. No pasa por la base.
import { CATALOG } from '@/lib/bitacoraShared';
import { resolveShowcaseFromAppId } from '@/lib/bienvenidaBridge';

export const RECUERDO_DEL_PRIMER_ACTO_KEY = 'gatoencerrado:recuerdo-primer-acto';

const CAMINOS = new Set(['umbral', 'explora', 'obra']);

// Lo que llega de otro marco es texto, y corto.
const texto = (valor, tope = 400) => (typeof valor === 'string' && valor.trim() ? valor.trim().slice(0, tope) : null);

export const guardarRecuerdoDelPrimerActo = (payload) => {
  const recuerdo = payload?.recuerdo;
  if (!recuerdo || typeof recuerdo !== 'object' || !CAMINOS.has(recuerdo.camino)) return;
  const limpio = {
    camino: recuerdo.camino,
    appId: texto(payload.appId, 80),
    gato: texto(recuerdo.gato),
    animal: texto(recuerdo.animal, 80),
    mensaje: texto(recuerdo.mensaje),
    fecha: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(RECUERDO_DEL_PRIMER_ACTO_KEY, JSON.stringify(limpio));
  } catch { /* sin almacenamiento */ }
};

export const leerRecuerdoDelPrimerActo = () => {
  try {
    const recuerdo = JSON.parse(window.localStorage.getItem(RECUERDO_DEL_PRIMER_ACTO_KEY) || 'null');
    return recuerdo && CAMINOS.has(recuerdo.camino) ? recuerdo : null;
  } catch {
    return null;
  }
};

const conMinuscula = (frase) => frase.charAt(0).toLowerCase() + frase.slice(1);

// Lo que dice la tarjeta. `frase` va grande: el mensaje que el Gato tejió con
// las respuestas (el del souvenir en el Umbral, el de Exploración). Borradores
// marcados en la maqueta «Tarjeta del recuerdo» (8 dic 2026), por ajustar con
// Carlos. Sin la pregunta madre (Carlos, 12 dic 2026): salía tres veces, en el
// boleto, aquí y en la cabina; con dos basta, y aquí ya no tiene caso. `madre`
// se queda en null para que la tarjeta no la pinte.
// Sin recuerdo guardado (el Primer acto se hizo antes de la tarjeta, o en otro
// navegador), pero con la forma que el Primer acto le asignó a la persona: la
// misma tarjeta, con la frase de las cartas y la pregunta madre de esa forma
// (Carlos, 10 dic 2026: «El de las cartas», para su propia cuenta, que «sufrió
// el cambio del primer acto»).
export const lineasDeRespaldo = (showcase) => {
  const forma = CATALOG.find((f) => f.showcase === showcase) ?? null;
  if (!forma) return null;
  return {
    gato: `Carlos, quien me creó, se alegró de que tus cartas te llevaran a ${forma.form}.`,
    frase: null,
    madre: null,
  };
};

export const lineasDeLaTarjeta = (recuerdo) => {
  if (!recuerdo) return null;
  const showcase = resolveShowcaseFromAppId(recuerdo.appId);
  const forma = CATALOG.find((f) => f.showcase === showcase) ?? null;
  const conSuForma = forma
    ? `Carlos, quien me creó, se alegró de que tus cartas te llevaran a ${forma.form}.`
    : null;
  if (recuerdo.camino === 'umbral') {
    return {
      gato: recuerdo.animal
        ? `Le conté a Carlos, quien me creó, que bajaste al pozo y te encontraste con ${conMinuscula(recuerdo.animal)}. Se alegró de que te quedaras hasta el final.`
        : conSuForma,
      frase: recuerdo.mensaje,
      madre: null,
    };
  }
  return {
    gato: (recuerdo.camino === 'obra' && recuerdo.gato) || conSuForma,
    frase: recuerdo.camino === 'explora' ? recuerdo.mensaje : null,
    madre: null,
  };
};
