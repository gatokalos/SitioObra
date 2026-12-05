import React, { useCallback, useRef } from 'react';
import { motion, useInView } from 'framer-motion';
import ManchaQueLate from '@/components/ManchaQueLate';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { setBienvenidaReturnPath } from '@/lib/bienvenida';
import useScrambleText from '@/hooks/useScrambleText';

const TITLE_FIRST_LINE = 'Tercera llamada,';
const TITLE_SECOND_LINE = 'tercera...';
const TITLE = `${TITLE_FIRST_LINE} ${TITLE_SECOND_LINE}`;

const CREATOR_AVATAR_SRC =
  'https://ytubybkoucltwnselbhc.supabase.co/storage/v1/object/public/autores/carlos_perez_avatar.png';

const CreatorWelcomeSection = ({ hasEnteredUniverse = false }) => {
  const titleRef = useRef(null);
  const isTitleInView = useInView(titleRef, { once: true, amount: 0.8 });
  const titleDisplay = useScrambleText(TITLE, { active: isTitleInView, hashAccents: true });
  const navigate = useNavigate();
  const location = useLocation();

  const handleEnter = useCallback(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.bienvenidaFade = 'true';
    }
    setBienvenidaReturnPath(`${location.pathname}${location.search}${location.hash}`);
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        navigate('/primeracto', { replace: true });
      }, 450);
    }
  }, [location.hash, location.pathname, location.search, navigate]);

  return (
    <section id="bienvenida-creador" className="narrative-transition-section desktop-viewport-scene py-24 relative min-h-[520px]">
      <div className="narrative-transition-divider section-divider mb-24"></div>
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          viewport={{ once: true }}
          className="narrative-transition-card relative overflow-visible p-8 text-center md:p-12"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none flex items-center justify-center z-0"
          >
            <ManchaQueLate />
          </div>

          <div className="narrative-transition-content relative z-10">
            {/* El emblema está oculto desde el 24 nov 2026 (index.css), pero su caja
                sigue en su lugar porque se mide para acomodar la escena. Como
                imagen se bajaba sin verse; ahora es solo la caja (4 dic 2026).
                Si el emblema vuelve: <img src="/assets/TerceraLlamadaLogo.png" …>, con estas
                mismas clases. */}
            <span
              aria-hidden="true"
              className="narrative-section-logo mx-auto mb-5 object-contain"
            />
            <h3 ref={titleRef} aria-label={TITLE} className="narrative-transition-title relative font-display text-3xl font-medium text-slate-100 mb-6 text-center">
              <span aria-hidden="true" className="invisible">{TITLE_FIRST_LINE}<br />{TITLE_SECOND_LINE}</span>
              <span aria-hidden="true" className="titulo-perlado absolute inset-0">
                {titleDisplay.slice(0, TITLE_FIRST_LINE.length)}<br />{titleDisplay.slice(TITLE_FIRST_LINE.length + 1)}
              </span>
            </h3>
           <div className="narrative-transition-copy text-slate-300/80 leading-relaxed mb-6 max-w-2xl mx-auto font-light text-center space-y-4">
   <p><strong>Este universo está hecho de preguntas</strong>.<br /> No todas buscan una respuesta,<br />algunas solo necesitan que alguien las habite.</p>
  <p>Yo te estaba esperando.</p>
</div>
            <div className="narrative-transition-author flex flex-col items-center gap-2 mb-8">
              <div className="narrative-transition-author-avatar w-14 h-14 rounded-full overflow-hidden border border-white/10 shadow-lg shadow-black/40 bg-black/30">
                <img
                  className="w-full h-full object-cover"
                  src={CREATOR_AVATAR_SRC}
                  alt="Carlos A. Pérez H."
                  loading="lazy"
                />
              </div>
              <p className="font-display text-sm text-purple-100">Carlos A. Pérez H.</p>
              <p className="text-[0.65rem] uppercase tracking-[0.3em] text-purple-200/70">
                Diseñador y productor <br />de #GatoEncerrado
              </p>
            </div>
            <Button
              type="button"
              onClick={handleEnter}
              className="narrative-transition-cta ge-chip-action ge-mobile-cta-width ge-chip-action--primary ge-chip-action--bisagra mx-auto"
            >
              {/* «Una obra dentro de otra» para quien ya hizo el Primer acto
                  (Carlos, 2 dic 2026): la Bienvenida tendrá contenido nuevo, no
                  siempre las mismas preguntas ni las mismas respuestas. */}
              {hasEnteredUniverse ? 'Una obra dentro de otra' : '¿Comenzamos?'}
            </Button>
            {hasEnteredUniverse ? (
              <p className="mx-auto mt-3 max-w-sm text-center text-[0.72rem] leading-relaxed text-slate-400/80">
                Puedes empezar fresco las veces que quieras.
              </p>
            ) : null}
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default CreatorWelcomeSection;
