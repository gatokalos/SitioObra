import React, { forwardRef } from 'react';
import { Check } from 'lucide-react';
import { CATALOG, readResonanceProgress } from '@/lib/bitacoraShared';
import { PORTAL_EMBLEM_URL } from '@/lib/resonanceDramaturgy';

// Las escenas cumplidas (Carlos, 30 nov y 1 dic 2026): en su propio
// contenedor, con la palomita encima, las nueve esferas de la obra,
// encendidas y con palomita las formas que la persona ya terminó (regreso y
// Memoria contestados), apagadas las demás («los 9 presentados desde el
// principio, pero deshabilitados, porque a veces eso da la sensación de
// completar»). Dentro van los botones que se le pasen («Pasar al acto final» y, en
// el pozo, «Empezar otra forma»). Las esferas solo se ven; no son botones.
//
// Es la misma pieza, del mismo tamaño, al fondo del pozo y en la entrada de
// La Réplica («No me gusta que las escenas cumplidas en el pozo se vean más
// chiquitas»). Al tocar «Pasar al acto final», su contenido se desvanece y el
// contenedor se transforma en el bloque de la réplica. Es el registro de este
// navegador.

export const leerEscenasCumplidas = () =>
  CATALOG.filter((f) => readResonanceProgress(f.key).bitacoraDone).map((f) => f.key);

export const hayEscenasCumplidas = () => CATALOG.some((f) => readResonanceProgress(f.key).bitacoraDone);

const EscenasCumplidas = forwardRef(function EscenasCumplidas({ className = '', children = null, siempre = false }, ref) {
  const cumplidas = new Set(leerEscenasCumplidas());
  // Al fondo del pozo el contenedor va siempre (lleva los botones), aunque el
  // registro de este navegador todavía no tenga la forma terminada.
  if (!cumplidas.size && !siempre) return null;
  return (
    <div
      ref={ref}
      className={`escenas-cumplidas${className ? ` ${className}` : ''}`}
      data-escenas-cumplidas={cumplidas.size}
    >
      <span className="escenas-cumplidas__sello" aria-hidden="true"><Check size={18} strokeWidth={3} /></span>
      <div className="escenas-cumplidas__contenido">
        {/* Ceja de Claude, por revisar: la del chip de la galería. */}
        {cumplidas.size ? <p className="escenas-cumplidas__ceja">{cumplidas.size === 1 ? 'Escena cumplida' : 'Escenas cumplidas'}</p> : null}
        {cumplidas.size ? <ul className="escenas-cumplidas__lista">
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
              </li>
            );
          })}
        </ul> : null}
        {children}
      </div>
    </div>
  );
});

export default EscenasCumplidas;
