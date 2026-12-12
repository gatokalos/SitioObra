import { safeGetItem, safeSetItem } from './safeStorage.js';
import { isInstalledPWA } from './pwaDetection.js';
import { leerElMomentoDelUmbral } from './umbralDelRegreso.js';

// Hero, Header y el fondo comparten la misma decisión de entrada. El navegador
// recuerda el ritual durante siete días sin uso; la PWA conserva su sesión.
export const HERO_ACTIVATED_SESSION_KEY = 'gatoencerrado:hero-activated-session';
export const HERO_BROWSER_LAST_USE_KEY = 'gatoencerrado:hero-browser-last-use:v1';
export const HERO_RETURN_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
export const HERO_RITUAL_RESET_EVENT = 'gatoencerrado:hero-ritual-reset';

let browserScene = null;

const readSessionFlag = (key, value) => {
  try {
    return window.sessionStorage.getItem(key) === value;
  } catch {
    return false;
  }
};

const clearBrowserSessionFlags = () => {
  try {
    window.sessionStorage.removeItem(HERO_ACTIVATED_SESSION_KEY);
    window.sessionStorage.removeItem(HERO_INDEX_CUE_USED_SESSION_KEY);
  } catch {
    // La decisión compartida en memoria sigue disponible sin almacenamiento.
  }
};

const readBrowserScene = () => {
  if (browserScene) return browserScene;
  const storedLastUse = safeGetItem(HERO_BROWSER_LAST_USE_KEY);
  const now = Date.now();
  const lastUse = Number(storedLastUse);
  // Migra únicamente sesiones anteriores sin fecha. Una fecha vencida o
  // inválida nunca se rescata por una bandera vieja del índice.
  const migrateSession = storedLastUse === null && (
    readSessionFlag(HERO_ACTIVATED_SESSION_KEY, '1') ||
    readSessionFlag(HERO_INDEX_CUE_USED_SESSION_KEY, 'true')
  );
  const isRecent = Number.isFinite(lastUse) && lastUse > 0 &&
    now >= lastUse && now - lastUse < HERO_RETURN_WINDOW_MS;
  const active = isRecent || migrateSession;
  browserScene = { active, indexRevealed: active, lastUse: migrateSession ? now : lastUse };
  if (migrateSession) safeSetItem(HERO_BROWSER_LAST_USE_KEY, String(now));
  if (!active) clearBrowserSessionFlags();
  return browserScene;
};

// Se llama al navegar y al volver a una pestaña, además de los gestos reales.
// No hay un temporizador renovando la visita de una pestaña abandonada.
export const recordHeroBrowserActivity = () => {
  if (typeof window === 'undefined' || isInstalledPWA()) return;
  const scene = readBrowserScene();
  if (!scene.active) return;
  const now = Date.now();
  if (now >= scene.lastUse && now - scene.lastUse < 60_000) return;
  const storedLastUse = Number(safeGetItem(HERO_BROWSER_LAST_USE_KEY));
  const lastUse = Math.max(scene.lastUse, Number.isFinite(storedLastUse) ? storedLastUse : 0);
  if (now < lastUse || now - lastUse >= HERO_RETURN_WINDOW_MS) {
    browserScene = { active: false, indexRevealed: false, lastUse: 0 };
    safeSetItem(HERO_BROWSER_LAST_USE_KEY, '0');
    clearBrowserSessionFlags();
    window.dispatchEvent(new CustomEvent(HERO_RITUAL_RESET_EVENT));
    window.dispatchEvent(new CustomEvent('gatoencerrado:audio-deactivated'));
    return;
  }
  // Limita escrituras durante scroll/touch sin perder el último uso de la visita.
  if (now - scene.lastUse >= 60_000) {
    scene.lastUse = now;
    safeSetItem(HERO_BROWSER_LAST_USE_KEY, String(now));
  }
};

export const readHeroActivatedFromSession = () => {
  if (typeof window === 'undefined') return false;
  if (!isInstalledPWA()) return readBrowserScene().active;
  try {
    return window.sessionStorage.getItem(HERO_ACTIVATED_SESSION_KEY) === '1';
  } catch {
    return false;
  }
};

export const writeHeroActivatedToSession = (isActivated) => {
  if (typeof window === 'undefined') return;
  if (!isInstalledPWA()) {
    const scene = readBrowserScene();
    scene.active = isActivated;
    if (isActivated) {
      scene.lastUse = Date.now();
      safeSetItem(HERO_BROWSER_LAST_USE_KEY, String(scene.lastUse));
    } else {
      scene.indexRevealed = false;
      clearBrowserSessionFlags();
    }
  }
  try {
    if (isActivated) {
      window.sessionStorage.setItem(HERO_ACTIVATED_SESSION_KEY, '1');
      window.sessionStorage.setItem(UMBRAL_CRUZADO_SESSION_KEY, '1');
    } else {
      window.sessionStorage.removeItem(HERO_ACTIVATED_SESSION_KEY);
    }
  } catch {
    // ignore
  }
};

// El umbral del regreso (Carlos, 21 nov 2026; ver lib/umbralDelRegreso.js).
// Quien vuelve con algo pendiente pasa otra vez por la cinta, también en la
// PWA y aunque el navegador recuerde el ritual: una vez por visita. Pasar la
// escena (con el gato o con «Explorar el universo») la da por cruzada hasta
// que se cierre la pestaña.
export const UMBRAL_CRUZADO_SESSION_KEY = 'gatoencerrado:umbral-cruzado-session';

export const readUmbralPendiente = () => {
  if (typeof window === 'undefined') return null;
  try {
    if (window.sessionStorage.getItem(UMBRAL_CRUZADO_SESSION_KEY) === '1') return null;
  } catch {
    // Sin almacenamiento de sesión no se puede recordar que ya lo cruzó: se
    // entra como siempre para no repetir la cinta en cada vuelta a "/".
    return null;
  }
  return leerElMomentoDelUmbral();
};

// La PWA aprende el [#] una vez (Carlos, 12 dic 2026). Con dos personas que
// probaron la app instalada, la escena ya
// encendida y el [#] chico en la esquina hicieron que tocaran la orbe, el gato
// o la pantalla, y nunca el [#]. En el navegador eso lo enseña el vuelo del [#]
// desde el centro hasta la esquina. Ahora la app abre como el navegador, con
// el [#] al centro, hasta la primera vez que se toca; desde entonces arranca
// encendida, como pidió Carlos el 2026-08-19, sin cobrar el ritual en cada
// apertura (el «peaje» del 21 sep).
export const PWA_INDICE_APRENDIDO_KEY = 'gatoencerrado:pwa-indice-aprendido';

const pwaYaAprendioElIndice = () => isInstalledPWA() && safeGetItem(PWA_INDICE_APRENDIDO_KEY) === '1';

// La decisión de entrada que comparten Hero, Header y App: la escena arranca
// encendida si el navegador recuerda el ritual o si es la PWA que ya aprendió
// el [#] (Carlos, 2026-08-19 y 12 dic 2026), salvo que haya un umbral pendiente.
export const readSceneStartsActivated = () => (
  (readHeroActivatedFromSession() || pwaYaAprendioElIndice()) && !readUmbralPendiente()
);

export const readIndexStartsRevealed = () => (
  (readIndexCueUsedFromSession() || pwaYaAprendioElIndice()) && !readUmbralPendiente()
);

// "¿Ya usó el usuario el botón # del Hero para abrir el índice?" — mientras esto
// sea falso, el toggle # del Header se mantiene oculto: solo debe haber un #
// clicable en pantalla a la vez (el que "transmigró" al fondo del Hero).
export const HERO_INDEX_CUE_USED_SESSION_KEY = 'gatoencerrado:hero-index-cue-used-session';

export const readIndexCueUsedFromSession = () => {
  if (typeof window === 'undefined') return false;
  if (!isInstalledPWA()) return readBrowserScene().indexRevealed;
  try {
    return window.sessionStorage.getItem(HERO_INDEX_CUE_USED_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
};

export const writeIndexCueUsedToSession = () => {
  if (typeof window === 'undefined') return;
  if (!isInstalledPWA()) {
    const scene = readBrowserScene();
    scene.indexRevealed = true;
  } else {
    safeSetItem(PWA_INDICE_APRENDIDO_KEY, '1');
  }
  try {
    window.sessionStorage.setItem(HERO_INDEX_CUE_USED_SESSION_KEY, 'true');
  } catch {
    // sessionStorage no disponible (modo privado, etc.) — se ignora
  }
};

// "¿Ya se reveló Obra Destacada + Créditos?" (CTA de
// Archivo Escénico). Mismo problema que isHeroActivated: App.jsx vive en la
// ruta "/" y se desmonta al navegar a un portal (/portal-*) y volver — sin
// esto, el bloque se "colapsa" (vuelve a su estado inicial oculto) en
// cada ida y vuelta a un portal, aunque el usuario ya lo había revelado.
export const OBRA_DESTACADA_REVEALED_SESSION_KEY = 'gatoencerrado:obra-destacada-revealed-session';

export const readObraDestacadaRevealedFromSession = () => {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(OBRA_DESTACADA_REVEALED_SESSION_KEY) === '1';
  } catch {
    return false;
  }
};

export const writeObraDestacadaRevealedToSession = () => {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(OBRA_DESTACADA_REVEALED_SESSION_KEY, '1');
  } catch {
    // ignore
  }
};

// La invitación "Antes de irte" se revela de manera independiente a la obra
// fundacional y sus créditos. Se conserva durante la sesión al navegar entre
// la portada y los portales.
export const BEFORE_LEAVING_REVEALED_SESSION_KEY = 'gatoencerrado:before-leaving-revealed-session';

export const readBeforeLeavingRevealedFromSession = () => {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(BEFORE_LEAVING_REVEALED_SESSION_KEY) === '1';
  } catch {
    return false;
  }
};

export const writeBeforeLeavingRevealedToSession = () => {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(BEFORE_LEAVING_REVEALED_SESSION_KEY, '1');
  } catch {
    // ignore
  }
};

// "¿Ya se abrió 'Antes de irte' (el modal de miniverso + Alianza Social
// anidada)?" — mismo problema: MiniverseInlineSection vive en "/" y se
// desmonta al ir a un portal (/portal-*) y volver. Sin esto, isOpen volvía a
// false en cada regreso, colapsando el modal y Alianza Social aunque el
// usuario los había dejado abiertos.
export const MINIVERSE_INLINE_OPEN_SESSION_KEY = 'gatoencerrado:miniverse-inline-open-session';

export const readMiniverseInlineOpenFromSession = () => {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(MINIVERSE_INLINE_OPEN_SESSION_KEY) === '1';
  } catch {
    return false;
  }
};

export const writeMiniverseInlineOpenToSession = () => {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(MINIVERSE_INLINE_OPEN_SESSION_KEY, '1');
  } catch {
    // ignore
  }
};

// "¿Ya se descartó el HUB personal de GAT esta sesión?" — la misma bandera
// que usa Header.jsx para decidir si se auto-abre. Hero.jsx la necesita para
// calcular, en su propio primer render, si el HUB va a tapar la pantalla
// completa (y por lo tanto no debe montar el #3D debajo) sin esperar a que
// el efecto de Header corra primero — evita una condición de carrera.
export const GAT_LINKTREE_DISMISSED_SESSION_KEY = 'gatoencerrado:gat-linktree-dismissed-session';

export const readGatHubDismissedFromSession = () => {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(window.sessionStorage.getItem(GAT_LINKTREE_DISMISSED_SESSION_KEY));
  } catch {
    return false;
  }
};
