import { useEffect } from 'react';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { traerElRecorridoDeLaCuenta } from '@/lib/recorridoDeLaCuenta';

// Al iniciar sesión (o al abrir con la sesión puesta), una vez por pestaña,
// trae el recorrido de la cuenta y, si completó algo, recarga una sola vez
// para que la galería, las tarjetas y el cuaderno lo muestren (9 dic 2026).
// En la vista previa DEV no corre: ahí el registro local es la verdad.
const ya = (userId) => `gatoencerrado:recorrido-traido:${userId}`;

export default function RecorridoDeLaCuenta() {
  const { user, session, isDevAuth } = useAuth();
  const userId = user?.id ?? null;
  const token = session?.access_token ?? null;
  useEffect(() => {
    if (!userId || !token || isDevAuth || typeof window === 'undefined') return;
    try {
      if (window.sessionStorage.getItem(ya(userId))) return;
      window.sessionStorage.setItem(ya(userId), '1');
    } catch { return; }
    let vivo = true;
    traerElRecorridoDeLaCuenta(token).then((cambiadas) => {
      if (vivo && cambiadas > 0) window.location.reload();
    });
    return () => { vivo = false; };
  }, [userId, token, isDevAuth]);
  return null;
}
