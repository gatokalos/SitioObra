import { useEffect, useId, useState } from 'react';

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
  const [acepta, setAcepta] = useState(previo?.acepta ?? false);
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
        <p className="pr-10 font-display text-[1.45rem] italic leading-tight question-voice">{question}</p>
      </div>

      <div aria-hidden="true" className="h-px shrink-0 bg-white/10" />

      <div className="space-y-1">
        <p className="text-xs font-medium text-slate-200">Cómo firmas</p>
        {firmando || nombre.trim() ? (
          <input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            autoFocus={firmando}
            aria-label="Tu nombre o seudónimo"
            placeholder="Tu nombre o seudónimo"
            className="form-surface w-full px-3 py-2 text-base"
          />
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
            <span className="text-sm text-slate-300">Anónimo</span>
            <button
              type="button"
              onClick={() => setFirmando(true)}
              className="text-right text-[0.7rem] text-purple-200/85 underline underline-offset-4 transition hover:text-white"
            >
              Firmar con mi nombre o seudónimo
            </button>
          </div>
        )}
      </div>

      <div className="flex min-h-[9rem] flex-1 flex-col gap-1">
        <label htmlFor={idIntuicion} className="text-xs font-medium text-slate-200">
          Tu intuición
        </label>
        <textarea
          id={idIntuicion}
          data-dorso="intuicion"
          value={respuesta}
          onChange={(e) => setRespuesta(e.target.value)}
          required
          placeholder="No tienes que llenar todo este espacio. Pero puedes."
          className="form-surface w-full flex-1 resize-none px-3 py-2 text-base placeholder:text-slate-600/70"
        />
      </div>

      <div className="flex items-start gap-2 text-[0.7rem] leading-relaxed text-slate-300/90">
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

      <button
        type="submit"
        disabled={!puedeEnviar}
        className="w-full shrink-0 rounded-full border border-purple-500/70 px-4 py-2.5 text-xs uppercase tracking-[0.25em] text-purple-100 shadow-[0_15px_45px_rgba(67,56,202,0.45)] transition hover:bg-purple-500/20 disabled:opacity-50"
      >
        {enviando ? 'Enviando…' : 'Enviar'}
      </button>
    </form>
  );
};

export default DorsoPrimeraIntuicion;
