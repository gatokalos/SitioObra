import React from 'react';
import { Check } from 'lucide-react';
import { CATALOG, readResonanceProgress } from '@/lib/bitacoraShared';
import { PORTAL_EMBLEM_URL } from '@/lib/resonanceDramaturgy';

// Las escenas cumplidas (Carlos, 30 nov 2026, noche): las nueve esferas de la
// obra, encendidas y con palomita las formas que la persona ya terminó
// (regreso y Memoria contestados), apagadas las demás («los 9 presentados
// desde el principio, pero deshabilitados, porque a veces eso da la sensación
// de completar»). Solo se ven; no son botones.
//
// Vive en dos lugares, con el mismo acomodo: al fondo del pozo, encima de
// «Ahora te toca…» (compacta, sin nombres), y en la entrada de La Réplica,
// en el lugar del adorno de las comillas. Al tocar «Ahora te toca…» se va y
// entra el bloque de la réplica. Es el registro de este navegador.

export const leerEscenasCumplidas = () =>
  CATALOG.filter((f) => readResonanceProgress(f.key).bitacoraDone).map((f) => f.key);

export const hayEscenasCumplidas = () => CATALOG.some((f) => readResonanceProgress(f.key).bitacoraDone);

export default function EscenasCumplidas({ compacta = false, className = '' }) {
  const cumplidas = new Set(leerEscenasCumplidas());
  if (!cumplidas.size) return null;
  return (
    <div
      className={`escenas-cumplidas${compacta ? ' escenas-cumplidas--compacta' : ''}${className ? ` ${className}` : ''}`}
      data-escenas-cumplidas={cumplidas.size}
    >
      {/* Ceja de Claude, por revisar: la del chip de la galería. */}
      <p className="escenas-cumplidas__ceja">{cumplidas.size === 1 ? 'Escena cumplida' : 'Escenas cumplidas'}</p>
      <ul className="escenas-cumplidas__lista">
        {CATALOG.map((f) => {
          const hecha = cumplidas.has(f.key);
          const nombre = f.form ?? f.name;
          return (
            <li
              key={f.key}
              className={`escenas-cumplidas__forma${hecha ? '' : ' escenas-cumplidas__forma--pendiente'}`}
              title={nombre}
              aria-label={`${nombre}: ${hecha ? 'cumplida' : 'todavía no'}`}
              data-cumplida={hecha ? '' : undefined}
            >
              <span className="escenas-cumplidas__esfera" aria-hidden="true">
                {PORTAL_EMBLEM_URL[f.key] ? <img src={PORTAL_EMBLEM_URL[f.key]} alt="" decoding="async" /> : null}
                {hecha ? <span className="palomita-de-escena"><Check size={10} strokeWidth={3.2} /></span> : null}
              </span>
              {compacta ? null : <span className="escenas-cumplidas__nombre" aria-hidden="true">{nombre}</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
