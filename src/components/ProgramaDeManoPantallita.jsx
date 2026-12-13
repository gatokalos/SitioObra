import React from 'react';
import { LogIn, LogOut } from 'lucide-react';
import FormasDelProtagonista from '@/components/FormasDelProtagonista';

// El texto del Programa de mano, el mismo en el teléfono y en escritorio
// (Carlos, 12 dic 2026, con maqueta: «homogéneo en el programa de mano para
// móvil y escritorio»). Reemplaza «Tu papel en la obra / Elige desde dónde
// mirar.» en el teléfono y, en escritorio, «…ni un orden obligatorio. Entra
// por donde quieras y decide cómo continuar.».
export const TEXTO_DEL_PROGRAMA = 'Esta obra no tiene un único principio ni un orden fijo. Entra por donde quieras.';

const ACCION_DE_SESION = 'inline-flex min-h-[44px] shrink-0 items-center rounded-md text-sm text-slate-200 underline decoration-slate-400/70 underline-offset-4 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-200/60';

const ProgramaDeManoPantallita = ({ tituloId, descripcionId, sessionGreeting, sessionEmail, onSignIn, onSignOut }) => {
  const Encabezado = tituloId ? 'h3' : 'h2';

  return (
    <>
      {tituloId ? (
        <h2 id={tituloId} className="border-b border-white/10 px-5 pb-2 pt-3 font-display text-base leading-tight text-violet-100">
          Programa de mano
        </h2>
      ) : null}
      {sessionGreeting ? (
        <>
          <div className={`px-5 ${tituloId ? 'pt-3' : 'pt-4'}`}>
            <Encabezado className="flex items-center gap-2 font-display text-[clamp(1.125rem,5.9vw,1.4375rem)] leading-tight text-violet-50">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-teal-300 shadow-[0_0_8px_rgba(94,234,212,0.65)]" />
              <span className="min-w-0 [overflow-wrap:anywhere]">{sessionGreeting}</span>
            </Encabezado>
            {sessionEmail ? (
              <p className="mt-1 text-sm leading-snug text-slate-300 [overflow-wrap:anywhere]">{sessionEmail}</p>
            ) : null}
          </div>
          <div className="flex items-end justify-end gap-2 px-4 max-[359px]:px-3">
            <FormasDelProtagonista className="mb-[11px] mt-2 flex-1" />
            <button type="button" onClick={onSignOut} className={`${ACCION_DE_SESION} gap-1.5 whitespace-nowrap`}>
              <LogOut size={16} aria-hidden="true" className="shrink-0 text-slate-300" />
              Cerrar sesión
            </button>
          </div>
        </>
      ) : (
        <>
          <p id={descripcionId} className={`px-5 pb-1 text-sm leading-relaxed text-slate-200 ${tituloId ? 'pt-3' : 'pt-4'}`}>
            {TEXTO_DEL_PROGRAMA}
          </p>
          {onSignIn ? (
            <div className="flex justify-end px-4">
              <button
                type="button"
                onClick={onSignIn}
                aria-haspopup="dialog"
                className={`${ACCION_DE_SESION} gap-2 px-2`}
                data-iniciar-sesion-programa
              >
                <LogIn size={16} aria-hidden="true" className="shrink-0 text-slate-300" />
                Iniciar sesión
              </button>
            </div>
          ) : null}
        </>
      )}
    </>
  );
};

export default ProgramaDeManoPantallita;
