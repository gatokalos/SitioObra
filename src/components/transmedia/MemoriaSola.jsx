import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import ResonanceModal from '@/components/portal/ResonanceModal';
import { patchResonanceRecord } from '@/lib/bitacoraShared';
import { MantoEstelar } from '@/components/transmedia/MantoEstelar';

// La Memoria por sí sola (Carlos, 24 nov 2026). «Hilar mi memoria», en el
// bloque de bambalinas de la tarjeta, abre la Memoria con la constelación en
// su propia capa, sin pasar por la ficha.
//
// Desde el 26 nov 2026 es el cuaderno en el vestíbulo sideral (maqueta
// «Cuaderno en el vestíbulo sideral», aprobada por Carlos): el proscenio se
// aleja y se desenfoca, queda el manto estelar a pantalla completa y el
// cuaderno vive dentro del perímetro de la ficha, sin marco: las esferas, el
// bloque morado al centro y la línea de la forma abajo. La flecha de regreso
// cierra el cuaderno y baja al proscenio, donde solo queda su tarjeta.

// El manto: puntos fijos (la misma figura en cada visita) que titilan. Vive en
// MantoEstelar.jsx desde el 3 dic 2026 (también lo usa el cuaderno del
// teléfono); se reexporta aquí para quien ya lo importaba de este archivo.
export { MantoEstelar };

// Al abrir el miniverso (escritorio): el contenido se apaga, el perímetro se
// dibuja con el trazo del título, la esfera elegida viaja al emblema de la
// ficha (que ya se abrió debajo, en su lugar) y el vestíbulo se desvanece.
const CURVA_DEL_VIAJE = [0.65, 0, 0.25, 1];

export default function MemoriaSola({
  portal,
  question,
  isMobileViewport,
  onCerrar,
  onAbrirMiniverso,
  onTransicionHecha,
  onRequireLogin,
  onEmpezarOtraForma = null,
  deGolpe = false,
  // De la ficha al cuaderno: el emblema de la ficha viaja a su esfera en la
  // constelación, la animación de entrada en reversa (Carlos, 2 dic 2026,
  // noche: «que el icono se traslade al lugar canónico del cuaderno y así se
  // desarma la ficha del miniverso»). { src, desde: { left, top, width } }.
  vuelta = null,
  // Desde la ficha en pantallas angostas, el cuaderno entra cuando la página
  // ya se apagó (ms; 10 dic 2026). Antes entraba en el toque, con la ficha
  // todavía viva debajo.
  cuadernoTarde = 0,
  // De vuelta de la ficha por la flecha: el cuaderno del teléfono llega sin la
  // pantallita (10 dic 2026).
  sinPantallita = false,
}) {
  const capaRef = useRef(null);
  const [viaje, setViaje] = useState(null);
  // En cuanto empieza el viaje a la ficha, el cuaderno se desmonta (no solo se
  // vuelve invisible): en la app instalada del iPhone, con el cuaderno, la
  // galería y la ficha vivos a la vez, la app se cerraba (9 dic 2026).
  const [cuadernoFuera, setCuadernoFuera] = useState(false);
  const [cuadernoListo, setCuadernoListo] = useState(!cuadernoTarde);
  useEffect(() => {
    if (cuadernoListo) return undefined;
    const t = window.setTimeout(() => setCuadernoListo(true), cuadernoTarde);
    return () => window.clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [retirandose, setRetirandose] = useState(false);
  const relojes = useRef([]);
  // La vuelta: «esperando» (el emblema donde estaba en la ficha, el cuaderno
  // aún apagado), «viajando» (a su esfera; el cuaderno se enciende) y
  // «llegando» (se funde sobre la esfera).
  const [regreso, setRegreso] = useState(() => (vuelta?.src && vuelta?.desde ? { ...vuelta, hasta: null, fase: 'esperando' } : null));
  useEffect(() => {
    if (!regreso) return undefined;
    let intentos = 0;
    const buscar = () => {
      const esfera = capaRef.current?.querySelector('[data-cuaderno-en-el-vestibulo] button[aria-current="true"]');
      const r = esfera?.getBoundingClientRect();
      if (r && r.width > 0) {
        setRegreso((v) => (v ? { ...v, hasta: { left: r.left, top: r.top, width: r.width }, fase: 'viajando' } : v));
        return;
      }
      intentos += 1;
      if (intentos < 90) window.requestAnimationFrame(buscar);
      else setRegreso(null);
    };
    relojes.current.push(window.setTimeout(() => window.requestAnimationFrame(buscar), 450));
    return undefined;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => relojes.current.forEach((t) => window.clearTimeout(t)), []);
  const abrirMiniverso = (showcaseId = null) => {
    if (viaje) return;
    if (!showcaseId && portal) patchResonanceRecord(portal, { volver_al_miniverso: true });
    // En el teléfono el cuaderno no es el del vestíbulo: va en la ventana de
    // siempre, en su propia capa encima (ResonanceModal,
    // data-ventana-sobre-el-vestibulo). Ahí se busca la elegida, para que
    // también en el teléfono viaje a la ficha, y la ventana se funde mientras
    // viaja (9 dic 2026, una sola ficha).
    const ventana = document.querySelector('[data-ventana-sobre-el-vestibulo]');
    const esfera = capaRef.current?.querySelector('[data-cuaderno-en-el-vestibulo] button[aria-current="true"]')
      ?? [...(ventana?.querySelectorAll('button[aria-current="true"][title]') ?? [])].find((e) => e.getBoundingClientRect().width > 0);
    const caja = esfera?.getBoundingClientRect();
    const src = esfera?.querySelector('img')?.getAttribute('src') ?? null;
    if (!onAbrirMiniverso?.(showcaseId)) return;
    document.documentElement.setAttribute('data-vestibulo-abriendo', '');
    relojes.current.push(window.setTimeout(() => setCuadernoFuera(true), 350));
    setViaje({ src, desde: caja ? { left: caja.left, top: caja.top, width: caja.width } : null, hasta: null });
    let intentos = 0;
    const buscar = () => {
      // El primero que se vea: con el método en la ficha, el emblema de arriba
      // se escondió y vive en la puerta (30 nov 2026); la esfera llega ahí.
      const destino = [...document.querySelectorAll('[data-emblema-de-la-ficha]')].find((e) => e.getBoundingClientRect().width > 0);
      const r = destino?.getBoundingClientRect();
      if (r && r.width > 0) {
        setViaje((v) => (v ? { ...v, hasta: { left: r.left, top: r.top, width: r.width } } : v));
        return;
      }
      intentos += 1;
      if (intentos < 60) window.requestAnimationFrame(buscar);
    };
    relojes.current.push(window.setTimeout(() => window.requestAnimationFrame(buscar), 350));
    relojes.current.push(window.setTimeout(() => setRetirandose(true), 1900));
    relojes.current.push(window.setTimeout(() => onTransicionHecha?.(), 2500));
  };
  // El proscenio se aleja hacia el centro de lo que se está viendo.
  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const raiz = document.documentElement;
    raiz.style.setProperty('--vestibulo-origen-y', `${window.scrollY + window.innerHeight / 2}px`);
    raiz.setAttribute('data-vestibulo', '');
    return () => { raiz.removeAttribute('data-vestibulo'); raiz.removeAttribute('data-vestibulo-abriendo'); };
  }, []);

  if (typeof document === 'undefined') return null;
  return createPortal(
    <motion.div
      ref={capaRef}
      className={`vestibulo-sideral fixed inset-0 z-[150]${viaje ? ' vestibulo-sideral--abriendo' : ''}${regreso?.fase === 'esperando' ? ' vestibulo-sideral--volviendo' : ''}`}
      initial={{ opacity: deGolpe ? 1 : 0 }}
      animate={{ opacity: retirandose ? 0 : 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: retirandose ? 0.55 : 0.9, ease: 'easeOut' }}
      style={{ pointerEvents: retirandose ? 'none' : undefined }}
      data-memoria-sola
      data-vestibulo-sideral
    >
      <MantoEstelar />
      <div className="vestibulo-sideral__perimetro">
        <motion.div
          className="vestibulo-sideral__contenido h-full"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.35 }}
        >
          {cuadernoFuera || !cuadernoListo ? null : <ResonanceModal
            open
            portal={portal}
            question={question}
            startInHolografico
            enElVestibulo
            isMobileViewport={isMobileViewport}
            onClose={onCerrar}
            onExplorarMiniverso={() => abrirMiniverso(null)}
            onNavigateToRecommendation={(showcaseId) => abrirMiniverso(showcaseId)}
            onBeforeNavigate={onCerrar}
            onRequireLogin={onRequireLogin}
            onEmpezarOtraForma={onEmpezarOtraForma}
            cuadernoSinPantallita={sinPantallita}
          />}
        </motion.div>
        <motion.button
          type="button"
          onClick={onCerrar}
          className="vestibulo-sideral__volver"
          aria-label="Volver"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 1.1 }}
        >
          <ArrowLeft size={16} aria-hidden="true" />
        </motion.button>
        {viaje ? (
          <svg className="vestibulo-sideral__marco" aria-hidden="true">
            <rect x="0" y="0" width="100%" height="100%" rx="28" ry="28" pathLength="1" />
          </svg>
        ) : null}
        {/* De vuelta, el perímetro de la ficha se borra. */}
        {regreso ? (
          <svg className="vestibulo-sideral__marco vestibulo-sideral__marco--se-borra" aria-hidden="true">
            <rect x="0" y="0" width="100%" height="100%" rx="28" ry="28" pathLength="1" />
          </svg>
        ) : null}
      </div>
      {viaje?.desde && viaje.src ? (
        <motion.span
          aria-hidden="true"
          className="vestibulo-sideral__viajera"
          initial={viaje.desde}
          animate={viaje.hasta ?? viaje.desde}
          transition={{ duration: 0.95, ease: CURVA_DEL_VIAJE }}
          style={{ height: 'auto' }}
        >
          <img src={viaje.src} alt="" />
        </motion.span>
      ) : null}
      {regreso ? (
        <motion.span
          aria-hidden="true"
          className="vestibulo-sideral__viajera"
          initial={{ ...regreso.desde, opacity: 1 }}
          animate={regreso.fase === 'llegando'
            ? { ...(regreso.hasta ?? regreso.desde), opacity: 0 }
            : { ...(regreso.fase === 'viajando' && regreso.hasta ? regreso.hasta : regreso.desde), opacity: 1 }}
          transition={regreso.fase === 'llegando' ? { duration: 0.35, ease: 'easeOut' } : { duration: 0.95, ease: CURVA_DEL_VIAJE }}
          onAnimationComplete={() => setRegreso((v) => {
            if (!v) return v;
            if (v.fase === 'viajando') return { ...v, fase: 'llegando' };
            if (v.fase === 'llegando') return null;
            return v;
          })}
          style={{ height: 'auto' }}
        >
          <img src={regreso.src} alt="" />
        </motion.span>
      ) : null}
    </motion.div>,
    document.body,
  );
}
