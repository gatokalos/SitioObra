import { useEffect, useRef, useCallback } from 'react';
import {
  getTransmediaSectionAudio,
  musicaEsperaLasTresEsferas,
  musicaEsperaElPrimerContacto,
  musicaDelSegundoActoCallada,
  pauseTransmediaAmbient,
  readTransmediaAudioPreference,
  transmediaDetenidaPorVideoDelAutor,
  transmediaPausadaPorArtefacto,
  TRANSMEDIA_AMBIENT_DEFAULT_VOLUME,
  TRANSMEDIA_AMBIENT_MIN_AUDIBLE_VOLUME,
  TRANSMEDIA_AMBIENT_DUCK_VOLUME,
} from '@/lib/transmediaSectionAudio';

const FADE_DURATION_MS = 800;
const IDLE_RETRY_MS = 6000;

const useTransmediaSectionAudio = ({ isSilvestrePlaying }) => {
  const sectionRef  = useRef(null);
  const isActiveRef = useRef(false);
  const isDuckedRef = useRef(false);
  const fadeRafRef  = useRef(null);

  const fadeTo = useCallback((targetVolume, durationMs = FADE_DURATION_MS) => {
    const audio = getTransmediaSectionAudio();
    console.log('[TransmediaAudio] fadeTo()', { targetVolume, durationMs, fromVolume: audio?.volume, paused: audio?.paused });
    if (!audio) return;
    if (fadeRafRef.current) cancelAnimationFrame(fadeRafRef.current);
    const startVolume = audio.volume;
    const startTime   = Date.now();
    const step = () => {
      const a = getTransmediaSectionAudio();
      if (!a) return;
      const progress = Math.min((Date.now() - startTime) / durationMs, 1);
      a.volume = Math.max(0, Math.min(1, startVolume + (targetVolume - startVolume) * progress));
      if (progress < 1) {
        fadeRafRef.current = requestAnimationFrame(step);
      } else {
        fadeRafRef.current = null;
        if (targetVolume <= TRANSMEDIA_AMBIENT_MIN_AUDIBLE_VOLUME && !a.paused) a.pause();
      }
    };
    fadeRafRef.current = requestAnimationFrame(step);
  }, []);

  // Lo que la deja sonar (lo comparten attemptPlay y el desbloqueo del primer toque).
  const puedeSonar = useCallback(() => {
    if (readTransmediaAudioPreference() === false) return false;
    // Después del video del autor la música no vuelve sola (19 nov 2026), y
    // con un artefacto abierto espera a que se cierre (3 dic 2026).
    if (transmediaDetenidaPorVideoDelAutor() || transmediaPausadaPorArtefacto()) return false;
    // Después de abrir el cuaderno ya no vuelve (10 dic 2026).
    if (musicaDelSegundoActoCallada()) return false;
    // Mientras las tres esferas están en juego, espera al botón (3 dic 2026).
    if (musicaEsperaLasTresEsferas()) return false;
    // Llega callada: la suelta el primer contacto con una pregunta madre
    // (Carlos, 15 dic 2026).
    if (musicaEsperaElPrimerContacto()) return false;
    return true;
  }, []);

  const attemptPlay = useCallback(() => {
    const audio = getTransmediaSectionAudio();
    console.log('[TransmediaAudio] attemptPlay()', { hasAudio: !!audio, pref: readTransmediaAudioPreference(), paused: audio?.paused, volume: audio?.volume, src: audio?.src, readyState: audio?.readyState });
    if (!audio || !puedeSonar()) return;
    // Cancelar cualquier fade-to-0 en curso para evitar que pause el audio
    // justo después de que play() lo haya arrancado (race condition con RAF).
    if (fadeRafRef.current) {
      cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = null;
    }
    audio.muted = false;
    audio.volume = TRANSMEDIA_AMBIENT_DEFAULT_VOLUME;
    void audio.play().then(() => {
      console.log('[TransmediaAudio] play() resolved OK', { paused: audio.paused, volume: audio.volume });
    }).catch((err) => {
      console.log('[TransmediaAudio] play() REJECTED', err?.name, err?.message);
    });
  }, [puedeSonar]);

  // Pre-unlock del elemento de audio en el primer gesto del usuario (necesario en iOS Safari:
  // play() desde IntersectionObserver no está en el call stack del gesto y es bloqueado).
  // Si la música ya suena no hay nada que desbloquear: antes el primer toque
  // de la visita la dejaba sonando en volumen 0 (15 dic 2026; en la ficha de
  // escritorio la pregunta se destapa con el cursor, antes del clic). Al
  // terminar, si la música ya puede sonar y la sección está a la vista, se
  // queda sonando a su volumen: el mismo toque la soltó, o la soltó antes el
  // cursor sobre una pregunta y el navegador no la dejó sonar sin un clic.
  useEffect(() => {
    const preUnlock = () => {
      if (readTransmediaAudioPreference() === false) return;
      const audio = getTransmediaSectionAudio();
      if (!audio || !audio.paused) return;
      audio.muted = true;
      audio.volume = 0;
      void audio.play().then(() => {
        audio.muted = false;
        if (puedeSonar() && isActiveRef.current && !isDuckedRef.current) {
          audio.volume = TRANSMEDIA_AMBIENT_DEFAULT_VOLUME;
          return;
        }
        audio.pause();
        audio.volume = 0;
      }).catch(() => {
        audio.muted = false;
      });
    };
    window.addEventListener('pointerdown', preUnlock, { once: true, passive: true });
    return () => window.removeEventListener('pointerdown', preUnlock);
  }, [puedeSonar]);

  // IntersectionObserver: start when section enters, stop when it leaves
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    const dispatchHeroHold = (hold) =>
      window.dispatchEvent(new CustomEvent('gatoencerrado:hero-ambient-hold', { detail: { hold } }));

    const observer = new IntersectionObserver(
      (entries) => {
        const isVisible = entries[0].isIntersecting;
        console.log('[TransmediaAudio] IntersectionObserver', { isVisible, ratio: entries[0].intersectionRatio, isDucked: isDuckedRef.current });
        isActiveRef.current = isVisible;
        if (isVisible) {
          dispatchHeroHold(true);
          if (!isDuckedRef.current) attemptPlay();
        } else {
          dispatchHeroHold(false);
          fadeTo(0, 600);
        }
      },
      { threshold: 0.08 },
    );

    console.log('[TransmediaAudio] observer.observe() attached to section', section);
    observer.observe(section);
    return () => observer.disconnect();
  }, [attemptPlay, fadeTo]);

  // El video del autor detiene la música: se cancela cualquier fundido en
  // curso para que no la vuelva a subir (19 nov 2026).
  useEffect(() => {
    const alVideoDelAutor = () => {
      if (fadeRafRef.current) {
        cancelAnimationFrame(fadeRafRef.current);
        fadeRafRef.current = null;
      }
    };
    window.addEventListener('gatoencerrado:video-del-autor', alVideoDelAutor);
    // Lo mismo al abrir un artefacto: un fundido a cero que terminara después
    // de cerrarlo volvería a pausar la música recién reanudada (3 dic 2026).
    window.addEventListener('gatoencerrado:artefacto-abierto', alVideoDelAutor);
    return () => {
      window.removeEventListener('gatoencerrado:video-del-autor', alVideoDelAutor);
      window.removeEventListener('gatoencerrado:artefacto-abierto', alVideoDelAutor);
    };
  }, []);

  // El botón de las tres esferas suelta la música: arranca en el mismo toque
  // si la sección está a la vista (3 dic 2026). El primer contacto con la
  // pregunta madre la suelta por el mismo aviso (15 dic 2026).
  useEffect(() => {
    const alSoltar = () => {
      if (isActiveRef.current && !isDuckedRef.current) attemptPlay();
    };
    window.addEventListener('gatoencerrado:musica-del-segundo-acto', alSoltar);
    return () => window.removeEventListener('gatoencerrado:musica-del-segundo-acto', alSoltar);
  }, [attemptPlay]);

  // Duck / unduck when Silvestre speaks
  useEffect(() => {
    console.log('[TransmediaAudio] isSilvestrePlaying changed ->', isSilvestrePlaying, { wasDucked: isDuckedRef.current, isActive: isActiveRef.current });
    if (isSilvestrePlaying) {
      isDuckedRef.current = true;
      fadeTo(TRANSMEDIA_AMBIENT_DUCK_VOLUME, 500);
    } else if (isDuckedRef.current) {
      isDuckedRef.current = false;
      if (isActiveRef.current) fadeTo(TRANSMEDIA_AMBIENT_DEFAULT_VOLUME, 800);
    }
  }, [isSilvestrePlaying, fadeTo]);

  // Retomar cuando cierra una vitrina (necesario en iOS: el IntersectionObserver
  // no siempre re-dispara al restaurar body desde position:fixed)
  useEffect(() => {
    const onShowcaseVisibility = (event) => {
      if (Boolean(event?.detail?.open)) return;
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const inViewport = rect.top < window.innerHeight && rect.bottom > 0;
      if (inViewport) {
        isActiveRef.current = true;
        if (!isDuckedRef.current) attemptPlay();
      }
    };
    window.addEventListener('gatoencerrado:showcase-visibility', onShowcaseVisibility);
    return () => window.removeEventListener('gatoencerrado:showcase-visibility', onShowcaseVisibility);
  }, [attemptPlay]);

  // Pause on tab hidden / app switch — mirrors Hero's blur+visibilitychange guardrails
  useEffect(() => {
    let shouldResumeAfterFocus = false;

    const onBlur = () => {
      const audio = getTransmediaSectionAudio();
      if (!audio) return;
      shouldResumeAfterFocus = !audio.paused && audio.volume > TRANSMEDIA_AMBIENT_MIN_AUDIBLE_VOLUME;
      if (shouldResumeAfterFocus) pauseTransmediaAmbient();
    };

    const onFocus = () => {
      if (document.visibilityState !== 'visible') return;
      if (shouldResumeAfterFocus && isActiveRef.current && !isDuckedRef.current) {
        attemptPlay();
      }
      shouldResumeAfterFocus = false;
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        shouldResumeAfterFocus = false; // visibilitychange ya lo maneja onBlur no aplica aquí
        pauseTransmediaAmbient();
      } else if (isActiveRef.current && !isSilvestrePlaying) {
        attemptPlay();
      }
    };

    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [attemptPlay, isSilvestrePlaying]);

  // Auto-recuperación: si el navegador pausó el audio por su cuenta (sesión de
  // audio de iOS al entrar un video a fullscreen, IntersectionObserver que no
  // se re-disparó al restaurar el body desde position:fixed, etc.) sin que el
  // usuario haya pedido silencio, lo reintenta cada IDLE_RETRY_MS — igual que
  // el guardrail que ya existe en Hero.jsx para su propia pista ambient.
  useEffect(() => {
    const idleRetryId = window.setInterval(() => {
      if (readTransmediaAudioPreference() === false) return;
      if (!isActiveRef.current || isDuckedRef.current) return;
      if (document.visibilityState !== 'visible' || !document.hasFocus()) return;
      const audio = getTransmediaSectionAudio();
      if (!audio || !audio.paused) return;
      attemptPlay();
    }, IDLE_RETRY_MS);
    return () => window.clearInterval(idleRetryId);
  }, [attemptPlay]);

  // Cleanup on unmount
  useEffect(() => () => {
    if (fadeRafRef.current) cancelAnimationFrame(fadeRafRef.current);
    fadeTo(0, 400);
    window.dispatchEvent(new CustomEvent('gatoencerrado:hero-ambient-hold', { detail: { hold: false } }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { transmediaSectionRef: sectionRef };
};

export default useTransmediaSectionAudio;
