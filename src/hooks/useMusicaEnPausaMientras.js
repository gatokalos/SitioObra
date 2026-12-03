import { useEffect } from 'react';
import { pausarMusicaPorArtefacto, reanudarMusicaTrasArtefacto } from '@/lib/transmediaSectionAudio';

// Mientras el artefacto de la forma está abierto, la música del sitio queda en
// pausa; al cerrarlo, vuelve lo que sonaba (Carlos, 3 dic 2026: «la música
// tiene que pausar mientras está trabajando con el artefacto»).
export default function useMusicaEnPausaMientras(abierto) {
  useEffect(() => {
    if (!abierto) return undefined;
    pausarMusicaPorArtefacto();
    return () => reanudarMusicaTrasArtefacto();
  }, [abierto]);
}
