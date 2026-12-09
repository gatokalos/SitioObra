import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

// Las tres esferas (Carlos, 3 dic 2026). Quien llega del Primer acto por
// Exploración, con su boleto, encuentra en el lugar de la esfera recomendada
// tres esferas: los emblemas giran como los rodillos de la tragamonedas que el
// gato tiene bajo las patas en la cabina, se detienen uno por uno, aparecen los
// tres nombres y la persona escoge el suyo. Acierte o no, se enciende la del
// boleto, pasa al centro, las otras dos se apagan y el botón se habilita.
//
// Lo que decidió Carlos en la maqueta «Las tres esferas»: rodillos, 4 s, el
// texto B («¿Lo reconoces?» → «Lo reconociste.» / «Era este.», eco de «Quizá
// lo reconozcas» del boleto), las otras dos son dos cualesquiera y solo la
// primera vez. La forma es la del boleto: no hay sorteo nuevo ni cambia la
// recomendación, y no hay calificación (nada de esto se guarda en la base).
// La línea va sin cursiva: en el sitio la cursiva es de las preguntas madre.
// Con movimiento reducido no giran ni se deslizan: solo se encienden y se apagan.
//
// El sorteo (Carlos, 8 dic 2026: «agreguemos una ruleta al azar como hacen en
// los casinos y copiando el sistemita que ya existe… y así ya tenemos una
// congruencia total entre los dos caminos»). Quien llega sin Primer acto no
// trae boleto que reconocer: los rodillos giran igual, con «¿Cuál te tocará?»,
// y se detienen solos en una forma al azar (la de la esfera 0, sorteada por
// quien monta el juego); nadie escoge, y al detenerse se enciende con «Te tocó
// esta.». Lo demás, igual: pasa al centro, las otras dos se apagan y el botón
// se habilita.

const DURACION_MS = 4000;
// Cuántos emblemas pasa cada rodillo y en qué fracción de los 4 s se detiene:
// el de la izquierda primero, el de la derecha al final.
const LARGOS = [14, 18, 22];
const PARADAS = [0.62, 0.81, 1];
const LADO_PX = 64;
const ANCHO_FICHA_PX = 110;
const TEXTO = { pregunta: '¿Lo reconoces?', bien: 'Lo reconociste.', mal: 'Era este.' };
const TEXTO_DEL_SORTEO = { pregunta: '¿Cuál te tocará?', resultado: 'Te tocó esta.' };

const azar = (n) => Math.floor(Math.random() * n);
const barajar = (lista) => {
  const copia = lista.slice();
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = azar(i + 1);
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
};

const cargarImagen = (src) => new Promise((resolve) => {
  const img = new Image();
  img.onload = () => resolve();
  img.onerror = () => resolve();
  img.src = src;
});

export default function TresEsferas({ formaId, formas, emblemaDe, onResuelta, onCerrada, sorteo = false }) {
  const reducido = useReducedMotion();
  const cajaRef = useRef(null);
  const fichasRef = useRef([]);
  const tirasRef = useRef([]);
  const previoRef = useRef([]);
  const deslizarRef = useRef(false);
  const vivoRef = useRef(true);
  const resueltaRef = useRef(false);
  const onCerradaRef = useRef(onCerrada);
  onCerradaRef.current = onCerrada;

  // El reparto se decide una sola vez: la del boleto (siempre la esfera 0) y
  // dos cualesquiera, en lugares al azar; cada rodillo termina en su emblema.
  const [reparto] = useState(() => {
    const suya = formas.find((f) => f.id === formaId);
    const otras = barajar(formas.filter((f) => f.id !== formaId && emblemaDe(f.id))).slice(0, 2);
    const tres = [suya, ...otras];
    const lugares = barajar([0, 1, 2]);
    const tiras = tres.map((f, k) => {
      const largo = LARGOS[lugares[k]];
      const lista = Array.from({ length: largo - 1 }, () => formas[azar(formas.length)].id);
      return [...lista, f.id, formas[azar(formas.length)].id];
    });
    return { tres, lugares, tiras };
  });
  const { tres, tiras } = reparto;

  const [lugares, setLugares] = useState(reparto.lugares);
  const [ancho, setAncho] = useState(0);
  const [fase, setFase] = useState('entra');
  const [visibles, setVisibles] = useState(false);
  const [nombradas, setNombradas] = useState(false);
  const [linea, setLinea] = useState('');
  const [tocada, setTocada] = useState(null);
  const [protagonista, setProtagonista] = useState(false);

  const espera = useCallback((ms) => new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  }), []);

  // En desarrollo React monta, desmonta y vuelve a montar: la marca se repone.
  // Si la franja se va después de escoger (por ejemplo, la ventana cambia de
  // tamaño en escritorio), el juego no se repite: se avisa al Segundo acto.
  useEffect(() => {
    vivoRef.current = true;
    return () => {
      vivoRef.current = false;
      if (resueltaRef.current) onCerradaRef.current?.();
    };
  }, []);

  // Los tres lugares se reparten en el ancho de la franja.
  useLayoutEffect(() => {
    const caja = cajaRef.current;
    if (!caja) return undefined;
    const medir = () => setAncho(caja.getBoundingClientRect().width);
    medir();
    const vigia = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null;
    vigia?.observe(caja);
    return () => vigia?.disconnect();
  }, []);
  // Giran cuando la persona las ve, no cuando la sección se monta (Carlos, 8
  // dic 2026: «no vi la animación de la ruleta»; medido: la sección se monta
  // al cargar la página, con las esferas 1 175 px abajo, y quien baja leyendo
  // llegaba con el giro ya terminado). Con la mayor parte de la franja a la
  // vista, una sola vez.
  const [aLaVista, setALaVista] = useState(false);
  useEffect(() => {
    const caja = cajaRef.current;
    if (!caja || aLaVista) return undefined;
    if (typeof IntersectionObserver === 'undefined') { setALaVista(true); return undefined; }
    const vigia = new IntersectionObserver(([entrada]) => {
      if (entrada?.isIntersecting) { setALaVista(true); vigia.disconnect(); }
    }, { threshold: 0.6 });
    vigia.observe(caja);
    return () => vigia.disconnect();
  }, [aLaVista]);
  const separacion = Math.max(76, Math.min(100, (ancho - 96) / 2));
  const centro = ancho / 2;
  const posicion = (lugar, escala = 1) => `translate(${Math.round(centro + (lugar - 1) * separacion - ANCHO_FICHA_PX / 2)}px, 0px) scale(${escala})`;

  // La del boleto pasa al centro deslizándose (de donde estaba a donde queda).
  useLayoutEffect(() => {
    fichasRef.current.forEach((el, k) => {
      if (!el) return;
      const ahora = el.style.transform;
      const antes = previoRef.current[k];
      if (deslizarRef.current && antes && antes !== ahora && !reducido) {
        el.animate([{ transform: antes }, { transform: ahora }], { duration: 650, easing: 'cubic-bezier(.3,.7,.2,1)' });
      }
      previoRef.current[k] = ahora;
    });
    deslizarRef.current = false;
  });

  // Entran, giran (o no, con movimiento reducido) y aparecen los nombres. Corre
  // una sola vez, en cuanto la franja tiene ancho y está a la vista; si la sección se desmonta a
  // medias, vivoRef lo detiene.
  const arrancoRef = useRef(false);
  useEffect(() => {
    if (!ancho || !aLaVista || arrancoRef.current) return;
    arrancoRef.current = true;
    (async () => {
      window.requestAnimationFrame(() => { if (vivoRef.current) setVisibles(true); });
      await Promise.race([
        Promise.all(formas.map((f) => cargarImagen(emblemaDe(f.id)))),
        espera(1500),
      ]);
      await espera(reducido ? 250 : 450);
      if (!vivoRef.current) return;
      // En el sorteo la pregunta va mientras giran: no hay nada que escoger después.
      if (sorteo) setLinea(TEXTO_DEL_SORTEO.pregunta);
      if (!reducido) {
        setFase('gira');
        const giros = tirasRef.current.map((tira, k) => {
          if (!tira) return Promise.resolve();
          const largo = tiras[k].length - 1;
          return tira.animate(
            [{ transform: 'translateY(0px)' }, { transform: `translateY(${-(largo - 1) * LADO_PX}px)` }],
            { duration: DURACION_MS * PARADAS[reparto.lugares[k]], easing: 'cubic-bezier(.2,.62,.28,1.06)', fill: 'forwards' },
          ).finished.catch(() => {});
        });
        await Promise.all(giros);
        if (!vivoRef.current) return;
      }
      setNombradas(true);
      await espera(250);
      if (!vivoRef.current) return;
      if (sorteo) {
        revelar({ acerto: true, k: 0, frase: TEXTO_DEL_SORTEO.resultado });
        return;
      }
      setLinea(TEXTO.pregunta);
      setFase('escoge');
    })();
  }, [ancho, aLaVista]); // eslint-disable-line react-hooks/exhaustive-deps

  const escoger = (k) => {
    if (fase !== 'escoge') return;
    const acerto = k === 0;
    revelar({ acerto, k, frase: acerto ? TEXTO.bien : TEXTO.mal });
  };

  const revelar = async ({ acerto, k, frase }) => {
    setFase('revela');
    // Solo la que acierta se enciende al tocarla. Si no es la suya, el aro no
    // la marca: «Era este.» nunca debe señalar la que no es.
    if (acerto) setTocada(k);
    setLinea('');
    await espera(200);
    if (!vivoRef.current) return;
    // La frase y la suya se encienden en el mismo instante («la buena era esta
    // y se enciende la que es», Carlos); las otras dos se apagan. El crecer de
    // la suya se anima (deslizarRef), sin brinco.
    deslizarRef.current = true;
    setTocada(null);
    setProtagonista(true);
    setLinea(frase);
    await espera(acerto ? 450 : 750);
    if (!vivoRef.current) return;
    // La del boleto cambia de lugar con la que estaba al centro. Con movimiento
    // reducido se queda donde está: cambiar de lugar sin deslizarse sería un brinco.
    const lugarSuyo = lugares[0];
    if (lugarSuyo !== 1 && !reducido) {
      const delCentro = lugares.indexOf(1);
      deslizarRef.current = true;
      setLugares((antes) => antes.map((l, i) => (i === 0 ? 1 : i === delCentro ? lugarSuyo : l)));
    }
    await espera(reducido ? 300 : 900);
    if (!vivoRef.current) return;
    setFase('resuelta');
    resueltaRef.current = true;
    onResuelta?.({ acerto, escogida: tres[k].id, mostradas: tres.map((f) => f.id) });
  };

  return (
    <div ref={cajaRef} className="tres-esferas" data-fase={fase}>
      <p className={`tres-esferas__linea${linea ? ' is-visible' : ''}`} aria-live="polite">{linea}</p>
      {ancho ? tres.map((f, k) => {
        const encendida = protagonista && k === 0;
        const apagada = protagonista && k !== 0;
        return (
          <div
            key={f.id}
            ref={(el) => { fichasRef.current[k] = el; }}
            className={`tres-esferas__ficha${visibles ? ' is-visible' : ''}${nombradas ? ' is-nombrada' : ''}${tocada === k ? ' is-tocada' : ''}${encendida ? ' is-encendida' : ''}${apagada ? ' is-apagada' : ''}`}
            style={{ transform: posicion(lugares[k], encendida && !reducido ? 1.12 : 1), zIndex: encendida ? 3 : 1 }}
          >
            <button
              type="button"
              className="miniverse-inline-threshold__mark carril-entrada__esfera tres-esferas__esfera"
              disabled={fase !== 'escoge'}
              aria-label={nombradas ? f.title : 'Esfera'}
              onClick={() => escoger(k)}
            >
              {reducido ? (
                <img src={emblemaDe(f.id)} alt="" decoding="async" />
              ) : (
                <span className="tres-esferas__tira" ref={(el) => { tirasRef.current[k] = el; }}>
                  {tiras[k].map((id, i) => <img key={`${id}-${i}`} src={emblemaDe(id)} alt="" decoding="async" />)}
                </span>
              )}
            </button>
            <span className="tres-esferas__aro" aria-hidden="true" />
            <span className="tres-esferas__nombre">{f.title}</span>
          </div>
        );
      }) : null}
    </div>
  );
}
