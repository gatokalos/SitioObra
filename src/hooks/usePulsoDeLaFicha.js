import { useCallback, useEffect, useRef, useState } from 'react';

// El pulso de la ficha en su página propia (la del teléfono), igual que en la
// ficha de escritorio (Carlos, 9 dic 2026): escondido «para no atiborrar»
// (30 nov) y, recorrido el método, «Déjame un pulso →» lo destapa ahí mismo,
// debajo del recuadro. Si quedó abajo, la página baja lo justo para verlo.
const usePulsoDeLaFicha = () => {
  const [aLaVista, setALaVista] = useState(false);
  const ref = useRef(null);
  const quiereVerlo = useRef(false);
  const destapar = useCallback(() => {
    quiereVerlo.current = true;
    setALaVista(true);
  }, []);
  useEffect(() => {
    if (!aLaVista || !quiereVerlo.current) return undefined;
    quiereVerlo.current = false;
    const cuadro = window.requestAnimationFrame(() => {
      ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    return () => window.cancelAnimationFrame(cuadro);
  }, [aLaVista]);
  return { aLaVista, destapar, ref };
};

export default usePulsoDeLaFicha;
