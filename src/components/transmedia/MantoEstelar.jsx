import { useEffect, useMemo, useRef } from 'react';

// El manto estelar del cuaderno (vestíbulo sideral, 26 nov 2026): puntos fijos
// (la misma figura en cada visita) que titilan. Vive en su propio archivo
// desde el 3 dic 2026, para que el cuaderno del teléfono use el mismo manto
// que el de escritorio (Carlos: «Para que sea igual el fondo del escritorio a
// el del móvil. Cuando se abre el cuaderno»).
const ESTRELLAS = Array.from({ length: 140 }, (_, i) => ({
  id: i,
  left: ((i * 61 + 17) % 997) / 9.97,
  top: ((i * 89 + 31) % 991) / 9.91,
  size: i % 7 === 0 ? 2 : i % 3 === 0 ? 1.5 : 1,
  opacity: 0.25 + ((i * 13) % 7) * 0.1,
  delay: ((i * 37) % 50) / 10,
  duration: 3 + ((i * 17) % 40) / 10,
}));

// El parpadeo, con el mismo dibujo que el de CSS (`hero-star-twinkle`): de su
// brillo a un tercio y de vuelta, cada estrella con su ritmo y su desfase.
//
// Por qué no se queda en CSS (auditoría de eficiencia, 4 dic 2026): una
// animación de CSS avisa a la página cada vez que termina una vuelta, y la
// página escucha esos avisos. Con 140 estrellas, cada una a su ritmo, el
// navegador despertaba unas 45 veces por segundo y en cada una recalculaba las
// 140: un sexto del tiempo del teléfono con el cuaderno abierto, solo en eso.
// Animadas con `element.animate()` no hay avisos: mismo parpadeo, cuatro
// veces menos trabajo.
//
// Quién decide la pausa sigue siendo el CSS (`animation-play-state: paused`
// sobre las estrellas de un manto tapado, en index.css); aquí solo se obedece.
// Sin `element.animate()` o con movimiento reducido, no se hace nada y queda
// lo que diga el CSS.
function useParpadeo(ref) {
  useEffect(() => {
    const manto = ref.current;
    if (!manto || typeof window === 'undefined') return undefined;
    if (typeof manto.animate !== 'function' || typeof window.MutationObserver !== 'function') return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return undefined;
    const nodos = [...manto.children];
    if (nodos.length !== ESTRELLAS.length) return undefined;
    const animaciones = nodos.map((nodo, i) => {
      const { opacity, duration, delay } = ESTRELLAS[i];
      return nodo.animate(
        [
          { opacity, easing: 'ease-in-out' },
          { opacity: opacity * 0.32, easing: 'ease-in-out' },
          { opacity },
        ],
        { duration: duration * 1000, delay: delay * 1000, iterations: Infinity },
      );
    });
    // Apaga la animación de CSS de estas estrellas (index.css).
    manto.setAttribute('data-titila-por-codigo', '');

    let enPausa = false;
    const obedecer = () => {
      const debe = window.getComputedStyle(nodos[0]).animationPlayState === 'paused';
      if (debe === enPausa) return;
      enPausa = debe;
      animaciones.forEach((a) => (debe ? a.pause() : a.play()));
    };
    // Lo que puede tapar o destapar un manto: el cuaderno del teléfono marca
    // la página; la cabina del regreso entra y sale de <body>, y al salir
    // hacia el cuaderno cambia un atributo.
    const alCambiarLaPagina = new window.MutationObserver(obedecer);
    alCambiarLaPagina.observe(document.documentElement, { attributes: true, attributeFilter: ['data-cuaderno-con-manto'] });
    alCambiarLaPagina.observe(document.body, { childList: true });
    const alSalirLaCabina = new window.MutationObserver(obedecer);
    alSalirLaCabina.observe(document.body, { attributes: true, attributeFilter: ['data-pozo-al-cuaderno'], subtree: true });
    obedecer();

    return () => {
      alCambiarLaPagina.disconnect();
      alSalirLaCabina.disconnect();
      animaciones.forEach((a) => a.cancel());
      manto.removeAttribute('data-titila-por-codigo');
    };
  }, [ref]);
}

export function MantoEstelar() {
  const estrellas = useMemo(() => ESTRELLAS, []);
  const ref = useRef(null);
  useParpadeo(ref);
  return (
    <div ref={ref} aria-hidden="true" className="vestibulo-sideral__manto">
      {estrellas.map((s) => (
        <span
          key={s.id}
          className="vestibulo-sideral__estrella"
          style={{
            left: `${s.left}%`,
            top: `${s.top}%`,
            width: s.size,
            height: s.size,
            '--star-opacity': s.opacity,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.duration}s`,
          }}
        />
      ))}
    </div>
  );
}

export default MantoEstelar;
