import { useEffect, useId, useState } from 'react';
import { Send } from 'lucide-react';
import { avisoYaAceptado, recordarAvisoAceptado } from '@/lib/antesDeEscribir';

// El dorso de la tarjeta recomendada en la galería (Carlos, 13 nov 2026).
// La pregunta madre se contesta aquí, antes de abrir la ficha: leer sobre la
// forma y su obra antes de contestar iba contra el protocolo (D-66, D-67: la
// pregunta se declara «sin nada delante a la hora de contestar»). De tres
// muestras, Carlos eligió la C: ya con el estilo del segundo acto, sin el pozo.
// Los campos son los mismos del primer paso del método (ResonanceModal.jsx):
// cómo firmas, tu intuición y el consentimiento. Aquí el consentimiento va en
// una línea con «Leer completo», para que quepa en la tarjeta.
const CONSENTIMIENTO_COMPLETO =
  'Tus respuestas forman parte de una investigación doctoral sobre cómo se interpretan y se recuerdan las experiencias narrativas. Se guardan sin tu nombre —salvo que decidas firmarlas— y puedes detenerte cuando quieras. Lo que escribes se procesa fuera de este sitio para poder devolvértelo. La investigación la realiza Carlos A. Pérez H. en el marco del doctorado en ICONOS.';

// Lo escrito sin enviar, por forma, mientras dure la visita (15 nov 2026). Al
// tocar otra tarjeta, la que estaba girada se cierra: si se vuelve a ella, lo
// escrito sigue ahí. No se guarda en el navegador: se va al recargar o enviar.
const borradores = new Map();

const DorsoPrimeraIntuicion = ({ question, formaTitle, gradiente = null, onEnviar, onVolver }) => {
  const llave = formaTitle ?? question;
  const previo = borradores.get(llave);
  const [nombre, setNombre] = useState(previo?.nombre ?? '');
  const [firmando, setFirmando] = useState(previo?.firmando ?? false);
  const [respuesta, setRespuesta] = useState(previo?.respuesta ?? '');
  const [acepta, setAcepta] = useState(previo?.acepta ?? avisoYaAceptado());
  useEffect(() => {
    borradores.set(llave, { nombre, firmando, respuesta, acepta });
  }, [llave, nombre, firmando, respuesta, acepta]);
  const [leyendo, setLeyendo] = useState(false);
  // D-81: si la persona abrió «Leer completo» antes de enviar, se anota.
  const [avisoVisto, setAvisoVisto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  // La galería dibuja la tarjeta dos veces (carrusel y cuadrícula): los ids no
  // pueden ser fijos.
  const uid = useId();
  const idIntuicion = `${uid}-intuicion`;
  const idAcepto = `${uid}-acepto`;

  const puedeEnviar = Boolean(respuesta.trim()) && acepta && !enviando;

  const enviar = async (e) => {
    e.preventDefault();
    if (!puedeEnviar) return;
    setEnviando(true);
    try {
      await onEnviar?.({ nombre, respuesta: respuesta.trim(), avisoCompletoALaVista: avisoVisto });
      recordarAvisoAceptado();
      borradores.delete(llave);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form
      onSubmit={enviar}
      className="flex h-full flex-col gap-4 overflow-y-auto rounded-2xl border border-white/10 p-6 text-left"
      // El dorso lleva el gradiente de su forma, el mismo del panel del frente
      // (el verdoso de El riesgo, por ejemplo), con un velo oscuro encima para
      // que el texto se lea igual en las nueve (Carlos, 13 nov 2026).
      style={{
        backgroundColor: '#0a0c18',
        backgroundImage: gradiente
          ? `linear-gradient(180deg, rgba(6,8,20,0.5), rgba(6,8,20,0.28)), ${gradiente}`
          : 'radial-gradient(120% 60% at 20% 0%, rgba(110,60,90,0.55), transparent 60%), linear-gradient(160deg, #0d1022 0%, #151a36 50%, #2a1b3c 100%)',
      }}
    >
      <div className="space-y-2">
        {/* Sin la ceja «#Miniversos · forma»: el retorno es la X de la esquina
            (BotonDeRetorno, Carlos, 24 nov 2026); la pregunta le deja su lugar. */}
        {/* Tras el volteo, la pregunta sube desde lo oscuro como en el frente
            (bola 8): así la repetición se lee como intención, la pregunta vuelve
            para contestarla (bloque 3 del plan del 14 dic 2026; index.css,
            .dorso-pregunta-bola-8). Para todos, con o sin Primer acto. */}
        <p className="dorso-pregunta-bola-8 pr-10 font-display text-[1.45rem] italic leading-tight question-voice">{question}</p>
      </div>

      <div aria-hidden="true" className="h-px shrink-0 bg-white/10" />

      {/* La firma, en un renglón (Carlos, 7 dic 2026: «el de firmar son
          demasiados renglones»): en una ventana baja el dorso no cabía y
          «Enviar» quedaba fuera de la vista. El enlace dice solo «Firmar»; al
          tocarlo, el campo pide «Tu nombre o seudónimo», como antes. */}
      {firmando || nombre.trim() ? (
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-200">Cómo firmas</p>
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            autoFocus={firmando}
            aria-label="Tu nombre o seudónimo"
            placeholder="Tu nombre o seudónimo"
            className="form-surface w-full px-3 py-2 text-base"
          />
        </div>
      ) : (
        <div className="flex shrink-0 items-baseline justify-between gap-3" data-dorso="firma">
          <p className="text-xs font-medium text-slate-200">
            Cómo firmas: <span className="font-normal text-slate-300">Anónimo</span>
          </p>
          <button
            type="button"
            onClick={() => setFirmando(true)}
            className="shrink-0 text-[0.7rem] text-purple-200/85 underline underline-offset-4 transition hover:text-white"
          >
            Firmar
          </button>
        </div>
      )}

      {/* El campo cede un poco de alto antes de que el dorso tenga que
          deslizarse (7 dic 2026): en una ventana de 720 de alto la casilla
          quedaba cortada por 32 px. Donde hay espacio, mide lo de siempre. */}
      {/* Y tiene un tope (Carlos, 7 dic 2026, con captura del teléfono:
          «delimitar el textarea blanco a un máximo visual»): en una tarjeta
          alta el campo ya no se estira hasta llenarla. */}
      <div className="flex max-h-[12.5rem] min-h-[6.75rem] flex-1 flex-col gap-1">
        <label htmlFor={idIntuicion} className="text-xs font-medium text-slate-200">
          Tu intuición
        </label>
        {/* «Enviar» va dentro del campo, como «Dejar mi réplica» en La Réplica
            (Carlos, 7 dic 2026: «pudiéramos tener el botón de enviar adentro
            del textarea como hemos hecho ya en otros lugares del sitio»). El 12 dic
            2026 dijo por un rato «Improvisar una respuesta»; volvió a «Enviar»
            porque el botón del aviso ya lo dice (Carlos: «Regrésale el
            "Enviar" al botón de adentro»). */}
        <div className="relative flex flex-1 flex-col">
          <textarea
            id={idIntuicion}
            data-dorso="intuicion"
            value={respuesta}
            onChange={(e) => setRespuesta(e.target.value)}
            required
            placeholder="No tienes que llenar todo este espacio. Pero puedes."
            className="form-surface w-full flex-1 resize-none px-3 pb-12 pt-2 text-base placeholder:text-slate-600/70"
          />
          <button
            type="submit"
            disabled={!puedeEnviar}
            data-dorso="enviar"
            className="cabina-escritura-accion absolute bottom-2.5 right-2.5 min-h-[2.25rem]"
          >
            <Send size={14} aria-hidden="true" />
            {enviando ? 'Enviando…' : 'Enviar'}
          </button>
        </div>
      </div>

      <div className="flex shrink-0 items-start gap-2 text-[0.7rem] leading-relaxed text-slate-300/90">
        <input
          id={idAcepto}
          data-dorso="acepto"
          type="checkbox"
          checked={acepta}
          onChange={(e) => setAcepta(e.target.checked)}
          className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-white/30 bg-transparent accent-purple-500"
        />
        <span>
          {/* «Puedo detenerme cuando quiera» sube a la línea visible (D-81,
              Carlos, 6 dic 2026: «Sí, va ese texto»): quien se salta el Primer
              acto no ve su aviso, y aquí lee lo esencial antes de escribir. */}
          <label htmlFor={idAcepto}>Entiendo y acepto participar en una investigación doctoral. Puedo detenerme cuando quiera.</label>{' '}
          <button
            type="button"
            onClick={() => { setLeyendo((v) => !v); setAvisoVisto(true); }}
            aria-expanded={leyendo}
            className="underline underline-offset-4 transition hover:text-white"
          >
            {leyendo ? 'Ocultar' : 'Leer completo'}
          </button>
          {leyendo ? <span className="mt-1 block text-slate-400">{CONSENTIMIENTO_COMPLETO}</span> : null}
        </span>
      </div>
    </form>
  );
};

export default DorsoPrimeraIntuicion;
