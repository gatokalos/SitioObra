import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LogIn } from 'lucide-react';
import ProgramaDeManoPantallita from '@/components/ProgramaDeManoPantallita';
import { apagarPantallita, encenderPantallita } from '@/lib/pantallita';

const PANEL_ID = 'cuenta-pantallita-escritorio';
const ESTILO_BOTON = 'relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 py-1.5 font-display text-[1.02rem] leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/50';

const CuentaEnBarra = ({ sessionGreeting, sessionEmail, onSignIn, onSignOut }) => {
  const [abierta, setAbierta] = useState(false);
  const cajaRef = useRef(null);
  const botonRef = useRef(null);
  const panelRef = useRef(null);
  const apagandoRef = useRef(false);

  const encenderPanel = useCallback((panel) => {
    panelRef.current = panel;
    if (panel && !panel.dataset.encendida) {
      panel.dataset.encendida = '1';
      encenderPantallita(panel);
    }
  }, []);

  const cerrarPanel = useCallback(async () => {
    if (apagandoRef.current) return;
    apagandoRef.current = true;
    const panel = panelRef.current;
    await apagarPantallita(panel);
    if (panelRef.current === panel) setAbierta(false);
    apagandoRef.current = false;
  }, []);

  useEffect(() => {
    if (!abierta || !sessionGreeting) return undefined;
    const alTocar = (event) => {
      if (!cajaRef.current?.contains(event.target)) cerrarPanel();
    };
    const alTeclear = (event) => {
      if (event.key !== 'Escape') return;
      if (cajaRef.current?.contains(document.activeElement)) botonRef.current?.focus();
      cerrarPanel();
    };
    document.addEventListener('pointerdown', alTocar);
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('pointerdown', alTocar);
      document.removeEventListener('keydown', alTeclear);
    };
  }, [abierta, cerrarPanel, sessionGreeting]);

  if (!sessionGreeting) {
    return (
      <button
        type="button"
        onClick={onSignIn}
        aria-haspopup="dialog"
        className={`${ESTILO_BOTON} border-white/15 bg-black/85 text-slate-200 hover:border-white/30 hover:text-white`}
        data-iniciar-sesion-programa
      >
        <LogIn size={15} aria-hidden="true" className="shrink-0" />
        Iniciar sesión
      </button>
    );
  }

  return (
    <div ref={cajaRef} className="relative">
      <button
        ref={botonRef}
        type="button"
        onClick={() => (abierta ? cerrarPanel() : setAbierta(true))}
        aria-expanded={abierta}
        aria-controls={abierta ? PANEL_ID : undefined}
        className={`pantallita-de-la-cabina ${ESTILO_BOTON} text-slate-50/95`}
      >
        <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-teal-300 shadow-[0_0_8px_rgba(94,234,212,0.65)]" />
        Mi cuenta
      </button>
      {abierta ? (
        <section
          id={PANEL_ID}
          ref={encenderPanel}
          aria-label="Mi cuenta"
          className="pantallita-de-la-cabina pantallita-de-la-cabina--panel absolute right-0 top-full mt-2 w-96 rounded-xl border backdrop-blur-md"
        >
          <ProgramaDeManoPantallita
            sessionGreeting={sessionGreeting}
            sessionEmail={sessionEmail}
            onSignOut={() => {
              setAbierta(false);
              onSignOut?.();
            }}
          />
        </section>
      ) : null}
    </div>
  );
};

export default CuentaEnBarra;
