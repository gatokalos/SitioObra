import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, ChevronRight, Lock, LogIn } from 'lucide-react';
import FormasDelProtagonista from '@/components/FormasDelProtagonista';
import { encenderPantallita } from '@/lib/pantallita';

const MobileMenuOverlay = ({
  isOpen,
  menuItems,
  recommendedShowcaseId = null,
  activeSectionHref = null,
  onNavigate,
  onClose,
  // Sesión (Carlos, 4 nov 2026): el programa de mano es el único lugar con
  // saludo y «Cerrar sesión». Sin sesión, en ese mismo lugar, «Iniciar sesión»
  // (Carlos, 1 dic 2026, noche: «Ponlo»), que abre la ventana con la
  // invitación. La razón del 4 nov para no ofrecerlo (una cuenta revelaba el
  // segundo acto) se fue el 30 nov: el Segundo acto exige el Primer acto.
  sessionGreeting = null,
  sessionEmail = null,
  onSignOut = null,
  onSignIn = null,
}) => {
  const [expandedSection, setExpandedSection] = useState(null);
  const [activeFaqKey, setActiveFaqKey] = useState('');
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return undefined;
    if (typeof document === 'undefined') return undefined;
    if (typeof window !== 'undefined' && window.matchMedia?.('(min-width: 1280px)').matches) {
      return undefined;
    }
    const previousOverflow = document.body.style.overflow;
    const previousOverscroll = document.body.style.overscrollBehavior;
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';
    return () => {
      document.body.style.overflow = previousOverflow;
      document.body.style.overscrollBehavior = previousOverscroll;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Título y chevron son zonas de clic independientes cuando el ítem tiene
  // sub-secciones: el título siempre navega a item.href, el chevron siempre
  // expande/contrae — antes todo el renglón era un solo botón que solo
  // expandía, sin forma de navegar directo a la sección padre.
  const handleTitleClick = (item) => {
    onNavigate(item.href);
  };

  const handleToggleExpand = (item) => {
    setExpandedSection((current) => {
      const next = current === item.name ? null : item.name;
      if (item.name === 'FAQ') {
        setActiveFaqKey(next ? activeFaqKey : '');
      }
      return next;
    });
  };

  // La franja «Protagonista» se enciende como la pantallita de la cabina
  // cuando el menú ya entró (lib/pantallita.js; Carlos, 24 nov 2026).
  const encenderFranja = useCallback((el) => {
    if (el && !el.dataset.encendida) {
      el.dataset.encendida = '1';
      encenderPantallita(el, { demora: 450 });
    }
  }, []);
  const handleSignOut = async () => {
    await onSignOut?.();
    onClose?.();
  };

  const handleSecondaryClick = (item, secondaryItem) => {
    if (item.name === 'FAQ') {
      setExpandedSection('FAQ');
      setActiveFaqKey(secondaryItem.href);
      return;
    }
    if (secondaryItem.action === 'show-buscador') {
      window.dispatchEvent(new CustomEvent('gatoencerrado:show-buscador'));
    }
    onNavigate(secondaryItem.href);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
      className="pointer-events-none fixed inset-0 z-[80]"
    >
      <motion.aside
        initial={{ y: -12 }}
        animate={{ y: 0 }}
        exit={{ y: -12 }}
        transition={{ duration: 0.24, ease: 'easeOut' }}
        id="site-index-menu"
        data-site-index-root
        className="hero-scene-glass-panel pointer-events-auto fixed left-3 right-3 top-[calc(env(safe-area-inset-top)+4.25rem)] z-10 mx-auto flex w-auto max-w-[22rem] flex-col overflow-hidden rounded-2xl border border-white/10 sm:left-6 sm:right-auto sm:mx-0 sm:w-[22rem] xl:w-[20rem] xl:max-w-[calc(100vw-2rem)] 2xl:left-[calc((100vw-1280px)/2+1.5rem)]"
        style={{ maxHeight: 'calc(100dvh - env(safe-area-inset-top) - 80px)' }}
        aria-modal="false"
        role="dialog"
        aria-label="Índice de navegación principal"
      >
        <div className="flex min-h-0 flex-col">
        <div className="shrink-0 border-b border-white/10 px-4 pb-3 pt-4">
          <div className="flex items-center">
            <p className="text-xs uppercase tracking-[0.34em] text-slate-300/90">Programa de mano</p>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-[calc(env(safe-area-inset-bottom)+8px)] pt-2 xl:max-h-[calc(100vh-7rem)] xl:pb-2">


          <section className="rounded-2xl border border-white/10 bg-black/35 p-2">
            {menuItems.map((item) => {
              const isHere = activeSectionHref === item.href;
              return (
              <div key={item.name} className="rounded-xl transition hover:bg-white/[0.04]">
                <div className="group flex w-full items-center justify-between gap-3 rounded-xl px-3 py-3">
                  {/* Estación anunciada pero todavía cerrada: se lee, no se
                      navega. Va como texto y no como botón para que no reciba
                      foco ni prometa una acción que no existe. */}
                  {item.locked ? (
                    <div className="min-w-0 flex-1 text-left" aria-disabled="true">
                      <p className="font-display text-[1.08rem] leading-tight text-slate-100/45">{item.name}</p>
                      {isHere && item.description ? (
                        <p className="mt-1 text-[11px] uppercase tracking-[0.2em] text-slate-400/40">
                          {item.description}
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleTitleClick(item)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className={`font-display text-[1.08rem] leading-tight ${isHere ? 'text-white' : 'text-slate-100'}`}>{item.name}</p>
                      {isHere && item.description ? (
                        <p className="mt-1 text-[11px] uppercase tracking-[0.2em] text-slate-400/85">
                          {item.description}
                        </p>
                      ) : null}
                    </button>
                  )}
                  <div className="flex shrink-0 items-center gap-2">
                    {item.locked ? (
                      <Lock
                        size={14}
                        className="text-slate-400/45"
                        aria-label="Todavía no disponible"
                      />
                    ) : null}
                    {/* Antes, un punto esmeralda; ahora ese punto es solo
                        «sesión encendida», y la sección se dice con palabras. */}
                    {isHere ? (
                      <span className="shrink-0 text-[10px] uppercase tracking-[0.2em] text-slate-300/85">
                        estás aquí
                      </span>
                    ) : null}
                    {item.secondary?.length ? (
                      <button
                        type="button"
                        onClick={() => handleToggleExpand(item)}
                        aria-label={expandedSection === item.name ? `Contraer ${item.name}` : `Expandir ${item.name}`}
                        aria-expanded={expandedSection === item.name}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border text-slate-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35 ${
                          expandedSection === item.name
                            ? 'border-white/25 bg-white/[0.09] text-slate-100'
                            : 'border-white/15 bg-white/[0.035] hover:border-white/30 hover:bg-white/[0.08] hover:text-white'
                        }`}
                      >
                        <ChevronDown
                          size={16}
                          className={`text-slate-400/90 transition-transform ${
                            expandedSection === item.name ? 'rotate-180 text-slate-200' : ''
                          }`}
                        />
                      </button>
                    ) : null}
                  </div>
                </div>

                {item.secondary?.length && expandedSection === item.name ? (
                  <div className="mb-2 mr-2 ml-3 rounded-xl border border-white/10 bg-black/35 p-2">
                    {item.secondary.map((secondaryItem) => {
                      const isOracleRecommendation =
                        item.name === 'Segundo acto'
                        && secondaryItem.showcaseId === recommendedShowcaseId;
                      return (
                        <button
                          key={`${item.name}-${secondaryItem.label}`}
                          type="button"
                          onClick={() => handleSecondaryClick(item, secondaryItem)}
                          className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition ${
                            item.name === 'FAQ' && activeFaqKey === secondaryItem.href
                              ? 'bg-white/[0.08] text-white'
                              : 'text-slate-200 hover:bg-white/[0.06] hover:text-white'
                          }`}
                        >
                          <span>{secondaryItem.label}</span>
                          <span className="flex shrink-0 items-center gap-2">
                            {isOracleRecommendation ? (
                              <span className="rounded-full border border-violet-300/35 bg-violet-300/[0.1] px-2 py-0.5 text-[0.48rem] font-semibold uppercase tracking-[0.14em] text-violet-100">
                                Recomendada
                              </span>
                            ) : null}
                            <ChevronRight size={14} className="text-slate-400/90" />
                          </span>
                        </button>
                      );
                    })}

                    {item.name === 'FAQ' && activeFaqKey ? (
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                          key={activeFaqKey}
                          initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                          animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                          transition={{ duration: 0.18, ease: 'easeOut' }}
                          className="mt-2 rounded-lg border border-white/12 bg-white/[0.03] px-3 py-3 text-sm leading-relaxed text-slate-200/95"
                        >
                          {item.secondary.find((entry) => entry.href === activeFaqKey)?.answer || ''}
                        </motion.div>
                      </AnimatePresence>
                    ) : null}
                  </div>
                ) : null}
              </div>
              );
            })}
          </section>

          {sessionGreeting ? (
            <section ref={encenderFranja} className="pantallita-de-la-cabina mt-2 rounded-2xl border p-2" aria-label="Sesión">
              {/* Con el color y las franjas de la pantallita de la cabina,
                  como la caja del saludo en la barra (24 nov 2026). */}
              {/* Dos hileras (Carlos, 12 nov 2026): arriba el saludo y el correo
                  completos, sin recortar; abajo «Cerrar sesión» como texto
                  discreto, alineado con el saludo y no con el foquito. */}
              {/* A la derecha, las formas que lleva la persona (Carlos, 24 nov 2026). */}
              <div className="flex items-center gap-3 rounded-xl px-3 py-3">
              <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-display text-[1.02rem] leading-tight text-slate-100">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full bg-teal-300 shadow-[0_0_8px_rgba(94,234,212,0.65)]"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 break-words">{sessionGreeting}</span>
                  </p>
                  {sessionEmail ? (
                    <p className="mt-1 pl-4 text-[11px] text-slate-400/85 [overflow-wrap:anywhere]">{sessionEmail}</p>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="self-start pl-4 text-xs text-slate-400 underline-offset-4 transition hover:text-slate-100 hover:underline focus-visible:text-slate-100 focus-visible:underline focus-visible:outline-none"
                >
                  Cerrar sesión
                </button>
              </div>
              <FormasDelProtagonista variante="telefono" className="shrink-0" />
              </div>
            </section>
          ) : onSignIn ? (
            <section ref={encenderFranja} className="pantallita-de-la-cabina mt-2 rounded-2xl border p-2" aria-label="Sesión">
              {/* Sin foquito: el punto esmeralda es solo sesión encendida. */}
              <button
                type="button"
                onClick={onSignIn}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left font-display text-[1.02rem] leading-tight text-slate-100 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/50"
                data-iniciar-sesion-programa
              >
                <LogIn size={16} aria-hidden="true" className="shrink-0 text-slate-300" />
                Iniciar sesión
              </button>
            </section>
          ) : null}

        </div>
      </div>
      </motion.aside>
    </motion.div>
  );
};

export default MobileMenuOverlay;
