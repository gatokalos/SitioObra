import { useEffect, useRef, useState } from 'react';
import useScrambleText from '@/hooks/useScrambleText';
import { cuentaDelRegreso } from '@/lib/cuentaDelRegreso';

// El temporizador del regreso, emblemático (Carlos, 2 dic 2026, noche: «no me
// hagas una cosa nimia […] usa la tipografía, el efecto como de los títulos
// rotativos, usa el shuffle»): las cifras en la letra de los títulos con su
// material perlado, entran desenfocadas como los subtítulos del hero y se
// barajan con el «#» de las tarjetas de transición; cada minuto que cambia
// vuelve a barajarse solo la cifra que cambió, como un tablero de llegadas.
// Va dentro del párrafo del bloque, por eso todo es <span>.
const DIGITOS = '0123456789';
const dos = (n) => String(Math.max(0, n)).padStart(2, '0');

function Cifra({ valor, unidad, retraso, activo }) {
  const [lista, setLista] = useState(false);
  useEffect(() => {
    if (!activo) return undefined;
    const t = window.setTimeout(() => setLista(true), retraso);
    return () => window.clearTimeout(t);
  }, [activo, retraso]);
  const texto = useScrambleText(valor, { active: lista, hashAccents: true, alphabet: DIGITOS });
  return (
    <span className={`cuenta-regreso__grupo${lista ? ' cuenta-regreso__grupo--lista' : ''}`}>
      <span className="cuenta-regreso__cifra font-display titulo-perlado">{texto}</span>
      <span className="cuenta-regreso__unidad">{unidad}</span>
    </span>
  );
}

// ¿Ya se ve? El cuaderno se enciende con fundidos que no duran siempre lo
// mismo; las cifras esperan a que el temporizador esté a la vista para que el
// barajado no pase a oscuras.
const seVe = (e) => {
  const r = e.getBoundingClientRect();
  if (r.width === 0 || r.bottom <= 0 || r.top >= window.innerHeight) return false;
  let opacidad = 1;
  for (let n = e; n && n !== document.body; n = n.parentElement) {
    const cs = window.getComputedStyle(n);
    if (cs.visibility === 'hidden' || cs.display === 'none') return false;
    opacidad *= Number.parseFloat(cs.opacity || '1');
  }
  return opacidad > 0.85;
};

// `ceja`: lo que dice arriba de las cifras (en La Réplica, «Tu réplica se abre en»).
export default function CuentaDelRegreso({ fecha, respaldo = null, ceja = 'Tu pregunta vuelve en' }) {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    // Al minuto, alineado con el reloj para que la cifra cambie a su tiempo.
    let reloj = null;
    const arranque = window.setTimeout(() => {
      setAhora(Date.now());
      reloj = window.setInterval(() => setAhora(Date.now()), 60000);
    }, 60000 - (Date.now() % 60000) + 50);
    return () => { window.clearTimeout(arranque); if (reloj) window.clearInterval(reloj); };
  }, []);
  const raiz = useRef(null);
  const [aLaVista, setALaVista] = useState(false);
  useEffect(() => {
    if (aLaVista) return undefined;
    let cuadro = 0;
    const inicio = performance.now();
    const mirar = () => {
      if (raiz.current && seVe(raiz.current)) { setALaVista(true); return; }
      if (performance.now() - inicio > 8000) { setALaVista(true); return; }
      cuadro = window.requestAnimationFrame(mirar);
    };
    cuadro = window.requestAnimationFrame(mirar);
    return () => window.cancelAnimationFrame(cuadro);
  }, [aLaVista]);
  const frase = cuentaDelRegreso(fecha, ahora);
  if (!frase) return respaldo;
  const t = new Date(fecha).getTime() - ahora;
  if (t <= 0) return frase;
  const dias = Math.floor(t / 864e5);
  const horas = Math.floor((t % 864e5) / 36e5);
  const minutos = Math.floor((t % 36e5) / 6e4);
  return (
    <span ref={raiz} className="cuenta-regreso" role="timer" aria-label={frase}>
      <span className="cuenta-regreso__ceja" aria-hidden="true">{ceja}</span>
      <span className="cuenta-regreso__marcador" aria-hidden="true">
        <Cifra valor={dos(dias)} unidad={dias === 1 ? 'día' : 'días'} retraso={150} activo={aLaVista} />
        <span className="cuenta-regreso__punto">·</span>
        <Cifra valor={dos(horas)} unidad={horas === 1 ? 'hora' : 'horas'} retraso={400} activo={aLaVista} />
        <span className="cuenta-regreso__punto">·</span>
        <Cifra valor={dos(minutos)} unidad="min" retraso={650} activo={aLaVista} />
      </span>
    </span>
  );
}
