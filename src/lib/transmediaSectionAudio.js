import {
  HERO_AMBIENT_DEFAULT_VOLUME,
  HERO_AMBIENT_MIN_AUDIBLE_VOLUME,
  getHeroAmbientAudio,
  getHeroAmbientState,
  pauseHeroAmbient,
  resumeHeroAmbientPlayback,
} from '@/lib/heroAmbientAudio';

const TRANSMEDIA_SECTION_AUDIO_URL =
  'https://ytubybkoucltwnselbhc.supabase.co/storage/v1/object/public/Sonoridades/audio/RecurringDream.mp3';

export const TRANSMEDIA_AMBIENT_DEFAULT_VOLUME = 0.38;
export const TRANSMEDIA_AMBIENT_MIN_AUDIBLE_VOLUME = 0.012;
export const TRANSMEDIA_AMBIENT_DUCK_VOLUME = 0.07;
const PREF_KEY = 'gatoencerrado:transmedia-audio-enabled';
const HERO_PREF_KEY = 'gatoencerrado:hero-audio-enabled';

let sharedAudio = null;
const _initMuted = (() => {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage?.getItem(PREF_KEY);
    if (raw === 'true') return false;
    if (raw === 'false') return true;
    // Sin preferencia propia todavía (usuario de antes de que el botón de
    // bocina controlara también esta pista): hereda la de Hero para no
    // reproducir sonido a alguien que ya había pedido silencio.
    return window.localStorage?.getItem(HERO_PREF_KEY) === 'false';
  } catch { return false; }
})();
let sharedState = { isMuted: _initMuted, isPlaying: false, isReady: false };
const listeners = new Set();

const emit = () => {
  listeners.forEach((fn) => {
    try { fn(); } catch { /* noop */ }
  });
};

export const readTransmediaAudioPreference = () => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage?.getItem(PREF_KEY);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    return null;
  } catch { return null; }
};

export const writeTransmediaAudioPreference = (isEnabled) => {
  if (typeof window === 'undefined') return;
  try { window.localStorage?.setItem(PREF_KEY, isEnabled ? 'true' : 'false'); } catch { /* noop */ }
};

export const getTransmediaSectionState = () => sharedState;

export const subscribeTransmediaAmbient = (listener) => {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const getTransmediaSectionAudio = () => {
  if (typeof window === 'undefined') return null;
  if (sharedAudio) return sharedAudio;

  const audio = new Audio();
  audio.loop = true;
  audio.preload = 'metadata';
  audio.playsInline = true;
  audio.src = TRANSMEDIA_SECTION_AUDIO_URL;
  audio.volume = TRANSMEDIA_AMBIENT_DEFAULT_VOLUME;
  audio.load();

  audio.addEventListener('canplay', () => {
    sharedState = { ...sharedState, isReady: true };
    emit();
  });
  audio.addEventListener('play', () => {
    sharedState = { ...sharedState, isPlaying: true };
    emit();
  });
  audio.addEventListener('pause', () => {
    sharedState = { ...sharedState, isPlaying: false };
    emit();
  });
  audio.addEventListener('ended', () => {
    sharedState = { ...sharedState, isPlaying: false };
    emit();
  });

  sharedAudio = audio;
  sharedState = { ...sharedState, isReady: audio.readyState >= 2 };
  emit();
  return sharedAudio;
};

export const pauseTransmediaAmbient = () => {
  const audio = getTransmediaSectionAudio();
  if (!audio) return;
  audio.pause();
  emit();
};

export const setTransmediaAmbientVolume = (targetVolume) => {
  const audio = getTransmediaSectionAudio();
  if (!audio || sharedState.isMuted) return;
  audio.volume = Math.max(0, Math.min(1, targetVolume));
  if (targetVolume <= TRANSMEDIA_AMBIENT_MIN_AUDIBLE_VOLUME) {
    if (!audio.paused) audio.pause();
  } else if (audio.paused) {
    void audio.play().catch(() => {});
  }
  emit();
};

export const setTransmediaAmbientMuted = (nextMuted) => {
  const audio = getTransmediaSectionAudio();
  if (!audio) return;
  sharedState = { ...sharedState, isMuted: Boolean(nextMuted) };
  writeTransmediaAudioPreference(!nextMuted);
  // Quien enciende la bocina a propósito no espera el primer contacto.
  if (!nextMuted) esperaElPrimerContacto = false;
  if (nextMuted) {
    audio.pause();
    audio.volume = 0;
  } else {
    audio.volume = TRANSMEDIA_AMBIENT_DEFAULT_VOLUME;
    void audio.play().catch(() => {});
  }
  emit();
};

// El video del autor detiene la música (Carlos, 19 nov 2026: «la música de
// esa sección es para acompañar al usuario para que conteste todas las fases
// del método, pero […] cuando llega el video del autor, se empalman. Entonces
// el video del autor debería de ser detiene la música»). Se detiene y no
// vuelve sola en esta visita: el reintento automático y el regreso a la
// sección respetan la bandera. No toca la preferencia guardada, así que en la
// siguiente visita la música vuelve. También calla la pista del Hero, que es
// la que puede seguir sonando en las páginas de cada forma.
let detenidaPorVideoDelAutor = false;
export const transmediaDetenidaPorVideoDelAutor = () => detenidaPorVideoDelAutor;
export const detenerMusicaPorVideoDelAutor = () => {
  detenidaPorVideoDelAutor = true;
  if (sharedAudio && !sharedAudio.paused) sharedAudio.pause();
  pauseHeroAmbient();
  emit();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gatoencerrado:video-del-autor'));
  }
};

// El artefacto pausa la música (Carlos, 3 dic 2026: «la música tiene que
// pausar mientras está trabajando con el artefacto»). No es como el video del
// autor, que la detiene por la visita: esta pausa dura lo que el artefacto
// está abierto. Al cerrarlo vuelve lo que sonaba (la música de la sección o la
// del Hero, que es la que sigue en las páginas de cada forma), salvo que el
// video del autor la haya detenido o la persona la haya silenciado.
let artefactosAbiertos = 0;
let sonabaAntesDelArtefacto = { seccion: false, heroe: false };
export const transmediaPausadaPorArtefacto = () => artefactosAbiertos > 0;
export const pausarMusicaPorArtefacto = () => {
  artefactosAbiertos += 1;
  if (artefactosAbiertos > 1) return;
  const seccion = Boolean(sharedAudio && !sharedAudio.paused);
  const heroe = Boolean(getHeroAmbientState().isPlaying);
  sonabaAntesDelArtefacto = { seccion, heroe };
  if (seccion) sharedAudio.pause();
  if (heroe) pauseHeroAmbient();
  emit();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gatoencerrado:artefacto-abierto'));
  }
};
export const reanudarMusicaTrasArtefacto = () => {
  if (artefactosAbiertos === 0) return;
  artefactosAbiertos -= 1;
  if (artefactosAbiertos > 0) return;
  const { seccion, heroe } = sonabaAntesDelArtefacto;
  sonabaAntesDelArtefacto = { seccion: false, heroe: false };
  emit();
  if (detenidaPorVideoDelAutor) return;
  if (seccion && sharedAudio && !sharedState.isMuted) void sharedAudio.play().catch(() => {});
  if (heroe && !getHeroAmbientState().isMuted) {
    const volumen = getHeroAmbientAudio()?.volume ?? 0;
    void resumeHeroAmbientPlayback({
      targetVolume: volumen > HERO_AMBIENT_MIN_AUDIBLE_VOLUME ? volumen : HERO_AMBIENT_DEFAULT_VOLUME,
    });
  }
};

// Las tres esferas (Carlos, 3 dic 2026: «la música del segundo acto tiene que
// aparecer después de reconocer la forma. O sea, después de hacer clic en el
// CTA»). Mientras la persona juega, la música del Segundo acto espera; el botón
// «Forma parte del tuyo» la suelta dentro del mismo toque (en iPhone, el toque
// es lo que deja sonar al audio).
let esperaLasTresEsferas = false;
export const musicaEsperaLasTresEsferas = () => esperaLasTresEsferas;
export const esperarLasTresEsferas = () => {
  if (esperaLasTresEsferas) return;
  esperaLasTresEsferas = true;
  if (sharedAudio && !sharedAudio.paused) sharedAudio.pause();
  emit();
};
export const soltarMusicaTrasLasTresEsferas = () => {
  if (!esperaLasTresEsferas) return;
  esperaLasTresEsferas = false;
  emit();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gatoencerrado:musica-del-segundo-acto'));
  }
};

// El primer contacto con la pregunta madre (Carlos, 15 dic 2026: «quiero que
// la música de las 9 formas no aparezca en cuanto vemos el viewport […] es más
// dramático el efecto»; y enseguida: «quiero que la dramatización suceda la
// primera vez que se pone en contacto con la pregunta madre, no cuando voltea
// la tarjeta»). En cada visita la sección llega callada. La suelta, dentro
// del mismo toque, el primero que revela una pregunta madre: el aviso de una
// tarjeta (su primer tiempo; en escritorio, ya el cursor que asoma su
// pregunta), la tarjeta sin aviso que voltea a su pregunta, o destapar la
// pregunta en la ficha. En escritorio el navegador no deja sonar nada con el
// cursor solo si la persona aún no ha hecho clic en la página: entonces entra
// con su primer clic. Después se porta como siempre: suena a la
// vista de la sección y se apaga al salir. El giro que la recomendada hace
// sola no cuenta. Encender la bocina a propósito también la suelta.
let esperaElPrimerContacto = true;
export const musicaEsperaElPrimerContacto = () => esperaElPrimerContacto;
export const soltarMusicaAlPrimerContacto = () => {
  if (!esperaElPrimerContacto) return;
  esperaElPrimerContacto = false;
  emit();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gatoencerrado:musica-del-segundo-acto'));
  }
};

// Al abrir el cuaderno la música del Segundo acto se calla para siempre en este
// navegador y en la cuenta (Carlos, 10 dic 2026: «cuando se abra el cuaderno
// ya no se volverá a escuchar»). No toca la preferencia de la bocina: si la
// persona la enciende a propósito, suena.
const CALLADA_KEY = 'gatoencerrado:musica-del-segundo-acto-callada';
export const musicaDelSegundoActoCallada = () => {
  if (typeof window === 'undefined') return false;
  try { return Boolean(window.localStorage?.getItem(CALLADA_KEY)); } catch { return false; }
};
export const callarMusicaDelSegundoActo = () => {
  if (typeof window === 'undefined' || musicaDelSegundoActoCallada()) return;
  try { window.localStorage?.setItem(CALLADA_KEY, String(Date.now())); } catch { /* sin almacenamiento */ }
  if (sharedAudio && !sharedAudio.paused) sharedAudio.pause();
  emit();
  window.dispatchEvent(new CustomEvent('gatoencerrado:video-del-autor'));
};

export const toggleTransmediaAmbientMuted = () => {
  const nextMuted = !sharedState.isMuted;
  setTransmediaAmbientMuted(nextMuted);
  return nextMuted;
};
