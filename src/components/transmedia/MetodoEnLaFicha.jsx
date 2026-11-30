import { useEffect, useId, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, Flame, Sparkles, BookOpen } from 'lucide-react';
import {
  LEVEL2_QUESTIONS,
  PORTAL_GRADIENT,
  enviarPrimeraIntuicion,
  enviarExpectativa,
} from '@/components/portal/ResonanceModal';
import { getResonanceDramaturgy, PORTAL_EMBLEM_URL, RESONANCE_SHARED_DRAMATURGY } from '@/lib/resonanceDramaturgy';
import { readResonanceProgress, patchResonanceRecord } from '@/lib/bitacoraShared';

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
  const { l1Done, l2Done, l3Done, record } = readResonanceProgress(portal);
  if (!record.metodo_en_la_ficha) return null;
  if (l3Done) return 'hecho';
  if (l2Done) return 'puerta';
  if (l1Done) return 'sentir';
  return 'intuicion';
};

// Un solo estado para los cuatro cuadrantes. Transmedia.jsx lo llama una vez
// por ficha abierta y reparte las piezas.
export const useMetodoEnLaFicha = ({ showcase, portal, question, isDevAuth = false, userId = null, esEscritorio = true }) => {
  const [tick, setTick] = useState(0);
  const [paso, setPaso] = useState(() => (portal ? pasoDe(portal) : null));
  useEffect(() => { setPaso(portal ? pasoDe(portal) : null); }, [portal, showcase, tick]);
  const [nombre, setNombre] = useState('');
  const [firmando, setFirmando] = useState(false);
  const [respuesta, setRespuesta] = useState('');
  const [acepta, setAcepta] = useState(false);
  const [enviando, setEnviando] = useState(false);
  useEffect(() => { setNombre(''); setFirmando(false); setRespuesta(''); setAcepta(false); }, [showcase]);

  const activo = esEscritorio && Boolean(portal) && paso !== null && paso !== 'hecho';

  // «Improvisa una respuesta»: la ficha se vuelve tablero.
  const empezar = () => {
    if (!portal || !esEscritorio) return false;
    patchResonanceRecord(portal, { metodo_en_la_ficha: true });
    setTick((n) => n + 1);
    return true;
  };
  const enviar = async () => {
    if (!respuesta.trim() || !acepta || enviando) return;
    setEnviando(true);
    try {
      await enviarPrimeraIntuicion({ portal, question, nombre, respuesta: respuesta.trim(), userId, isDevAuth });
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
    paso,
    empezar,
    enviar,
    elegir,
    enviando,
    refrescar: () => setTick((n) => n + 1),
    campo: { nombre, setNombre, firmando, setFirmando, respuesta, setRespuesta, acepta, setAcepta },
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
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
    >
      <label htmlFor={`${uid}-intuicion`} className="text-xs font-medium uppercase tracking-[0.2em] text-purple-200/80">Tu intuición</label>
      <textarea
        id={`${uid}-intuicion`}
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
export const FirmaOPuerta = ({ metodo, portal }) => {
  const esPuerta = metodo.paso === 'puerta';
  const dramaturgia = getResonanceDramaturgy(portal);
  return (
    <AnimatePresence mode="wait" initial={false}>
      {esPuerta ? (
        /* La puerta: el mismo bloque de entrada en escena del tablero de la
           tarjeta (TableroEnLaTarjeta.jsx): «La escritura entra en escena», su
           descripción de una línea, la esfera que es el botón y «Habitar la
           forma» abajo del recuadro, en el lugar de la acción (Carlos, 30 nov
           2026: «no me refería al copy completo de las instrucciones»; «el CTA
           de habitar la forma debe de estar en el lugar del CTA»). */
        <motion.div
          key="puerta"
          className="metodo-ficha__bloque metodo-ficha__puerta"
          data-metodo-puerta
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* En columnas, no en hileras: la esfera a la izquierda, el texto a
              la derecha, para aprovechar el ancho (Carlos, 30 nov 2026). */}
          <span className="metodo-ficha__emblema metodo-ficha__emblema--encendido motion-safe:animate-[latido_3.2s_ease-in-out_infinite]" aria-hidden="true">
            {PORTAL_EMBLEM_URL[portal] ? <img src={PORTAL_EMBLEM_URL[portal]} alt="" /> : null}
          </span>
          <div className="min-w-0 space-y-1">
            <p className="font-display text-base uppercase leading-tight tracking-[0.1em] text-amber-100">{dramaturgia.form} entra en escena</p>
            {/* Solo La escritura tiene su descripción de entrada (entranceDesc);
                a las otras ocho les falta: aquí no se inventa ni se usa la coda. */}
            {dramaturgia.entranceDesc ? <p className="text-sm leading-relaxed text-slate-300/80">{dramaturgia.entranceDesc}</p> : null}
          </div>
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
  );
};

// ── El recuadro: las esferas logradas, la pregunta y la acción ──
export const RecuadroDelMetodo = ({ metodo, portal, question, onHabitar = null }) => {
  const uid = useId();
  const [leyendo, setLeyendo] = useState(false);
  const dramaturgia = getResonanceDramaturgy(portal);
  const gradiente = PORTAL_GRADIENT[portal] ?? PORTAL_GRADIENT.obra;
  const calibracion = LEVEL2_QUESTIONS[portal] ?? null;
  const { paso, registro } = metodo;
  const logradas = [
    paso !== 'intuicion' && { id: 'ojo', Icono: Eye, rotulo: 'Primera intuición, respondida' },
    (paso === 'puerta' || paso === 'hecho') && { id: 'llama', Icono: Flame, rotulo: `${dramaturgia.phase2Title}, hecho` },
    paso === 'hecho' && { id: 'chispas', Icono: Sparkles, rotulo: 'El foco cambia, visto' },
  ].filter(Boolean);
  const vista = paso === 'intuicion'
    ? { ceja: 'Antes de entrar', frase: question }
    : paso === 'sentir'
      ? { ceja: dramaturgia.phase2Eyebrow, frase: calibracion?.question ?? '' }
      : { ceja: 'Habitar la forma', frase: 'La puerta está abierta.' };
  const puedeEnviar = Boolean(metodo.campo.respuesta.trim()) && metodo.campo.acepta && !metodo.enviando;
  return (
    <div className="flex flex-col gap-5" data-recuadro-del-metodo={paso}>
      <div className="relative pt-7">
        {logradas.length ? (
          <div className="absolute right-2 top-0 z-10 flex items-center gap-1.5">
            {logradas.map(({ id, Icono, rotulo }) => (
              <motion.div
                key={id}
                layoutId={`esfera-${portal}-${id}`}
                className={`flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br ${gradiente} shadow-[0_4px_18px_rgba(0,0,0,0.4)]`}
                initial={{ opacity: 0, scale: 0.55, y: 6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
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
              <label htmlFor={`${uid}-acepto`}>Entiendo y acepto participar en una investigación doctoral.</label>{' '}
              <button type="button" onClick={() => setLeyendo((v) => !v)} aria-expanded={leyendo} className="underline underline-offset-4 transition hover:text-white">{leyendo ? 'Ocultar' : 'Leer completo'}</button>
              {leyendo ? <span className="mt-1 block text-slate-400">{CONSENTIMIENTO_COMPLETO}</span> : null}
            </span>
          </div>
        </div>
      ) : calibracion && (paso === 'sentir' || paso === 'puerta') ? (
        <div className="mx-auto w-full max-w-md space-y-3">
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
        {paso === 'puerta' ? (
          <button type="button" onClick={onHabitar} className="bisagra-canonica w-full px-4 py-2.5 text-sm" data-metodo-habitar>
            Habitar la forma
          </button>
        ) : null}
        </div>
      ) : null}
    </div>
  );
};

// ── Donde estaba el verso: lo que falta ──
export const LoQueFalta = ({ metodo, portal }) => {
  const dramaturgia = getResonanceDramaturgy(portal);
  const gradiente = PORTAL_GRADIENT[portal] ?? PORTAL_GRADIENT.obra;
  const orden = ['intuicion', 'sentir', 'puerta', 'hecho'];
  const desde = Math.max(0, orden.indexOf(metodo.paso));
  const fases = [
    { id: 'ojo', Icono: Eye, ceja: 'Antes de entrar', titulo: 'Primera intuición' },
    { id: 'llama', Icono: Flame, ceja: dramaturgia.phase2Eyebrow, titulo: dramaturgia.phase2Title },
    { id: 'chispas', Icono: Sparkles, ceja: RESONANCE_SHARED_DRAMATURGY.phase3Eyebrow, titulo: dramaturgia.phase3Title },
    { id: 'libro', Icono: BookOpen, ceja: 'Entre bambalinas', titulo: 'Memoria' },
  ];
  return (
    <div className="relative flex flex-col gap-3" data-lo-que-falta>
      <p className="text-xs uppercase tracking-[0.35em] text-slate-400/70">Lo que falta</p>
      <div className="flex flex-col gap-2">
        <AnimatePresence initial={false}>
          {fases.slice(desde).map(({ id, Icono, ceja, titulo }, i) => {
            const enCurso = i === 0;
            return (
              <motion.div
                key={id}
                layout
                className={`metodo-ficha__fila${enCurso ? ' metodo-ficha__fila--curso' : ''}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: enCurso ? 1 : 0.45, y: 0 }}
                exit={{ opacity: 0, y: -10, transition: { duration: 0.35 } }}
                transition={{ duration: 0.35 }}
              >
                <motion.span
                  layoutId={enCurso ? `esfera-${portal}-${id}` : undefined}
                  className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${enCurso ? 'border border-dashed border-white/80' : 'border border-dashed border-white/40'}`}
                  aria-hidden="true"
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
