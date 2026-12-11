import { useEffect, useRef, useState } from 'react';
import { encenderPantallita } from '@/lib/pantallita';

// El mazo de las escenas (Carlos, 10 dic 2026, maqueta «Cabina del regreso» v8).
// Las formas que llegaron a su regreso dejan su lugar en la galería y se
// juntan en una sola tarjeta. Arriba, derechita, la que manda; las de atrás,
// inclinadas.
// - Con una escena activa (hay que cerrar el segundo acto), la de arriba es el
//   gato en la cabina a oscuras con el beacon: la luz que palpita. En
//   escritorio el hover prende la luz con un parpadeo; con una sola forma por
//   cerrar, además, la pantallita del mueble enciende su pregunta (la misma de
//   la cabina, PantallitaDeLaPregunta). En el teléfono un toque prende la luz y
//   en el mismo gesto entra a la cabina.
// - Con todas cerradas, el dorso: la cabina a color, sin beacon. Todos los
//   dorsos son idénticos. Ya no se toca: a quien insiste, un empujón y la
//   página baja sola al tercer acto.
// La carta que llega después entra al mazo desde su lado.

export const CABINA_DEL_MAZO = '/assets/gato-cabina-mazo.webp';

// La cabina nunca se recorta arriba (Carlos, 10 dic 2026: el remate dorado de
// arriba es la referencia): la imagen va anclada a la orilla de arriba y, en
// cualquier tamaño de tarjeta, su caja (.mazo-de-escenas__lienzo) mide lo que
// mide la imagen pintada. El beacon y la pantallita se colocan en esa caja,
// así caen siempre en la esfera turquesa y en la pantalla del mueble.
// Medidas en el lienzo (1080 × 1920): el remate empieza a
// 17 px de arriba; la esfera, al 50,65 % del ancho y 12,51 % del alto; la
// pantalla pintada, como en la cabina (ResonanceModal), al 50 % y 67,1 %.

// Cómo asoman las de atrás (en % de la carta y grados), como en la maqueta.
// Nunca por arriba de la de enfrente (Carlos, 11 dic 2026: las esquinas
// giradas se cruzaban sobre el remate como un recorte): a tamaño completo,
// cada una baja lo justo para que su esquina girada quede bajo la orilla de
// arriba. El abanico asoma a los lados y por abajo.
const REPOSO = [
  [-2.6, -6], [2.6, 6], [-1, -2.5], [1.3, 3],
  [-2, -4], [2, 4.5], [-0.7, -1.5], [0.7, 1.5],
];
// Cuánto sube la esquina al girar, en % del alto; media carta de ancho sobre
// su alto, con holgura (escritorio 0,6; teléfono 0,63).
const bajaDetras = (grados) => {
  const t = (Math.abs(grados) * Math.PI) / 180;
  return (0.32 * Math.sin(t) - 0.5 * (1 - Math.cos(t))) * 100 + 0.4;
};
const ESPERA_DE_LA_LUZ = 650;
const conHover = () => typeof window !== 'undefined' && window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
const sinMovimiento = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function Lienzo({ conBeacon = false, className = '', children }) {
  return (
    <span className={`mazo-de-escenas__lienzo ${className}`}>
      <img src={CABINA_DEL_MAZO} alt="" />
      {conBeacon ? <span className="mazo-de-escenas__beacon" /> : null}
      {children}
    </span>
  );
}

function PantallitaEnLaTarjeta({ pregunta }) {
  const ref = useRef(null);
  useEffect(() => { encenderPantallita(ref.current, { conSonido: false }); }, []);
  return (
    <div ref={ref} className="pantallita-de-palabras pantallita-de-la-pregunta mazo-de-escenas__pantallita">
      <div className="pantallita-de-la-pregunta__una">
        <p className="pantallita-de-la-pregunta__texto font-display italic">{pregunta}</p>
      </div>
    </div>
  );
}

export default function MazoDeEscenas({ cartas, activa, pregunta = null, onAbrir, onInsistir, onAparece, lado = {}, tarjetaForma }) {
  // cartas: [{ id, cerrada }], la de arriba primero. lado: de qué lado llegó
  // cada carta nueva ('izq' | 'der'). pregunta: la de la única forma por
  // cerrar, si es una sola.
  const [encendida, setEncendida] = useState(false);
  const [conMouse, setConMouse] = useState(false);
  const [empujon, setEmpujon] = useState(0);
  const [entrando, setEntrando] = useState({});
  const vistasRef = useRef(null);
  const tiemposRef = useRef([]);

  // Las cartas que llegan mientras la galería está a la vista entran desde su
  // lado; las que ya estaban al llegar, no.
  const firma = cartas.map((c) => c.id).join(',');
  useEffect(() => {
    const ids = cartas.map((c) => c.id);
    if (vistasRef.current === null) { vistasRef.current = ids; return undefined; }
    const nuevas = ids.filter((id) => !vistasRef.current.includes(id));
    vistasRef.current = ids;
    if (!nuevas.length || sinMovimiento()) return undefined;
    setEntrando((previo) => ({ ...previo, ...Object.fromEntries(nuevas.map((id) => [id, lado[id] ?? 'der'])) }));
    const t = window.setTimeout(() => setEntrando((previo) => {
      const resto = { ...previo };
      nuevas.forEach((id) => { delete resto[id]; });
      return resto;
    }), 1000);
    tiemposRef.current.push(t);
    return undefined;
  }, [firma]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => tiemposRef.current.forEach((t) => window.clearTimeout(t)), []);
  // Al aparecer el carril, el mazo con una escena por cerrar pide ir en medio.
  useEffect(() => {
    if (!tarjetaForma || !activa) return undefined;
    const cuadro = window.requestAnimationFrame(() => onAparece?.());
    return () => window.cancelAnimationFrame(cuadro);
  }, [tarjetaForma, activa]); // eslint-disable-line react-hooks/exhaustive-deps
  // Al cerrarse la escena se apaga la luz que quedó prendida.
  useEffect(() => { if (!activa) { setEncendida(false); setConMouse(false); } }, [activa]);

  const tocar = () => {
    if (!activa) {
      setEmpujon((n) => n + 1);
      onInsistir?.();
      return;
    }
    if (encendida && conHover()) {
      setConMouse(false);
      onAbrir?.();
      return;
    }
    setEncendida(true);
    const t = window.setTimeout(() => {
      onAbrir?.();
      // Al volver de la cabina, la luz vuelve a estar apagada.
      tiemposRef.current.push(window.setTimeout(() => setEncendida(false), 1200));
    }, sinMovimiento() ? 0 : ESPERA_DE_LA_LUZ);
    tiemposRef.current.push(t);
  };
  const entrar = activa && conHover() ? () => { setEncendida(true); setConMouse(true); } : undefined;
  const salir = activa && conHover() ? () => { setEncendida(false); setConMouse(false); } : undefined;

  const [arriba, ...atras] = cartas;
  return (
    <div
      className={`mazo-de-escenas${empujon ? ` mazo-de-escenas--empujon-${empujon % 2}` : ''}`}
      data-tarjeta-forma={tarjetaForma}
      data-mazo-activo={activa ? '' : undefined}
      data-encendida={encendida ? '' : undefined}
    >
      <button
        type="button"
        className="mazo-de-escenas__boton"
        onClick={tocar}
        onMouseEnter={entrar}
        onMouseLeave={salir}
        aria-label={activa ? 'Abrir la cabina del regreso' : 'Tus escenas: ir al tercer acto'}
      >
        {atras.map((carta, j) => {
          const [x, r] = REPOSO[Math.min(j, REPOSO.length - 1)];
          return (
            <span
              key={carta.id}
              className={`mazo-de-escenas__naipe${carta.cerrada ? '' : ' mazo-de-escenas__naipe--oscura'}${entrando[carta.id] ? ` mazo-de-escenas__naipe--entra-${entrando[carta.id]}` : ''}`}
              style={{ '--x': `${x}%`, '--y': `${bajaDetras(r).toFixed(2)}%`, '--r': `${r}deg`, zIndex: 18 - j }}
              aria-hidden="true"
            >
              <Lienzo />
            </span>
          );
        })}
        {arriba ? (
          <span
            key={arriba.id}
            className={`mazo-de-escenas__naipe mazo-de-escenas__naipe--arriba${activa ? ' mazo-de-escenas__naipe--oscura' : ''}${entrando[arriba.id] ? ` mazo-de-escenas__naipe--entra-${entrando[arriba.id]}` : ''}`}
            style={{ zIndex: 19 }}
            aria-hidden="true"
          >
            <Lienzo conBeacon={activa}>
              {activa && pregunta && conMouse ? <PantallitaEnLaTarjeta pregunta={pregunta} /> : null}
            </Lienzo>
          </span>
        ) : null}
      </button>
    </div>
  );
}

// La tarjeta que en este momento se vuelve cabina (pasaron los días de Entre
// bambalinas con la galería a la vista): en su lugar, su imagen se apaga y
// aparece el gato en la cabina a oscuras; después entra al mazo.
export function TarjetaQueSeVuelveCabina({ imagen, tarjetaForma }) {
  return (
    <div className="mazo-de-escenas mazo-de-escenas--se-vuelve" data-tarjeta-forma={tarjetaForma} aria-hidden="true">
      <span className="mazo-de-escenas__naipe">
        {imagen ? <img src={imagen} alt="" className="mazo-de-escenas__antes" /> : null}
        <Lienzo conBeacon className="mazo-de-escenas__cabina-que-llega" />
      </span>
    </div>
  );
}
