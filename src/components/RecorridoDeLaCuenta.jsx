import { useEffect } from 'react';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import {
  traerElRecorridoDeLaCuenta,
  bajarElMarcador,
  subirElMarcador,
  prepararDueno,
} from '@/lib/recorridoDeLaCuenta';

// El recorrido viaja con la cuenta (9 dic 2026). Con sesión:
//  · al abrir: baja el marcador de la cuenta y lo junta con el de aquí; la
//    primera vez en la pestaña, además, rellena con lo que el servidor sabe
//    (mi-recorrido) y, si algo cambió, recarga una sola vez para mostrarlo;
//  · cada 5 s, y al esconder la pestaña: sube lo que cambió;
//  · al volver a la pestaña: baja lo que otro navegador haya subido y, si
//    cambió algo, recarga para mostrarlo.
// En la vista previa DEV no corre: ahí el registro local es la verdad.
const ya = (userId) => `gatoencerrado:recorrido-traido:${userId}`;

export default function RecorridoDeLaCuenta() {
  const { user, session, isDevAuth } = useAuth();
  const userId = user?.id ?? null;
  const token = session?.access_token ?? null;
  useEffect(() => {
    if (!userId || !token || isDevAuth || typeof window === 'undefined') return undefined;
    let vivo = true;
    let primera = false;
    try {
      primera = !window.sessionStorage.getItem(ya(userId));
      window.sessionStorage.setItem(ya(userId), '1');
    } catch { /* sin almacenamiento */ }
    if (primera) prepararDueno(userId);
    (async () => {
      const bajadas = await bajarElMarcador(userId);
      const traidas = primera ? await traerElRecorridoDeLaCuenta(token) : 0;
      await subirElMarcador(userId);
      if (vivo && primera && bajadas + traidas > 0) window.location.reload();
    })().catch(() => {});
    const reloj = window.setInterval(() => { subirElMarcador(userId).catch(() => {}); }, 5000);
    const alCambiar = () => {
      if (document.visibilityState === 'hidden') { subirElMarcador(userId).catch(() => {}); return; }
      bajarElMarcador(userId).then((cambiadas) => { if (vivo && cambiadas > 0) window.location.reload(); }).catch(() => {});
    };
    const alSalir = () => { subirElMarcador(userId).catch(() => {}); };
    document.addEventListener('visibilitychange', alCambiar);
    window.addEventListener('pagehide', alSalir);
    return () => {
      vivo = false;
      window.clearInterval(reloj);
      document.removeEventListener('visibilitychange', alCambiar);
      window.removeEventListener('pagehide', alSalir);
    };
  }, [userId, token, isDevAuth]);
  return null;
}
