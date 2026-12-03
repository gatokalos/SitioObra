import { useEffect, useState } from 'react';

// ¿Teléfono o tableta? El mismo corte del sitio: menos de 1024 px.
const CONSULTA = '(max-width: 1023px)';

export default function useEsTelefono() {
  const [es, setEs] = useState(() => typeof window !== 'undefined' && window.matchMedia(CONSULTA).matches);
  useEffect(() => {
    const m = window.matchMedia(CONSULTA);
    const cambio = () => setEs(m.matches);
    m.addEventListener?.('change', cambio);
    return () => m.removeEventListener?.('change', cambio);
  }, []);
  return es;
}
