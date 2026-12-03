import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Star } from 'lucide-react';
import { RAW_API_URL } from '@/hooks/useSearch';
import { leerVocesUsadas } from '@/lib/vocesUsadas';

// La pregunta con la que cada forma llama al apuntador (Carlos, 21 sep 2026).
// Son preguntas de información: quien abre el librito quiere saber qué es esta
// forma y por qué pertenece a la obra. Las del 20 sep le decían al visitante
// cómo sentir y no le daban nada; Carlos las descartó. El modelo es la suya:
// «¿Por qué el objeto se considera una forma de la obra?».
// Id de cada forma en el servidor (miniverso_id), para que la coda hable de la
// forma desde la que se preguntó y no de la que más se parezca (11 nov 2026).
const FORMA_ID_POR_NOMBRE = {
  'El drama': 'obra',
  'La escritura': 'literatura',
  'El objeto': 'artesanias',
  'La imagen': 'grafico',
  'La proyección': 'cine',
  'La vibración': 'sonoridades',
  'El cuerpo': 'movimiento',
  'El riesgo': 'juegos',
  'La pregunta': 'oraculo',
};
// Sinergia que pidió Carlos (11 nov 2026): el librito y el vestíbulo son la misma
// pregunta. El librito prellena la voz del vestíbulo que tiene asignada esta forma
// (la más elegida, porque así viene ordenada la lista), y la manda como voz
// elegida, así que cuenta en el ranking y la coda toma la forma del autor. Las
// preguntas de abajo quedan como respaldo para una forma sin voz asignada; se
// curan desde el Backstage, no desde aquí. Una sola lectura por página.
// Una voz que esta persona ya usó no se le vuelve a ofrecer (Carlos, 11 nov 2026):
// toma la siguiente de la misma forma, o la pregunta de respaldo.
let vestibuloPromesa = null;
const leerVestibulo = () => {
  if (!RAW_API_URL) return Promise.resolve([]);
  if (!vestibuloPromesa) {
    vestibuloPromesa = fetch(`${RAW_API_URL}/api/vestibulo`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => (Array.isArray(d?.preguntas) ? d.preguntas : []))
      .catch(() => []);
  }
  return vestibuloPromesa;
};
const PREGUNTA_POR_FORMA = {
  'El drama':      '¿Por qué el drama es la forma de la que emerge #GatoEncerrado?',
  'La escritura':  '¿Qué cuenta la escritura que el escenario no alcanza a decir?',
  'El objeto':     '¿Por qué el objeto se considera una forma de este universo?',
  'La imagen':     '¿Qué provoca la imagen en este universo que las palabras no pueden?',
  'La proyección': '¿Cómo se vuelve cine una obra que nació en el teatro?',
  'La vibración':  '¿Qué lugar ocupa el sonido dentro de esta obra interactiva?',
  'El cuerpo':     '¿Quiénes son los trasuntos divinos que acompañan al cuerpo en esta forma?',
  'El riesgo':     '¿Por qué el juego es una forma de la obra?',
  'La pregunta':   '¿Qué se le pregunta al oráculo y qué hace la obra con eso?',
};

const TONE_STYLES = {
  cyan: {
    button: 'border-cyan-200/40 bg-cyan-300/10 text-cyan-100 hover:bg-cyan-300/20 focus-visible:ring-cyan-300/50',
  },
  violet: {
    button: 'border-violet-200/40 bg-violet-300/10 text-violet-100 hover:bg-violet-300/20 focus-visible:ring-violet-300/50',
  },
};

const GAP_PX = 8;
const VIEWPORT_MARGIN_PX = 16;

const RelatedReadingTooltipButton = ({
  ariaLabel = 'Mostrar lectura relacionada',
  tone = 'cyan',
  miniversoLabel = null,
  onBeforeNavigate = null,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [placement, setPlacement] = useState('above');
  const rootRef = useRef(null);
  const panelRef = useRef(null);
  // El espejo del Camerino sobre la obra destacada (Carlos, 15 nov 2026: «en
  // vez de revelar un tooltip, que todo ese contenedor se vuelva
  // momentáneamente el espejo con un botón para irse hacia el camerino […]
  // solo sería diseño para ir hacia donde ya va actualmente»). Cuando el
  // librito vive en la esquina de una obra destacada, el contenedor entero se
  // cubre con el espejo; si no, se queda el globito de siempre. Mismo texto y
  // mismo destino: las tres preguntas por ámbito son trabajo aparte.
  const espejoRef = useRef(null);
  const [espejoHost, setEspejoHost] = useState(null);
  const alternar = () => {
    setEspejoHost(rootRef.current?.closest('[data-librito-en-la-obra]')?.parentElement ?? null);
    setIsOpen((prev) => !prev);
  };
  const globitoAbierto = isOpen && !espejoHost;
  const navigate = useNavigate();
  const styles = TONE_STYLES[tone] || TONE_STYLES.cyan;

  const hiddenTranslateClass = placement === 'above' ? 'translate-y-1' : '-translate-y-1';
  const [panelStyle, setPanelStyle] = useState(null);

  const formaId = FORMA_ID_POR_NOMBRE[miniversoLabel ?? ''] ?? '';
  const [vozDeForma, setVozDeForma] = useState(null);
  // La voz del vestíbulo que habla del universo entero (ámbito «obra», sin
  // forma). Para que las nueve formas no ofrezcan la misma, cada una toma la
  // que le toca por su lugar en la lista.
  const [vozDelUniverso, setVozDelUniverso] = useState(null);
  useEffect(() => {
    if (!formaId) return undefined;
    let vigente = true;
    leerVestibulo().then((lista) => {
      if (!vigente) return;
      const usadas = leerVocesUsadas();
      const voz = lista.find((v) => v && v.forma === formaId && typeof v.texto === 'string' && v.texto.trim() && v.id && !usadas.has(v.id));
      setVozDeForma(voz ?? null);
      const delUniverso = lista.filter((v) => v && !v.forma && v.ambito === 'obra' && typeof v.texto === 'string' && v.texto.trim() && v.id && !usadas.has(v.id));
      const lugar = Math.max(0, Object.values(FORMA_ID_POR_NOMBRE).indexOf(formaId));
      setVozDelUniverso(delUniverso.length ? delUniverso[lugar % delUniverso.length] : null);
    });
    return () => { vigente = false; };
  }, [formaId]);

  const apuntadorHref = useMemo(() => {
    const question = vozDeForma?.texto ?? PREGUNTA_POR_FORMA[miniversoLabel ?? ''] ?? '';
    if (!question) return '/#dialogo-critico';
    const params = new URLSearchParams({ apuntador_q: question });
    if (vozDeForma?.id) params.set('apuntador_voz', vozDeForma.id);
    if (formaId) params.set('apuntador_forma', formaId);
    return `/?${params.toString()}#dialogo-critico`;
  }, [miniversoLabel, formaId, vozDeForma]);

  // Las tres preguntas del espejo, una por ámbito (Carlos, 15 nov 2026: «que
  // haya tres tipos de preguntas […] para contestar sobre la obra destacada,
  // sobre la forma en el universo, y sobre el universo mismo»). Ninguna es
  // nueva: la primera es la voz del vestíbulo de esta forma, la segunda la
  // pregunta de respaldo del librito (21 sep 2026) y la tercera una voz del
  // vestíbulo sobre el universo. Las que esta persona ya usó no se ofrecen.
  const preguntasDelEspejo = useMemo(() => {
    const hrefDe = (texto, vozId) => {
      const params = new URLSearchParams({ apuntador_q: texto });
      if (vozId) params.set('apuntador_voz', vozId);
      if (formaId) params.set('apuntador_forma', formaId);
      return `/?${params.toString()}#dialogo-critico`;
    };
    const deLaForma = PREGUNTA_POR_FORMA[miniversoLabel ?? ''] ?? '';
    return [
      vozDeForma ? { ambito: 'obra-destacada', texto: vozDeForma.texto.trim(), href: hrefDe(vozDeForma.texto, vozDeForma.id) } : null,
      deLaForma ? { ambito: 'forma', texto: deLaForma, href: hrefDe(deLaForma, null) } : null,
      vozDelUniverso ? { ambito: 'universo', texto: vozDelUniverso.texto.trim(), href: hrefDe(vozDelUniverso.texto, vozDelUniverso.id) } : null,
    ].filter(Boolean);
  }, [miniversoLabel, formaId, vozDeForma, vozDelUniverso]);
  const irAlCamerino = (href) => {
    setIsOpen(false);
    onBeforeNavigate?.();
    navigate(href);
  };

  const handleAskApuntador = () => {
    setIsOpen(false);
    // En Desktop este botón vive dentro de MiniverseModal: si no se cierra
    // primero, la vitrina se queda abierta con el scroll del body bloqueado
    // (overflow-hidden) y el salto a #dialogo-critico no se ve. onBeforeNavigate
    // (handleCloseShowcase) libera ese lock antes de navegar.
    onBeforeNavigate?.();
    navigate(apuntadorHref);
  };

  useEffect(() => {
    if (!globitoAbierto) {
      setPanelStyle(null);
      return undefined;
    }

    const updatePlacement = () => {
      if (!rootRef.current || !panelRef.current || typeof window === 'undefined') return;
      const triggerRect = rootRef.current.getBoundingClientRect();
      const panelRect = panelRef.current.getBoundingClientRect();
      const panelWidth = Math.min(
        panelRect.width || 320,
        window.innerWidth - VIEWPORT_MARGIN_PX * 2,
      );
      const panelHeight = Math.min(
        Math.max(panelRect.height || 0, 220),
        window.innerHeight - VIEWPORT_MARGIN_PX * 2,
      );
      const spaceAbove = triggerRect.top - VIEWPORT_MARGIN_PX;
      const spaceBelow = window.innerHeight - triggerRect.bottom - VIEWPORT_MARGIN_PX;
      const canOpenAbove = spaceAbove >= panelHeight + GAP_PX;
      const canOpenBelow = spaceBelow >= panelHeight + GAP_PX;
      const nextPlacement = canOpenBelow || (!canOpenAbove && spaceBelow >= spaceAbove)
        ? 'below'
        : 'above';
      const rawTop = nextPlacement === 'above'
        ? triggerRect.top - (panelRect.height || panelHeight) - GAP_PX
        : triggerRect.bottom + GAP_PX;
      const maxTop = Math.max(
        VIEWPORT_MARGIN_PX,
        window.innerHeight - (panelRect.height || panelHeight) - VIEWPORT_MARGIN_PX,
      );
      const rawLeft = triggerRect.right - panelWidth;
      const maxLeft = Math.max(
        VIEWPORT_MARGIN_PX,
        window.innerWidth - panelWidth - VIEWPORT_MARGIN_PX,
      );

      setPlacement(nextPlacement);
      setPanelStyle({
        top: `${Math.min(Math.max(rawTop, VIEWPORT_MARGIN_PX), maxTop)}px`,
        left: `${Math.min(Math.max(rawLeft, VIEWPORT_MARGIN_PX), maxLeft)}px`,
      });
    };

    const rafId = window.requestAnimationFrame(updatePlacement);
    document.addEventListener('scroll', updatePlacement, true);
    window.addEventListener('resize', updatePlacement);

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('scroll', updatePlacement, true);
      window.removeEventListener('resize', updatePlacement);
    };
  }, [globitoAbierto]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event) => {
      if (!rootRef.current) return;
      if (
        !rootRef.current.contains(event.target) &&
        !panelRef.current?.contains(event.target) &&
        !espejoRef.current?.contains(event.target)
      ) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const tooltipPanel = typeof document === 'undefined'
    ? null
    : createPortal(
      <div
        ref={panelRef}
        className={`fixed z-[510] w-[min(88vw,18rem)] sm:w-[min(76vw,18.5rem)] md:w-[19rem] lg:w-[20rem] xl:w-[21rem] h-44 md:h-48 overflow-hidden rounded-2xl border shadow-[0_16px_36px_rgba(0,0,0,0.5)] transition duration-200 camerino-apuntador-panel ${
          globitoAbierto ? 'pointer-events-auto opacity-100 translate-y-0' : `pointer-events-none opacity-0 ${hiddenTranslateClass}`
        }`}
        style={{
          ...(panelStyle || { top: 0, left: 0, visibility: 'hidden' }),
          // El tooltip flota por encima de otro contenido (createPortal a
          // document.body): el degradado translúcido de .camerino-apuntador-panel
          // deja que ese fondo se cuele y afecta la lectura. Aquí sube la
          // opacidad casi al máximo para que quede sólido.
          // Las bandas de foquitos aquí son angostas: el texto no necesita el
          // margen ancho que el panel trae para el espejo del Camerino.
          paddingInline: '2.9rem',
          background:
            'radial-gradient(circle at 12% 8%, rgba(115, 48, 91, 0.35), transparent 42%), linear-gradient(145deg, rgba(49, 19, 42, 0.98), rgba(24, 12, 28, 0.97) 58%, rgba(12, 10, 20, 0.97))',
        }}
      >
        {/* Un solo camino, siempre: el Apuntador (RAG) ya cita los artículos
            reales de Carlos cuando aplica dentro de su propia respuesta, así
            que la rama "Leer ahora" (artículo directo) dejó de tener razón
            de ser — confirmado con Carlos 2026-08-19. */}
        {/* Los mismos foquitos del espejo del Apuntador en el Camerino: el
            librito anuncia a dónde lleva. Sólo respiran con el panel abierto. */}
        <div
          className={`camerino-mirror-lights camerino-mirror-lights--compact ${globitoAbierto ? 'camerino-mirror-lights--listening' : ''}`}
          aria-hidden="true"
        >
          {['left', 'right'].map((side) => (
            <span key={side} className={`camerino-mirror-rail camerino-mirror-rail--${side}`}>
              {Array.from({ length: 4 }, (_, index) => (
                <i key={index} className="camerino-mirror-bulb" style={{ '--bulb-index': index }} />
              ))}
            </span>
          ))}
        </div>
        <div className="relative z-[3] flex h-full w-full flex-col items-center justify-center gap-3 text-center">
          <p className="text-[11px] leading-snug text-violet-100/90">Averigua más sobre este #Miniverso en El Camerino.</p>
          <button
            type="button"
            className="inline-flex items-center rounded-md border border-violet-200/40 bg-violet-300/10 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.24em] text-violet-100 transition hover:bg-violet-300/20"
            onClick={handleAskApuntador}
          >
            Preguntar al Apuntador →
          </button>
        </div>
      </div>,
      document.body,
    );

  const espejo = isOpen && espejoHost && typeof document !== 'undefined'
    ? createPortal(
      <div
        ref={espejoRef}
        className="espejo-en-la-obra"
        data-espejo-en-la-obra
        role="dialog"
        aria-label="El Camerino"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="camerino-mirror-lights camerino-mirror-lights--listening" aria-hidden="true">
          {['left', 'right'].map((side) => (
            <span key={side} className={`camerino-mirror-rail camerino-mirror-rail--${side}`}>
              {Array.from({ length: 6 }, (_, index) => (
                <i key={index} className="camerino-mirror-bulb" style={{ '--bulb-index': index }} />
              ))}
            </span>
          ))}
        </div>
        <button type="button" className="espejo-en-la-obra__volver" onClick={() => setIsOpen(false)}>
          Volver
        </button>
        <div className="espejo-en-la-obra__contenido">
          <p className="espejo-en-la-obra__ceja">El Camerino{miniversoLabel ? ` · ${miniversoLabel}` : ''}</p>
          {preguntasDelEspejo.length ? (
            <>
              {/* Texto de Claude, por revisar. */}
              <p className="espejo-en-la-obra__texto">¿Con qué pregunta quieres entrar?</p>
              <div className="espejo-en-la-obra__preguntas">
                {preguntasDelEspejo.map((pregunta) => (
                  <button
                    key={pregunta.ambito}
                    type="button"
                    className="espejo-en-la-obra__pregunta"
                    data-pregunta-del-espejo={pregunta.ambito}
                    onClick={() => irAlCamerino(pregunta.href)}
                  >
                    {pregunta.texto}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p className="espejo-en-la-obra__texto">Averigua más sobre este #Miniverso en El Camerino.</p>
          )}
          <button type="button" className="espejo-en-la-obra__boton" onClick={() => irAlCamerino('/#dialogo-critico')}>
            Ir al Camerino →
          </button>
        </div>
      </div>,
      espejoHost,
    )
    : null;

  return (
    <div ref={rootRef} className="relative inline-flex">
      <button
        type="button"
        onClick={alternar}
        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition focus-visible:outline-none focus-visible:ring-2 ${styles.button}`}
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        title={ariaLabel}
      >
        {/* La estrella, como en la puerta de un camerino (Carlos, 2 dic 2026:
            el librito ya es el ícono de La escritura). */}
        <Star size={16} />
      </button>
      {tooltipPanel}
      {espejo}
    </div>
  );
};

export default RelatedReadingTooltipButton;
