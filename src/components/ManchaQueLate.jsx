import { useEffect, useRef } from 'react';

// La mancha morada que late detrás de las tres escenas mínimas (Tercera
// llamada, «Hacemos una pausa…» y Bajar el telón).
//
// Antes cada escena la animaba con framer-motion sin parar: unas 75 escrituras
// de estilo por segundo cada una, toda la visita, estuviera o no a la vista
// (auditoría de eficiencia, 4 dic 2026). Ahora es una animación de CSS con el
// mismo latido (8 s, de 0,25 a 0,45 de opacidad y de 0,95 a 1,05 de escala):
// no ocupa al hilo principal, y se pausa cuando la escena sale de la pantalla.
// El margen cubre el desenfoque, que se sale de su caja.
export default function ManchaQueLate() {
  const ref = useRef(null);
  useEffect(() => {
    const nodo = ref.current;
    if (!nodo || typeof window === 'undefined' || typeof window.IntersectionObserver !== 'function') return undefined;
    const observador = new window.IntersectionObserver(
      (entradas) => {
        if (entradas[entradas.length - 1]?.isIntersecting) nodo.removeAttribute('data-fuera-de-vista');
        else nodo.setAttribute('data-fuera-de-vista', '');
      },
      { rootMargin: '320px 0px' },
    );
    observador.observe(nodo);
    return () => observador.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      className="mancha-que-late w-[85%] h-[85%] md:w-[70%] md:h-[70%] rounded-full bg-purple-600/30 blur-[100px]"
    />
  );
}
