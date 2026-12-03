import { useEffect, useState } from 'react';

// El póster nuevo entra cuando ya cargó (Carlos, 3 dic 2026, en el cuaderno
// del teléfono: «el fondo cambia de imagen con cada forma […] y además se
// carga una imagen»). Mientras baja, se queda el anterior; así el cambio de
// forma funde una imagen completa sobre la otra, sin el hueco que asomaba
// mientras la nueva se descargaba.
export default function usePosterYaCargado(url) {
  const [listo, setListo] = useState(url);
  useEffect(() => {
    if (!url || url === listo || typeof Image === 'undefined') return undefined;
    let vigente = true;
    const entrar = () => { if (vigente) setListo(url); };
    const img = new Image();
    img.onload = () => {
      if (typeof img.decode === 'function') img.decode().catch(() => {}).then(entrar);
      else entrar();
    };
    img.onerror = entrar;
    img.src = url;
    return () => { vigente = false; };
  }, [url]); // eslint-disable-line react-hooks/exhaustive-deps
  return listo;
}
