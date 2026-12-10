import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, Flame, Sparkles, Heart, ChevronDown } from 'lucide-react';
import {
  LEVEL2_QUESTIONS,
  PORTAL_GRADIENT,
  enviarPrimeraIntuicion,
  enviarExpectativa,
} from '@/components/portal/ResonanceModal';
import { getResonanceDramaturgy, PORTAL_EMBLEM_URL, RESONANCE_SHARED_DRAMATURGY } from '@/lib/resonanceDramaturgy';
import { readResonanceProgress, patchResonanceRecord } from '@/lib/bitacoraShared';
import { cuentaDelRegreso } from '@/lib/cuentaDelRegreso';
import { avisoYaAceptado, recordarAvisoAceptado } from '@/lib/antesDeEscribir';

// La ficha se vuelve tablero (Carlos, 30 nov 2026). La segunda forma por la
// vía del cuaderno abre la ficha del miniverso; en vez de cambiarla por la
// pantalla vieja del método, cada clic transforma un cuadrante:
//   · «Improvisa una respuesta»: la ficha se limpia (cabecera, título del
//     recuadro y video en neutro); a la izquierda el campo de la intuición y,
//     en el bloque morado, la firma; en el recuadro, la pregunta con «Enviar»
//     y el consentimiento en letra chica; donde estaba el verso, «Lo que
//     falta»: las cuatro fases, la primera en curso y las otras con candado.
//   · «Enviar»: la fila se borra abajo y su esfera aparece arriba del
//     recuadro (una esfera, un lugar; nunca dos). Lo escrito se queda como
//     rastro, deshabilitado. El recuadro trae la segunda pregunta y los chips.
//   · Un chip: el chip elegido queda marcado y los demás se apagan; la firma,
//     que ya cumplió, se convierte en la puerta: el emblema encendido, el copy
//     que describe el artefacto y «Habitar la forma».
// Guion gráfico aprobado: artefacto «La ficha se vuelve tablero». Cuadros 4 y
// 5 (el autor en el espacio del video, la caja de los tres días donde se vació
// el recorrido) son la segunda entrega.
// Lee y escribe el mismo registro que el dorso de la tarjeta y el método
// (enviarPrimeraIntuicion, enviarExpectativa).

const CONSENTIMIENTO_COMPLETO =
  'Tus respuestas forman parte de una investigación doctoral sobre cómo se interpretan y se recuerdan las experiencias narrativas. Se guardan sin tu nombre —salvo que decidas firmarlas— y puedes detenerte cuando quieras. Lo que escribes se procesa fuera de este sitio para poder devolvértelo. La investigación la realiza Carlos A. Pérez H. en el marco del doctorado en ICONOS. Entiendo y acepto participar.';

// El paso del método en la ficha, leído del registro de la forma.
const pasoDe = (portal) => {
  const { l1Done, l2Done, l3Done, bitacoraDone, record } = readResonanceProgress(portal);
  // «Volver al miniverso» devuelve la ficha de siempre, con las esferas en el
  // recuadro: el tablero ya no regresa (Carlos, 2 dic 2026, noche).
  if (!record.metodo_en_la_ficha || record.ficha_restaurada) return null;
  if (bitacoraDone) return 'hecho';
  // Cuadros 4 y 5: de vuelta del artefacto, el autor en el espacio del video
  // (foco); visto el video, la caja de los tres días donde se vació el
  // recorrido (bambalinas).
  if (l3Done) return record.farewell_video_seen ? 'bambalinas' : 'foco';
  if (l2Done) return 'puerta';
  if (l1Done) return 'sentir';
  return 'intuicion';
};
const ORDEN = ['intuicion', 'sentir', 'puerta', 'foco', 'bambalinas', 'hecho'];

// Un solo estado para los cuatro cuadrantes. Transmedia.jsx lo llama una vez
// por ficha abierta y reparte las piezas.
export const useMetodoEnLaFicha = ({ showcase, portal, question, isDevAuth = false, userId = null, esEscritorio = true }) => {
  const [tick, setTick] = useState(0);
  const [paso, setPaso] = useState(() => (portal ? pasoDe(portal) : null));
  useEffect(() => { setPaso(portal ? pasoDe(portal) : null); }, [portal, showcase, tick]);
  const [nombre, setNombre] = useState('');
  const [firmando, setFirmando] = useState(false);
  const [respuesta, setRespuesta] = useState('');
  const [acepta, setAcepta] = useState(() => avisoYaAceptado());
  // D-81: si la persona abrió «Leer completo» antes de enviar, se anota.
  const [avisoVisto, setAvisoVisto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  useEffect(() => { setNombre(''); setFirmando(false); setRespuesta(''); setAcepta(avisoYaAceptado()); }, [showcase]);

  const activo = esEscritorio && Boolean(portal) && paso !== null && paso !== 'hecho';
  // La transformación (Carlos, 30 nov 2026: «que se vea algo cinematográfico»):
  // al tocar «Improvisa» lo de la ficha se retira en fundido durante medio
  // segundo (index.css, data-metodo-entrando) y después entran las piezas del
  // método, escalonadas.
  const [entrando, setEntrando] = useState(false);
  // Entrelazamiento (Carlos, 30 nov 2026): nada viaja. Al abrirse la puerta,
  // el emblema de arriba pulsa «como de que ya se va» y aparece abajo con una
  // respiración. Solo cuando el paso cambia en esta visita, no al recargar.
  const [emblemaSeVa, setEmblemaSeVa] = useState(false);
  const [puertaRecienAbierta, setPuertaRecienAbierta] = useState(false);
  const pasoPrevio = useRef(paso);
  useEffect(() => {
    if (pasoPrevio.current === 'sentir' && paso === 'puerta') {
      setEmblemaSeVa(true); setPuertaRecienAbierta(true);
      const t = window.setTimeout(() => setEmblemaSeVa(false), 900);
      return () => window.clearTimeout(t);
    }
    pasoPrevio.current = paso;
    return undefined;
  }, [paso]);
  useEffect(() => { pasoPrevio.current = paso; }, [paso]);
  // El video del autor y la caja escriben el registro por su cuenta
  // (ResonanceModal): mientras la ficha está en esos cuadros se relee cada
  // segundo, para que el recuadro y el recorrido sigan al día.
  // También en la puerta con la escena ya terminada, mientras llega «El foco
  // cambia» (9 dic 2026).
  const esperandoElFoco = paso === 'puerta' && Boolean(portal && readResonanceProgress(portal).record.l2_escena_terminada);
  useEffect(() => {
    if (!activo || (paso !== 'foco' && paso !== 'bambalinas' && !esperandoElFoco)) return undefined;
    const reloj = window.setInterval(() => setTick((n) => n + 1), 1000);
    return () => window.clearInterval(reloj);
  }, [activo, paso, esperandoElFoco]);

  // «Volver al miniverso»: el tablero se va y vuelve la ficha de siempre.
  const volverAlMiniverso = () => {
    if (!portal) return;
    patchResonanceRecord(portal, { ficha_restaurada: Date.now() });
    setTick((n) => n + 1);
  };
  // En el teléfono, el campo de la intuición toma el foco y se abre el teclado
  // (Carlos, 10 dic 2026: «que se active el textarea y se abra el teclado
  // porque si la posición del viewport no lo permite, el usuario no sabe qué
  // pasa»). iOS solo abre el teclado si el foco llega dentro del toque, y el
  // campo aparece medio segundo después: en el toque se enfoca un campo
  // prestado, invisible, y el foco pasa al de verdad en cuanto existe.
  const enfocarElCampoRef = useRef(false);
  const campoPrestadoRef = useRef(null);
  const soltarElPrestado = () => { campoPrestadoRef.current?.remove(); campoPrestadoRef.current = null; };
  const recibirElCampo = useCallback((el) => {
    if (!el || !enfocarElCampoRef.current || el.getBoundingClientRect().width === 0) return;
    enfocarElCampoRef.current = false;
    el.focus({ preventScroll: true });
    soltarElPrestado();
    window.setTimeout(() => el.closest('[data-metodo-campo]')?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 60);
  }, []);
  useEffect(() => () => soltarElPrestado(), []);
  // «Improvisa una respuesta»: la ficha se vuelve tablero.
  const empezar = () => {
    if (!portal || !esEscritorio) return false;
    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) {
      soltarElPrestado();
      const prestado = document.createElement('input');
      prestado.type = 'text';
      prestado.tabIndex = -1;
      prestado.setAttribute('aria-hidden', 'true');
      // 16 px: con menos, iOS acerca la página al enfocar.
      prestado.style.cssText = 'position:fixed;top:30%;left:0;width:1px;height:1px;opacity:0;border:0;padding:0;font-size:16px;';
      document.body.appendChild(prestado);
      prestado.focus({ preventScroll: true });
      campoPrestadoRef.current = prestado;
      enfocarElCampoRef.current = true;
      // Si el campo no llega, el prestado no se queda.
      window.setTimeout(() => { if (campoPrestadoRef.current === prestado) { enfocarElCampoRef.current = false; soltarElPrestado(); } }, 4000);
    }
    setEntrando(true);
    window.setTimeout(() => {
      patchResonanceRecord(portal, { metodo_en_la_ficha: true });
      setTick((n) => n + 1);
      setEntrando(false);
    }, 560);
    return true;
  };
  const enviar = async () => {
    if (!respuesta.trim() || !acepta || enviando) return;
    setEnviando(true);
    try {
      await enviarPrimeraIntuicion({ portal, question, nombre, respuesta: respuesta.trim(), userId, isDevAuth, superficie: 'ficha', avisoCompletoALaVista: avisoVisto });
      recordarAvisoAceptado();
    } finally {
      setEnviando(false);
      setTick((n) => n + 1);
    }
  };
  const elegir = async (opcion) => {
    if (enviando) return;
    setEnviando(true);
    try {
      await enviarExpectativa({ portal, option: opcion, isDevAuth });
    } finally {
      setEnviando(false);
      setTick((n) => n + 1);
    }
  };
  const registro = portal ? readResonanceProgress(portal).record : {};
  return {
    activo,
    volverAlMiniverso,
    entrando,
    emblemaSeVa,
    puertaRecienAbierta,
    paso,
    empezar,
    enviar,
    elegir,
    enviando,
    refrescar: () => setTick((n) => n + 1),
    campo: { nombre, setNombre, firmando, setFirmando, respuesta, setRespuesta, acepta, setAcepta, setAvisoVisto, recibirElCampo },
    registro,
  };
};

// ── A la izquierda: el campo de la intuición; después, el rastro ──
export const CampoDeLaIntuicion = ({ metodo }) => {
  const uid = useId();
  const rastro = metodo.paso !== 'intuicion';
  const texto = rastro ? (metodo.registro.l1_answer ?? '') : metodo.campo.respuesta;
  return (
    <motion.div
      className="space-y-1"
      data-metodo-campo={rastro ? 'rastro' : 'abierto'}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.05, ease: 'easeOut' }}
    >
      <label htmlFor={`${uid}-intuicion`} className="text-xs font-medium uppercase tracking-[0.2em] text-purple-200/80">Tu intuición</label>
      <textarea
        id={`${uid}-intuicion`}
        ref={rastro ? undefined : metodo.campo.recibirElCampo}
        value={texto}
        onChange={(e) => metodo.campo.setRespuesta(e.target.value)}
        disabled={rastro}
        placeholder="No tienes que llenar todo este espacio. Pero puedes."
        className={`tu-texto__campo metodo-ficha__campo resize-none placeholder:text-slate-500/70${rastro ? ' metodo-ficha__campo--rastro' : ''}`}
        rows={4}
      />
    </motion.div>
  );
};

// ── El bloque morado: la firma; al elegir el chip, la puerta de la forma ──
export const FirmaOPuerta = ({ metodo, portal, prosa = null, onHabitar = null }) => {
  const dramaturgia = getResonanceDramaturgy(portal);
  const [abierta, setAbierta] = useState(false);
  // El gesto hecho se ve desplegado de entrada: título, la frase y el chevron
  // hacia arriba; al cerrarlo queda solo el título (Carlos, 2 dic 2026, noche:
  // «que dé la misma sensación de que el chevron ya está abierto»).
  const [gestoAbierto, setGestoAbierto] = useState(true);
  const { paso, registro } = metodo;
  const esPuerta = paso === 'puerta' || paso === 'foco' || paso === 'bambalinas';
  const hecha = paso === 'foco' || paso === 'bambalinas';
  const fraseDeLaObra = (registro.l3_recommendation?.step3 ?? '').replace(/^por si quieres seguir:\s*/i, '').trim();
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.22, ease: 'easeOut' }}>
    <AnimatePresence mode="wait" initial={false}>
      {esPuerta ? (
        /* La puerta: el bloque de entrada en escena del tablero de la tarjeta
           (TableroEnLaTarjeta.jsx), en columnas: la esfera a la izquierda y
           «La forma entra en escena» con su descripción de entrada; «Habitar la
           forma» va abajo del recuadro, en el lugar de la acción (Carlos, 30
           nov 2026). Con un desplegable para leer las instrucciones en prosa.
           De vuelta del gesto: la esfera con palomita y lo que la obra dejó. */
        <motion.div
          key="puerta"
          className="metodo-ficha__bloque metodo-ficha__puerta"
          data-metodo-puerta={hecha ? 'hecha' : 'abierta'}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
        >
          {hecha ? (
            <span className="metodo-ficha__emblema metodo-ficha__emblema--encendido metodo-ficha__emblema--hecho" aria-hidden="true" data-emblema-de-la-ficha>
              {PORTAL_EMBLEM_URL[portal] ? <img src={PORTAL_EMBLEM_URL[portal]} alt="" /> : null}
            </span>
          ) : (
            /* El emblema es el botón: respira hasta que lo tocan, con «Entra»
               de pista (Carlos, 30 nov 2026). Si la puerta acaba de abrirse,
               llega después del pulso de arriba. */
            <button type="button" onClick={onHabitar} className="metodo-ficha__puerta-boton" data-metodo-habitar aria-label="Habitar la forma">
              <span className={`metodo-ficha__emblema metodo-ficha__emblema--encendido metodo-ficha__emblema--respira${metodo.puertaRecienAbierta ? ' metodo-ficha__emblema--llega' : ''}`} aria-hidden="true" data-emblema-de-la-ficha>
                {PORTAL_EMBLEM_URL[portal] ? <img src={PORTAL_EMBLEM_URL[portal]} alt="" /> : null}
              </span>
              <span className="metodo-ficha__entra">Entra</span>
            </button>
          )}
          <div className="metodo-ficha__puerta-cuerpo min-w-0 flex-1 space-y-1">
            {hecha ? (
              <>
                <p className="metodo-ficha__gesto-titulo font-display text-base uppercase leading-tight tracking-[0.1em]">Gesto hecho</p>
                {fraseDeLaObra && gestoAbierto ? <p className="text-sm italic leading-relaxed text-slate-100">«{fraseDeLaObra}»</p> : null}
              </>
            ) : (
              <>
                <p className="font-display text-base uppercase leading-tight tracking-[0.1em] text-amber-100">{dramaturgia.form} entra en escena</p>
                {/* Solo La escritura tiene su descripción de entrada (entranceDesc);
                    a las otras ocho les falta: aquí no se inventa ni se usa la coda. */}
                {dramaturgia.entranceDesc ? <p className="text-sm leading-relaxed text-slate-300/80">{dramaturgia.entranceDesc}</p> : null}
              </>
            )}
            {prosa && abierta && !hecha ? <p className="metodo-ficha__puerta-prosa mt-2">{prosa}</p> : null}
          </div>
          {/* El chevron de los bloques de la ficha, sin verbo repetido (Carlos,
              30 nov 2026: «mira cuántas veces se repite el verbo»). */}
          {/* En el gesto hecho, el chevron abre y cierra la frase. */}
          {hecha && fraseDeLaObra ? (
            <button type="button" onClick={() => setGestoAbierto((v) => !v)} aria-expanded={gestoAbierto} aria-label={gestoAbierto ? 'Cerrar' : 'Abrir'} className="metodo-ficha__puerta-toggle self-start" data-metodo-puerta-toggle>
              <ChevronDown size={18} className={`text-slate-400 transition ${gestoAbierto ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
          ) : !hecha && prosa ? (
            <button type="button" onClick={() => setAbierta((v) => !v)} aria-expanded={abierta} aria-label={abierta ? 'Cerrar' : 'Leer más'} className="metodo-ficha__puerta-toggle self-start" data-metodo-puerta-toggle>
              <ChevronDown size={18} className={`text-purple-200 transition ${abierta ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
          ) : null}
        </motion.div>
      ) : (
        <motion.div
          key="firma"
          className="metodo-ficha__bloque"
          data-metodo-firma
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
        >
          <p className="text-[0.62rem] uppercase tracking-[0.3em] text-purple-200/80">Cómo firmas</p>
          {metodo.paso !== 'intuicion' ? (
            <p className="text-sm text-slate-200">{metodo.registro.l1_nombre?.trim() || metodo.campo.nombre.trim() || 'Anónimo'}</p>
          ) : metodo.campo.firmando || metodo.campo.nombre.trim() ? (
            <input
              value={metodo.campo.nombre}
              onChange={(e) => metodo.campo.setNombre(e.target.value)}
              autoFocus={metodo.campo.firmando}
              aria-label="Tu nombre o seudónimo"
              placeholder="Tu nombre o seudónimo"
              className="form-surface w-full px-3 py-2 text-base"
            />
          ) : (
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-slate-200">Anónimo</span>
              <button type="button" onClick={() => metodo.campo.setFirmando(true)} className="text-right text-[0.72rem] text-purple-200/85 underline underline-offset-4 transition hover:text-white">
                Firmar con mi nombre o seudónimo
              </button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
    </motion.div>
  );
};

// ── El recuadro: las esferas logradas, la pregunta y la acción ──
export const RecuadroDelMetodo = ({ metodo, portal, question }) => {
  const uid = useId();
  const [leyendo, setLeyendo] = useState(false);
  const dramaturgia = getResonanceDramaturgy(portal);
  const gradiente = PORTAL_GRADIENT[portal] ?? PORTAL_GRADIENT.obra;
  const calibracion = LEVEL2_QUESTIONS[portal] ?? null;
  const { paso, registro } = metodo;
  const n = ORDEN.indexOf(paso);
  const logradas = [
    n >= 1 && { id: 'ojo', Icono: Eye, rotulo: 'Primera intuición, respondida' },
    n >= 2 && { id: 'llama', Icono: Flame, rotulo: `${dramaturgia.phase2Title}, hecho` },
    n >= 4 && { id: 'chispas', Icono: Sparkles, rotulo: 'El foco cambia, visto' },
  ].filter(Boolean);
  // Cuánto falta para la pregunta diferida, leído del registro.
  const vuelveEn = cuentaDelRegreso(registro.bitacora_available_at);
  const vista = paso === 'intuicion'
    ? { ceja: 'Antes de entrar', frase: question }
    : paso === 'sentir' || paso === 'puerta'
      ? { ceja: dramaturgia.phase2Eyebrow, frase: calibracion?.question ?? '' }
      : paso === 'foco'
        ? { ceja: RESONANCE_SHARED_DRAMATURGY.phase3Eyebrow, frase: dramaturgia.appearanceCue ?? 'El autor entra a cuadro.' }
        : { ceja: 'Entre bambalinas', frase: vuelveEn ?? 'Tu próxima pregunta te espera en tres días.' };
  const puedeEnviar = Boolean(metodo.campo.respuesta.trim()) && metodo.campo.acepta && !metodo.enviando;
  return (
    /* El recuadro no entra ni se va: toma el lugar del de la ficha, igual de
       alto y en el mismo sitio, y solo cambia lo de alrededor (Carlos, 2 dic
       2026: «lo bonito sería que no se perdiera el foco… se ve muy bien cuando
       todo desaparece y la pregunta se mantiene»). */
    <div className="flex flex-col gap-5" data-recuadro-del-metodo={paso}>
      <div className={`relative ${logradas.length ? 'pt-7' : ''}`}>
        {logradas.length ? (
          <div className="absolute right-2 top-0 z-10 flex items-center gap-1.5">
            {logradas.map(({ id, Icono, rotulo }) => (
              <motion.div
                key={id}
                className={`flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br ${gradiente} shadow-[0_4px_18px_rgba(0,0,0,0.4)]`}
                initial={{ opacity: 0, scale: 0.4 }}
                animate={{ opacity: 1, scale: [0.4, 1.25, 1] }}
                transition={{ duration: 0.6, delay: 0.55, ease: 'easeOut' }}
                title={rotulo}
              >
                <Icono size={20} className="text-white drop-shadow-sm" />
              </motion.div>
            ))}
          </div>
        ) : null}
        <div className="form-surface relative overflow-hidden px-6 py-8" data-recuadro-de-la-duda="destapado">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={paso} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
              <p className="mb-3 text-[0.62rem] uppercase tracking-[0.3em] text-slate-500/70 text-center select-none">{vista.ceja}</p>
              <p className="text-slate-800 text-base leading-relaxed italic text-center font-light select-none">{vista.frase}</p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {paso === 'intuicion' ? (
        <div className="mx-auto w-full max-w-md space-y-3" data-metodo-accion="enviar">
          <button type="button" onClick={() => void metodo.enviar()} disabled={!puedeEnviar} className="bisagra-canonica w-full px-4 py-2.5 text-sm disabled:opacity-40">
            {metodo.enviando ? 'Enviando…' : 'Enviar'}
          </button>
          <div className="flex items-start gap-2 text-[0.7rem] leading-relaxed text-slate-300/90">
            <input id={`${uid}-acepto`} type="checkbox" checked={metodo.campo.acepta} onChange={(e) => metodo.campo.setAcepta(e.target.checked)} className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-white/30 bg-transparent accent-purple-500" />
            <span>
              <label htmlFor={`${uid}-acepto`}>Entiendo y acepto participar en una investigación doctoral. Puedo detenerme cuando quiera.</label>{' '}
              <button type="button" onClick={() => { setLeyendo((v) => !v); metodo.campo.setAvisoVisto(true); }} aria-expanded={leyendo} className="underline underline-offset-4 transition hover:text-white">{leyendo ? 'Ocultar' : 'Leer completo'}</button>
              {leyendo ? <span className="mt-1 block text-slate-400">{CONSENTIMIENTO_COMPLETO}</span> : null}
            </span>
          </div>
        </div>
      ) : calibracion && (paso === 'sentir' || paso === 'puerta') ? (
        /* El botón va donde va, en el lugar de la acción, y los chips abajo;
           deshabilitado hasta elegir un chip (Carlos, 30 nov 2026). */
        <div className="mx-auto w-full max-w-md space-y-3">
        {/* Sin botón de bisagra: peleaba con los chips. La puerta es el
            emblema que respira, a la izquierda (Carlos, 30 nov 2026). */}
        <div className={`flex flex-wrap justify-center gap-1.5${paso === 'puerta' ? ' metodo-ficha__chips--hecho' : ''}`} data-metodo-accion="chips">
          {calibracion.options.map((opcion) => {
            const elegida = registro.l2_option === opcion;
            return (
              <button
                key={opcion}
                type="button"
                disabled={paso === 'puerta' || metodo.enviando}
                aria-pressed={elegida}
                onClick={() => void metodo.elegir(opcion)}
                className={`metodo-ficha__chip rounded-full border px-3 py-1.5 text-xs transition ${elegida ? 'metodo-ficha__chip--elegido' : 'border-white/25 bg-black/50 text-slate-100 hover:border-white/55'}`}
              >
                {opcion}
              </button>
            );
          })}
        </div>
        </div>
      ) : null}
    </div>
  );
};

// ── Donde estaba el verso: lo que falta ──
export const LoQueFalta = ({ metodo, portal }) => {
  const dramaturgia = getResonanceDramaturgy(portal);
  const gradiente = PORTAL_GRADIENT[portal] ?? PORTAL_GRADIENT.obra;
  const desde = Math.max(0, Math.min(3, ORDEN.indexOf(metodo.paso) - (metodo.paso === 'foco' ? 1 : 0)));
  const fases = [
    { id: 'ojo', Icono: Eye, ceja: 'Antes de entrar', titulo: 'Primera intuición' },
    { id: 'llama', Icono: Flame, ceja: dramaturgia.phase2Eyebrow, titulo: dramaturgia.phase2Title },
    { id: 'chispas', Icono: Sparkles, ceja: RESONANCE_SHARED_DRAMATURGY.phase3Eyebrow, titulo: dramaturgia.phase3Title },
    // Memoria lleva corazón (Carlos, 2 dic 2026: «memoria como recordar, volver al corazón»; el librito ya es de La escritura y del camerino).
    { id: 'libro', Icono: Heart, ceja: 'Entre bambalinas', titulo: 'Memoria' },
  ];
  return (
    <div className="relative flex flex-col gap-3" data-lo-que-falta>
      <motion.p className="text-xs uppercase tracking-[0.35em] text-slate-400/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4, delay: 0.4 }}>Lo que falta</motion.p>
      <div className="flex flex-col gap-2">
        <AnimatePresence initial={false}>
          {fases.slice(desde).map(({ id, Icono, ceja, titulo }, i) => {
            const enCurso = i === 0;
            return (
              <motion.div
                key={id}
                layout
                className={`metodo-ficha__fila${enCurso ? ' metodo-ficha__fila--curso' : ''}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: enCurso ? 1 : 0.45, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.3, delay: 0.3 } }}
                transition={{ duration: 0.45, delay: 0.45 + i * 0.12, ease: 'easeOut' }}
              >
                <motion.span
                  className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${enCurso ? 'border border-dashed border-white/80' : 'border border-dashed border-white/40'}`}
                  aria-hidden="true"
                  exit={{ scale: [1, 1.5, 0], opacity: [1, 1, 0], transition: { duration: 0.55, ease: 'easeInOut' } }}
                >
                  <Icono size={16} className="text-white/85" />
                </motion.span>
                <span className="min-w-0">
                  <span className="block text-[0.56rem] uppercase tracking-[0.18em] text-slate-400/70">{ceja}</span>
                  <span className="block font-display text-sm leading-tight text-white">{titulo}</span>
                </span>
                {!enCurso ? <span className="ml-auto text-xs text-slate-400/70" aria-label="Con candado">🔒</span> : null}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
};
