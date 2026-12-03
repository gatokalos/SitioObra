import { useEffect, useState } from 'react';
import { cuentaDelRegreso } from '@/lib/cuentaDelRegreso';

// El temporizador del regreso, al minuto. Sin fecha, el texto de respaldo.
export default function CuentaDelRegreso({ fecha, respaldo = null }) {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const reloj = window.setInterval(() => setAhora(Date.now()), 60000);
    return () => window.clearInterval(reloj);
  }, []);
  return cuentaDelRegreso(fecha, ahora) ?? respaldo;
}
