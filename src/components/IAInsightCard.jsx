import React, { useState } from 'react';
import { ArrowRight, ChevronDown, Cpu, MessageCircle, ShieldCheck, Sparkles, Send } from 'lucide-react';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { useToast } from '@/components/ui/use-toast';
import { ToastAction } from '@/components/ui/toast';

const IAInsightCard = ({
  title = 'AL ENTRAR EN ESCENA…',
  type,
  interaction,
  tokensRange,
  coverage,
  // Avisos reales de uso del artefacto, en vez de las 4 props de arriba —
  // reemplazo miniverso por miniverso de la ficha de artefacto real, en vez
  // del perfil de "tipo de IA / tokens / costos" que resultó ser alucinación
  // de un GPT viejo. Son avisos sueltos ("necesitas tu cámara"), no
  // instrucciones numeradas — contar el mecanismo paso a paso hace spoiler
  // de lo que se supone que cada quien descubre al vivirlo (Carlos,
  // 2026-08-27). Convive con type/interaction/etc. mientras dura la
  // migración: los miniversos ya migrados pasan `notes`, los que faltan
  // siguen con las props de siempre.
  notes,
  // Chips de la forma («Juego narrativo», «App interactiva»…) con el color de
  // su vitrina. Van bajo el título y se ven aunque el bloque esté cerrado
  // (Carlos, 12 nov 2026); antes iban en fila bajo la sinopsis.
  chips,
  chipClassName = 'rounded-full border border-emerald-200/35 bg-emerald-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-emerald-100',
  compact = false,
  // Modo "viajar" (Memoria holográfica): con `onTravel` aparece el botón para
  // cruzar a otra forma. Sin sesión no se cruza —el visitante tiene una sola
  // forma, incluso después del regreso a los tres días— y el aviso ofrece la
  // puerta. Ya no hay umbral de GAT: la estafeta que juntó se migra cuando
  // inicia sesión, no se cobra para entrar (Carlos, 18 sep 2026).
  travelLabel = 'Viajar al universo',
  // Nombre de la forma a la que se cruzaría, para que el aviso diga a dónde
  // iba la persona y no hable de "otro universo" en abstracto.
  travelFormLabel = null,
  onTravel,
  // Variante compacta para la Memoria: conserva exactamente la protección de
  // autenticación/GAT del modo viajar, pero elimina el acordeón informativo.
  travelCtaOnly = false,
  // Dentro del bloque de una forma en el libreto holográfico: sin caja propia
  // —el bloque ya es la tarjeta—, como una fila que se despliega con las notas
  // y el botón de viaje (Carlos, 14 nov 2026).
  enBloque = false,
  travelEyebrow = 'Continuar el recorrido',
  // Algunas páginas (p. ej. /bitacora) no montan Header.jsx, así que el
  // evento global 'open-login-modal' no tiene quién lo escuche ahí. Si el
  // padre puede darnos un callback real (su propio LoginOverlay), se usa
  // ese; si no, cae al evento global (funciona en el flujo normal de
  // Transmedia.jsx, donde Header.jsx sí está montado).
  onRequireLogin,
  // Modo controlado opcional: si el padre pasa isOpen/onToggle (p. ej. para
  // coordinarlo con otro acordeón, que solo uno esté abierto a la vez), se
  // usa ese estado en vez del interno. Sin estas props se comporta igual
  // que siempre (estado propio).
  isOpen: controlledIsOpen,
  onToggle,
  // Algo que va dentro de la caja, al pie, se abra o no el acordeón: el botón
  // hacia la obra destacada en la ficha (Carlos, 15 nov 2026: «acomoda el
  // botón adentro. No por fuera»).
  footer = null,
  // Sin sesión, quien monta la tarjeta puede responder con algo suyo en vez
  // del aviso pequeño: en la constelación de la Memoria, el bloque morado se
  // vuelve la invitación a la cuenta (Carlos, 18 nov 2026).
  onSinSesion = null,
  // El texto que aparece en su lugar, si está activo, y el botón que lo
  // acompaña ({ label, onClick }).
  alterno = null,
  alternoActivo = false,
  alternoBoton = null,
  // Con otra forma en escena (30 nov 2026, noche): el bloque conserva las
  // texto de siempre, «Interpretar» se queda deshabilitado con la pista que
  // dice por qué, e «Iniciar sesión» sigue activo. Antes el
  // bloque se encogía a una sola frase (Carlos: «dejas un choricito de nada
  // como bloque. Se ve feo»; «regresa el botón, solo deshabilítalo y usas un
  // hint abajo»).
  enEscena = null,
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [internalIsOpen, setInternalIsOpen] = useState(!compact);
  const isOpen = controlledIsOpen ?? internalIsOpen;
  const toggleOpen = onToggle ?? (() => setInternalIsOpen((prev) => !prev));
  // Viajar entre formas lo decide la sesión, no un saldo. Antes este modo se
  // encendía con `travelRequiredGat` y cobraba 175 GAT: economía retirada del
  // instrumento (D-15), y regla equivocada — el visitante sin cuenta tiene una
  // sola forma, y el GAT que juntó se migra cuando inicia sesión.
  const isTravelMode = typeof onTravel === 'function';
  const hasNotes = Array.isArray(notes) && notes.length > 0;
  const hasBody = hasNotes || type || interaction || tokensRange || coverage;
  const hasChips = Array.isArray(chips) && chips.length > 0;

  const pedirSesion = () => {
    if (onRequireLogin) {
      onRequireLogin();
    } else {
      window.dispatchEvent(new CustomEvent('open-login-modal'));
    }
  };

  // El botón viaja con el toque: el cuaderno apaga su caja sobre él.
  const handleTravelClick = (evento) => {
    const boton = evento?.currentTarget ?? null;
    if (user) {
      onTravel?.(boton);
      return;
    }
    if (onSinSesion) {
      onSinSesion(boton);
      return;
    }
    // Sin sesión no se cruza: el aviso dice a dónde iba y ofrece la puerta ahí
    // mismo, en vez de mandar a buscarla (Carlos, 18 sep 2026).
    toast({
      description: travelFormLabel
        ? `Para cruzar a ${travelFormLabel} necesitas iniciar sesión.`
        : 'Para cruzar a otra forma necesitas iniciar sesión.',
      action: (
        <ToastAction altText="Iniciar sesión" onClick={pedirSesion}>
          Iniciar sesión
        </ToastAction>
      ),
    });
  };

  if (enBloque) {
    if (!hasNotes && !isTravelMode) return null;
    if (!isOpen) return null;
    // Sin el renglón «Al entrar en escena…» (Carlos, 18 nov 2026): lo
    // despliega la cabecera del bloque, con la ceja y el nombre de la forma.
    // Sin sesión, el bloque guarda también el texto que sustituye al toast
    // (`alterno`). Los dos viven en la misma celda: el bloque mide lo del más
    // alto y no cambia de tamaño al pasar de uno a otro, así que nada brinca
    // alrededor; pasan con un fundido. El botón es uno solo y cambia de
    // palabra y de color (Carlos, 18 nov 2026: «debería mantenerse el mismo
    // tamaño y a la hora de hacer el clic debe haber una animación suave… el
    // botón debe de cambiar de color»).
    const conAlterno = Boolean(alterno) && !user;
    // Sin sesión, la explicación se ve desde el principio y hay dos botones
    // (maqueta de Carlos, 30 nov 2026): «Interpretar la forma» abre la ficha
    // sin cuenta, e «Iniciar sesión» abre el login. Lo de la cuenta queda
    // pendiente de dónde pedirla; mientras, no bloquea.
    const enAlterno = conAlterno;
    void alternoActivo;
    const capa = (visible) => ({
      gridArea: '1 / 1',
      opacity: visible ? 1 : 0,
      visibility: visible ? 'visible' : 'hidden',
      transition: 'opacity 0.35s ease, visibility 0.35s',
    });
    return (
      <div className="bloque-forma__abierto">
        {/* El botón arriba, bajo el título, y las notas debajo (maqueta de
            Carlos, 9 dic 2026: «se vería mucho mejor que el botón esté en esa
            posición»). Su pista, si la forma espera, va pegada a él. */}
        {isTravelMode ? (
          <button
            type="button"
            onClick={enAlterno ? (e) => onTravel?.(e.currentTarget) : handleTravelClick}
            disabled={Boolean(enEscena)}
            className="ultima-pregunta__salida ultima-pregunta__salida--cambia"
            data-cruzar=""
          >
            <span className="boton-que-cambia">{travelLabel}</span>
          </button>
        ) : null}
        {enEscena ? (
          <p className="bloque-forma__pista" data-bloque-en-escena="">
            {enEscena}
          </p>
        ) : null}
        <div className="grid">
          <div style={capa(!enAlterno)} aria-hidden={enAlterno || undefined}>
            {hasNotes ? (
              <ul className="space-y-1.5 text-sm leading-relaxed text-slate-300/80">
                {notes.map((note, index) => (
                  <li key={index}>{note}</li>
                ))}
              </ul>
            ) : null}
          </div>
          {conAlterno ? (
            <div style={capa(enAlterno)} aria-hidden={!enAlterno || undefined} data-invitacion-a-la-cuenta={enAlterno ? '' : undefined}>
              {alterno}
            </div>
          ) : null}
        </div>
        {/* «Iniciar sesión» sigue activo aunque la forma espere (Carlos, 30
            nov 2026, noche: «estás privando de una oportunidad de suscribirse»). */}
        {isTravelMode && enAlterno && alternoBoton ? (
          <button
            type="button"
            onClick={alternoBoton.onClick}
            className="ultima-pregunta__salida ultima-pregunta__salida--cambia ultima-pregunta__salida--sesion mt-2"
            data-entrar-con-correo=""
          >
            <span className="boton-que-cambia">{alternoBoton.label}</span>
          </button>
        ) : null}
        {/* Sin el aviso «Necesitas iniciar sesión para continuar» (Carlos, 16
            nov 2026): si hace falta, lo dice el botón al tocarlo. */}
      </div>
    );
  }

  if (travelCtaOnly && isTravelMode) {
    return (
      <button type="button" onClick={handleTravelClick} className="huella-puerta">
        <span className="huella-puerta__texto">
          <span className="huella-puerta__eyebrow">{travelEyebrow}</span>
          <span className="huella-puerta__titulo">{travelLabel}</span>
        </span>
        <ArrowRight size={17} className="huella-puerta__flecha huella-puerta__flecha--avanza" aria-hidden="true" />
      </button>
    );
  }

  if (!hasBody && !hasChips) {
    return null;
  }

  return (
    <div className="rounded-xl border border-purple-700/30 bg-purple-950/25 p-5 text-sm text-purple-100 backdrop-blur-md shadow-[0_10px_35px_rgba(0,0,0,0.4)]">
      <button
        type="button"
        onClick={toggleOpen}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-amber-200" />
          <h4 className="text-base font-semibold text-purple-200">{title}</h4>
        </div>
        <ChevronDown
          size={18}
          className={`text-purple-200 transition ${isOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {hasChips ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {chips.map((chip) => (
            <span key={chip} className={chipClassName}>{chip}</span>
          ))}
        </div>
      ) : null}

      {isOpen ? (
        <div className="mt-4 space-y-2 text-purple-100/90">
          {hasNotes ? (
            <ul className="space-y-2">
              {notes.map((note, index) => (
                <li key={index} className="leading-relaxed">
                  {note}
                </li>
              ))}
            </ul>
          ) : null}
          {type ? (
            <div className="flex items-start gap-2 leading-relaxed">
              <Cpu size={16} className="mt-0.5 text-purple-200" />
              <p>
                <strong>Tipo de IA:</strong> {type}
              </p>
            </div>
          ) : null}
          {interaction ? (
            <div className="flex items-start gap-2 leading-relaxed">
              <MessageCircle size={16} className="mt-0.5 text-purple-200" />
              <div>
        <strong>AL ENTRAR EN ESCENA…:</strong>{' '}
        <span>{interaction}</span>
      </div>
            </div>
          ) : null}
          {tokensRange ? (
            <div className="flex items-start gap-2 leading-relaxed">
              <Sparkles size={16} className="mt-0.5 text-amber-200" />
              <div className="flex items-start gap-2">
  <Sparkles size={16} />
  <div>
    <strong>Tokens estimados:</strong>{' '}
    <span>{tokensRange}</span>
  </div>
</div>
            </div>
          ) : null}
          {coverage ? (
            <div className="flex items-start gap-2 leading-relaxed">
              <ShieldCheck size={16} className="mt-0.5 text-emerald-200" />
              <div>
              <strong>Costos cubiertos:</strong>{' '}
              <span>{coverage}</span>
            </div>
            </div>
          ) : null}

          {isTravelMode ? (
            <div className="pt-3">
              <button
                type="button"
                onClick={handleTravelClick}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-500/90 px-3 py-2 text-sm font-semibold text-black hover:bg-amber-400"
              >
                <Send size={16} />
                {travelLabel}
              </button>
              {!user ? (
                <p className="mt-2 text-xs text-amber-200">Necesitas iniciar sesión para continuar.</p>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
      {footer ? <div className="mt-4 flex justify-end">{footer}</div> : null}
    </div>
  );
};

export default IAInsightCard;
