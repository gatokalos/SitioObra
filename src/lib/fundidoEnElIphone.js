// El fundido de la música en el iPhone (Carlos, 12 dic 2026).
//
// DESCONECTADO el 13 dic 2026: tras publicarlo, el sitio y la app se cerraban en
// el iPhone de Carlos (galería y pregunta diferida). Sospecha, no diagnóstico:
// nadie lo llama hasta saber si los cierres paran sin él.
//
// Safari en iOS y iPadOS no deja que la página cambie el volumen de un <audio>:
// el elemento suena siempre a volumen completo y `volume` se lee como 1. Los
// fundidos por volumen del hero (según el scroll) y de la sección de las formas
// (al salir de ella) nunca sonaban en el teléfono: la música seguía fuerte y, al
// final del fundido, se cortaba de tajón. En escritorio sí se oían.
//
// Aquí, solo donde el volumen no obedece, el audio pasa por un nodo de ganancia
// de Web Audio (que en iOS sí acepta fundidos), y `volume` y `muted` de ese
// elemento se redirigen a la ganancia. El resto del código sigue escribiendo
// `audio.volume = x` como siempre. En escritorio y Android no cambia nada.
//
// Requisitos: llamar antes de ponerle `src` al audio (Web Audio necesita
// `crossOrigin`; el almacenamiento de Supabase responde con CORS abierto).

let contexto = null;
let volumenObedece = null;

const forzadoEnEnsayo = () => {
  if (!import.meta.env.DEV) return false;
  try {
    return window.localStorage.getItem('gatoencerrado:ensayo-fundido-webaudio') === '1';
  } catch {
    return false;
  }
};

const elVolumenObedece = () => {
  if (volumenObedece !== null) return volumenObedece;
  try {
    const prueba = document.createElement('audio');
    prueba.volume = 0.5;
    volumenObedece = Math.abs(prueba.volume - 0.5) < 0.01 && !forzadoEnEnsayo();
  } catch {
    volumenObedece = true;
  }
  return volumenObedece;
};

// El contexto nace suspendido: solo un gesto (tocar, hacer clic, una tecla) lo
// despierta. Se escucha en captura para que despierte antes de que el código
// del sitio intente reproducir la música en ese mismo gesto.
const despertar = () => {
  if (contexto && contexto.state !== 'running') {
    contexto.resume().catch(() => {});
  }
};

const obtenerContexto = () => {
  if (contexto) return contexto;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  try {
    contexto = new Ctx();
  } catch {
    return null;
  }
  // Como un <audio> normal: suena aunque el iPhone tenga el interruptor de
  // silencio puesto (Web Audio, por omisión, lo respeta).
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch {
    // Safari anterior a 16.4: sin audioSession.
  }
  ['touchstart', 'touchend', 'pointerdown', 'click', 'keydown'].forEach((tipo) => {
    window.addEventListener(tipo, despertar, { capture: true, passive: true });
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') despertar();
  });
  return contexto;
};

export const prepararFundidoEnElIphone = (audio) => {
  if (typeof window === 'undefined' || !audio || elVolumenObedece()) return;
  const ctx = obtenerContexto();
  if (!ctx) return;

  let ganancia;
  try {
    audio.crossOrigin = 'anonymous';
    ganancia = ctx.createGain();
    ctx.createMediaElementSource(audio).connect(ganancia).connect(ctx.destination);
  } catch {
    return;
  }

  const mutedNativo = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'muted');
  let volumen = 1;
  let callado = false;
  ganancia.gain.value = volumen;

  // Cada escritura llega con un suavizado de ~15 ms: los fundidos escriben un
  // valor por cuadro, y así no chasquean entre uno y otro.
  const aplicar = () => {
    const valor = callado ? 0 : volumen;
    try {
      ganancia.gain.cancelScheduledValues(ctx.currentTime);
      ganancia.gain.setTargetAtTime(valor, ctx.currentTime, 0.015);
    } catch {
      ganancia.gain.value = valor;
    }
  };

  Object.defineProperty(audio, 'volume', {
    configurable: true,
    get: () => volumen,
    set: (valor) => {
      const n = Number(valor);
      if (!Number.isFinite(n)) return;
      volumen = Math.max(0, Math.min(1, n));
      aplicar();
    },
  });

  // `muted` también pasa al elemento, para que el arranque en silencio (que
  // iOS sí permite sin gesto) siga funcionando como antes.
  Object.defineProperty(audio, 'muted', {
    configurable: true,
    get: () => callado,
    set: (valor) => {
      callado = Boolean(valor);
      try {
        mutedNativo?.set?.call(audio, callado);
      } catch {
        // noop
      }
      aplicar();
    },
  });

  audio.addEventListener('play', despertar);
};
