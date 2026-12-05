import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView } from 'framer-motion';
import { createPortal } from 'react-dom';
import { Send, Instagram, Twitter, Facebook, PenLine } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/use-toast';
import { supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { safeGetItem, safeRemoveItem, safeSetItem } from '@/lib/safeStorage';
import { ConfettiBurst, useConfettiBursts } from '@/components/Confetti';
import useScrambleText from '@/hooks/useScrambleText';
import {
  SALIDA_PROPUESTA_EVENT,
  lugarDeLlegada,
  olvidarLlegadaParaProponer,
} from '@/lib/salidaPropuesta';

const LOGIN_RETURN_KEY = 'gatoencerrado:login-return';
const CONTACT_PREFILL_KEY = 'gatoencerrado:contact-prefill';
const CAUSE_SITE_URL = 'https://www.ayudaparalavida.com/index.html';
const CONTACT_TITLE = '¿Tienes curiosidad gatuna?';
const CONTACT_TITLE_WORDS = CONTACT_TITLE.split(' ');
// La ficha tiene dos voces (Carlos, 12 nov 2026). Quien llega por cualquier
// lado escribe un mensaje; quien baja desde el botón del Camerino (o desde
// «Improvisa una respuesta» en una vitrina) viene a proponer un texto, y
// mientras tanto el título de la Salida se queda tenue.
// «¿Vienes a otra cosa?» devuelve la ficha y el título de siempre.
const COPY_FICHA = {
  mensaje: {
    titulo: 'Envíame un Mensaje',
    entrada: null,
    mensaje: 'Mensaje *',
    mensajePlaceholder: 'Cuéntame todo...',
    material: 'Material',
    materialPlaceholder: 'Drive, portfolio, video...',
    faltan: 'Completa nombre, email y mensaje antes de enviar.',
    exito: 'Tu mensaje llegó.',
  },
  propuesta: {
    titulo: 'Envíame tu texto',
    entrada: 'Lo voy a leer con calma. Si entra a la Curaduría Reflexiva, se publica con tu firma.',
    mensaje: 'Tu texto o su resumen *',
    mensajePlaceholder: 'Pega aquí tu texto, o cuéntame de qué trata…',
    material: 'Texto completo',
    materialPlaceholder: 'Enlace a Drive, Docs o PDF…',
    faltan: 'Completa nombre, email y tu texto antes de enviar.',
    exito: 'Tu texto llegó. Lo voy a leer con calma.',
  },
};
const CAMBIO_DE_FICHA_MS = 220;

const Contact = () => {
  const titleRef = useRef(null);
  const isTitleInView = useInView(titleRef, { once: true, amount: 0.8 });
  const titleDisplay = useScrambleText(CONTACT_TITLE, { active: isTitleInView, hashAccents: true });
  const titleDisplayWords = titleDisplay.split(' ');
  const [formValues, setFormValues] = useState({
    name: '',
    role: '',
    email: '',
    city: '',
    attachmentUrl: '',
    message: '',
  });
  const [status, setStatus] = useState('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [proponeDesde, setProponeDesde] = useState(() => lugarDeLlegada());
  const vieneAProponer = Boolean(proponeDesde);
  const [ultimoEnvioFuePropuesta, setUltimoEnvioFuePropuesta] = useState(false);
  const [cambiandoFicha, setCambiandoFicha] = useState(false);
  const cambioDeFichaRef = useRef(null);
  const copy = COPY_FICHA[vieneAProponer ? 'propuesta' : 'mensaje'];
  const [isCauseSiteOpen, setIsCauseSiteOpen] = useState(false);
  const instagramUrl = 'https://www.instagram.com/esungatoencerrado/?hl=en';
  const twitterUrl = 'https://x.com/SilvestreFilis';
  const facebookUrl = 'https://www.facebook.com/share/16pHNpZjpM/?mibextid=wwXIfr';
  const { user } = useAuth();
  const isLoggedIn = Boolean(user?.email);
  const { bursts: confettiBursts, fireConfetti } = useConfettiBursts();
  const userDisplayName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.user_metadata?.alias ||
    (user?.email ? user.email.split('@')[0] : '');

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const alLlegarParaProponer = () => {
      if (cambioDeFichaRef.current) window.clearTimeout(cambioDeFichaRef.current);
      setCambiandoFicha(false);
      setProponeDesde(lugarDeLlegada());
      setStatus('idle');
    };
    window.addEventListener(SALIDA_PROPUESTA_EVENT, alLlegarParaProponer);
    return () => {
      window.removeEventListener(SALIDA_PROPUESTA_EVENT, alLlegarParaProponer);
      if (cambioDeFichaRef.current) window.clearTimeout(cambioDeFichaRef.current);
    };
  }, []);

  // «¿Vienes a otra cosa?»: el texto de la ficha se desvanece, entra el de
  // siempre y el título de afuera recupera su luz.
  const escribirOtraCosa = useCallback(() => {
    olvidarLlegadaParaProponer();
    setCambiandoFicha(true);
    cambioDeFichaRef.current = window.setTimeout(() => {
      setProponeDesde(null);
      setCambiandoFicha(false);
      cambioDeFichaRef.current = null;
    }, CAMBIO_DE_FICHA_MS);
  }, []);

  const handleOpenCauseSite = useCallback(() => {
    if (!CAUSE_SITE_URL) {
      toast({ description: 'Falta configurar la URL de la causa social.' });
      return;
    }
    setIsCauseSiteOpen(true);
  }, []);

  const handleCloseCauseSite = useCallback(() => {
    setIsCauseSiteOpen(false);
  }, []);

  useEffect(() => {
    if (!isLoggedIn || typeof window === 'undefined') {
      return;
    }
    const pending = safeGetItem(LOGIN_RETURN_KEY);
    if (!pending) {
      return;
    }
    try {
      const parsed = JSON.parse(pending);
      if (parsed?.anchor === '#contact') {
        safeRemoveItem(LOGIN_RETURN_KEY);
        setTimeout(() => {
          document.querySelector(parsed.anchor)?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }, 120);
      }
    } catch (error) {
      safeRemoveItem(LOGIN_RETURN_KEY);
    }
  }, [isLoggedIn]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const hydrateContactPrefill = () => {
      const raw = safeGetItem(CONTACT_PREFILL_KEY);
      const loginReturnRaw = safeGetItem(LOGIN_RETURN_KEY);
      let pendingLoginReturn = null;

      if (loginReturnRaw) {
        try {
          pendingLoginReturn = JSON.parse(loginReturnRaw);
        } catch {
          pendingLoginReturn = null;
        }
      }

      if (!raw && pendingLoginReturn?.anchor !== '#contact') {
        return;
      }

      let parsed = null;
      if (raw) {
        try {
          parsed = JSON.parse(raw);
        } catch {
          safeRemoveItem(CONTACT_PREFILL_KEY);
        }
      }

      setFormValues((prev) => ({
        ...prev,
        name: prev.name || userDisplayName || '',
        email: prev.email || user?.email || '',
        role: prev.role || (parsed?.source === 'blog-author-backstage' ? 'Lector / Backstage' : ''),
        message: prev.message || parsed?.message || '',
      }));

      if (parsed) {
        safeRemoveItem(CONTACT_PREFILL_KEY);
      }
    };

    hydrateContactPrefill();
    window.addEventListener('gatoencerrado:contact-prefill', hydrateContactPrefill);
    return () => window.removeEventListener('gatoencerrado:contact-prefill', hydrateContactPrefill);
  }, [user?.email, userDisplayName]);

  useEffect(() => {
    if (!isCauseSiteOpen) {
      return undefined;
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (typeof event.stopImmediatePropagation === 'function') {
          event.stopImmediatePropagation();
        }
        handleCloseCauseSite();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isCauseSiteOpen, handleCloseCauseSite]);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      if (status === 'loading') {
        return;
      }

      const trimmedName = formValues.name.trim();
      const trimmedRole = formValues.role.trim();
      const trimmedEmail = formValues.email.trim();
      const trimmedCity = formValues.city.trim();
      const trimmedAttachmentUrl = formValues.attachmentUrl.trim();
      const trimmedMessage = formValues.message.trim();

      if (!trimmedName || !trimmedEmail || !trimmedMessage) {
        toast({ description: copy.faltan });
        return;
      }

      setStatus('loading');
      setErrorMessage('');

      try {
        const { error } = await supabase.functions.invoke('send-contact-message', {
          body: {
            name: trimmedName,
            role: trimmedRole || null,
            email: trimmedEmail.toLowerCase(),
            city: trimmedCity || null,
            attachment_url: trimmedAttachmentUrl || null,
            message: trimmedMessage,
            origen: proponeDesde,
          },
        });

        if (error) {
          throw error;
        }

        try {
          const { error: backstageError } = await supabase.from('blog_contributions').insert({
            name: trimmedName,
            email: trimmedEmail.toLowerCase(),
            proposal: trimmedMessage,
            topic: vieneAProponer ? 'propuesta' : 'contacto',
            // La tabla no tiene `link` ni `meta`: con ellas esta copia al
            // Backstage fallaba en silencio desde dic 2025 (2 dic 2026).
            attachment_url: trimmedAttachmentUrl || null,
            role: trimmedRole || null,
            extra_metadata: {
              route: 'contact',
              origen: proponeDesde,
              city: trimmedCity || null,
              attachment_url: trimmedAttachmentUrl || null,
              role: trimmedRole || null,
            },
          });
          if (backstageError) {
            console.error('[Contact] No se pudo duplicar en blog_contributions:', backstageError);
          }
        } catch (backstageError) {
          console.error('[Contact] Excepción duplicando en blog_contributions:', backstageError);
        }

        // Mandado el texto, la Salida vuelve a ser la de siempre; el aviso
        // verde dice que el texto llegó.
        setUltimoEnvioFuePropuesta(vieneAProponer);
        olvidarLlegadaParaProponer();
        setProponeDesde(null);
        setStatus('success');
        setFormValues({ name: '', role: '', email: '', city: '', attachmentUrl: '', message: '' });
        fireConfetti();
      } catch (err) {
        console.error('[Contact] Error enviando mensaje:', err);
        setStatus('error');
        setErrorMessage('No pudimos enviar tu mensaje. Intenta de nuevo más tarde.');
        toast({ description: 'No pudimos enviar tu mensaje. Intenta de nuevo.' });
      }
    },
    [formValues, status, vieneAProponer, proponeDesde, copy.faltan]
  );

  const handleSocialClick = (url) => {
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      toast({
        description: "🚧 Esta función no está implementada aún—¡pero no te preocupes! Puedes solicitarla en tu próxima visita! 🚀"
      });
    }
  };

  const handleOpenLoginOverlay = useCallback(() => {
    if (typeof window === 'undefined' || isLoggedIn) {
      return;
    }
    safeSetItem(
      LOGIN_RETURN_KEY,
      JSON.stringify({ anchor: '#contact', action: 'contact-notify' })
    );
    window.dispatchEvent(new CustomEvent('open-login-modal'));
  }, [isLoggedIn]);

  const causeSiteOverlay = typeof document !== 'undefined'
    ? createPortal(
      <AnimatePresence>
        {isCauseSiteOpen ? (
          <motion.div
            key="cause-site-iframe"
            className="fixed inset-0 z-[175] flex items-center justify-center overflow-y-auto overflow-x-hidden overscroll-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="absolute inset-0 bg-black/85 backdrop-blur-md"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleCloseCauseSite}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Isabel Ayuda para la Vida"
              className="relative z-10 my-6 w-[calc(100vw-2rem)] max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-slate-950/90 shadow-[0_35px_120px_rgba(0,0,0,0.65)]"
              initial={{ scale: 0.96, opacity: 0, y: 18 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 18 }}
              transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            >
              <div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.35em] text-slate-400/80">Causa social</p>
                  <h3 className="font-display text-2xl text-slate-100">Isabel Ayuda para la Vida</h3>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  {CAUSE_SITE_URL ? (
                    <a
                      href={CAUSE_SITE_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="text-purple-200 underline underline-offset-4 hover:text-white"
                    >
                      Abrir en nueva pestaña
                    </a>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleCloseCauseSite}
                    className="text-slate-300 hover:text-white transition"
                  >
                    Cerrar ✕
                  </button>
                </div>
              </div>
              <div className="relative w-full aspect-[16/10] bg-black">
                {CAUSE_SITE_URL ? (
                  <iframe
                    src={CAUSE_SITE_URL}
                    title="Isabel Ayuda para la Vida"
                    className="h-full w-full"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-sm text-slate-300">
                    No se pudo cargar el sitio.
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>,
      document.body,
    )
    : null;

  return (
    <section id="contact" className="relative min-h-[880px] pt-28 pb-24 md:pt-36 lg:pt-40">
      {/* La ceja y el título a la altura de las otras vistas que se abren
          (la obra fundacional, About.jsx), sin línea divisoria (Carlos, 23
          nov 2026). */}
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div
            className={`transition-opacity duration-500 ease-out ${vieneAProponer && !cambiandoFicha ? 'opacity-50' : 'opacity-100'}`}
          >
          <p className="text-xs uppercase tracking-[0.4em] text-slate-400/70 mb-4">
  Contacto
</p>

<h2 ref={titleRef} aria-label={CONTACT_TITLE} className="font-display text-4xl md:text-5xl font-medium mb-6 italic">
  {CONTACT_TITLE_WORDS.map((word, index) => (
    <React.Fragment key={word}>
      {index > 0 ? ' ' : null}
      <span className="relative inline-block whitespace-nowrap" aria-hidden="true">
        <span className="invisible">{word}</span>
        <span className="contact-title-word absolute inset-0">{titleDisplayWords[index]}</span>
      </span>
    </React.Fragment>
  ))}
</h2>

<p className="text-lg text-slate-300/80 max-w-3xl mx-auto leading-relaxed font-light">
  También puedes escribirme para <strong>entrevistas, prensa o colaboraciones.</strong>
</p>
          </div>
        </motion.div>

        {/* Dos hileras, no dos columnas (Carlos, 11 sep 2026). Al retirarse el
            bloque de Prensa, la columna derecha se quedaba solo con los créditos
            junto a un formulario largo. Ahora: el formulario arriba, con sus
            campos cortos en pares en escritorio, y los créditos abajo como una
            franja. */}
        <div className="mx-auto max-w-4xl space-y-8">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            viewport={{ once: true }}
            className="contact-form-panel glass-effect rounded-2xl p-8 relative overflow-hidden"
          >
            {confettiBursts.map((burst) => (
              <ConfettiBurst key={burst} seed={burst} />
            ))}
            <div className={`transition-opacity duration-200 ease-out ${cambiandoFicha ? 'opacity-0' : 'opacity-100'}`}>
            <h3 className={`font-display text-2xl font-medium text-slate-100 ${copy.entrada ? 'mb-2' : 'mb-8'}`}>
              {copy.titulo}
            </h3>
            {copy.entrada ? (
              <p className="mb-8 text-sm leading-relaxed text-slate-300/80">
                {copy.entrada}{' '}
                <button
                  type="button"
                  onClick={escribirOtraCosa}
                  className="text-purple-200 underline underline-offset-4 hover:text-white"
                >
                  ¿Vienes a otra cosa? Escríbeme un mensaje.
                </button>
              </p>
            ) : null}

            <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-2">
              <div>
                <label className="block text-slate-300/80 text-sm font-medium mb-2">Nombre *</label>
                <input
                  name="name"
                  type="text"
                  value={formValues.name}
                  onChange={(event) => setFormValues((prev) => ({ ...prev, name: event.target.value }))}
                  className="form-surface w-full px-4 py-3"
                  placeholder="Tu nombre"
                />
              </div>
              <div>
                <label className="block text-slate-300/80 text-sm font-medium mb-2">Perfil</label>
                <input
                  name="role"
                  type="text"
                  value={formValues.role}
                  onChange={(event) => setFormValues((prev) => ({ ...prev, role: event.target.value }))}
                  className="form-surface w-full px-4 py-3"
                  placeholder="Espectador, artista, investigador..."
                />
              </div>
              <div>
                <label className="block text-slate-300/80 text-sm font-medium mb-2">Email *</label>
                <input
                  name="email"
                  type="email"
                  value={formValues.email}
                  onChange={(event) => setFormValues((prev) => ({ ...prev, email: event.target.value }))}
                  className="form-surface w-full px-4 py-3"
                  placeholder="tu@email.com"
                />
              </div>
              <div>
                <label className="block text-slate-300/80 text-sm font-medium mb-2">Ciudad</label>
                <input
                  name="city"
                  type="text"
                  value={formValues.city}
                  onChange={(event) => setFormValues((prev) => ({ ...prev, city: event.target.value }))}
                  className="form-surface w-full px-4 py-3"
                  placeholder="¿Desde dónde me visitas?"
                />
              </div>
        
              <div className="lg:col-span-2">
                <label className="block text-slate-300/80 text-sm font-medium mb-2">{copy.mensaje}</label>
                <textarea
                  name="message"
                  rows={5}
                  value={formValues.message}
                  onChange={(event) => setFormValues((prev) => ({ ...prev, message: event.target.value }))}
                  className="form-surface w-full px-4 py-3 resize-none"
                  placeholder={copy.mensajePlaceholder}
                ></textarea>
              </div>
              <div className="lg:col-span-2">
                <label className="block text-slate-300/80 text-sm font-medium mb-2">{copy.material}</label>
                <input
                  name="attachmentUrl"
                  type="url"
                  value={formValues.attachmentUrl}
                  onChange={(event) => setFormValues((prev) => ({ ...prev, attachmentUrl: event.target.value }))}
                  className="form-surface w-full px-4 py-3"
                  placeholder={copy.materialPlaceholder}
                />
              </div>
              <div className="min-h-[52px] lg:col-span-2">
                {status === 'error' ? (
                  <div className="rounded-lg border border-red-500/60 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                    {errorMessage}
                  </div>
                ) : null}

                {status === 'success' ? (
                  <div className="rounded-lg border border-emerald-500/60 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
                    {ultimoEnvioFuePropuesta ? COPY_FICHA.propuesta.exito : COPY_FICHA.mensaje.exito}
                  </div>
                ) : null}
              </div>
              <div className="mt-4 space-y-3 lg:col-span-2">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                  <Button
                    type="submit"
                    disabled={status === 'loading'}
                    className="contact-submit ge-chip-action ge-mobile-cta-width ge-chip-action--primary flex-1"
                  >
                    <Send size={20} />
                    {status === 'loading' ? 'Enviando…' : 'Enviar'}
                  </Button>

                </div>
     
                
              </div>
              
            </form>
            </div>
          </motion.div>

          {/* Aquí estaba el bloque "Prensa · Descargar dossier": retirado el 11
              sep 2026. El kit sigue en línea como archivo y se enlaza desde la
              despedida de la obra en esungatoencerrado.com. */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut", delay: 0.1 }}
            viewport={{ once: true }}
            className="glass-effect rounded-xl p-6 lg:flex lg:items-center lg:justify-between lg:gap-8"
          >
            <p className="text-slate-300/70 text-sm leading-relaxed font-light">
                Universo concebido, escrito, diseñado y desarrollado por{' '}
                <span className="font-semibold text-slate-100">Carlos A. Pérez H.</span>
                <br />
                Obra fundacional producida junto a{' '}
                <span className="font-semibold text-slate-100">Incendio Producciones</span>.
                <br />
                Con el apoyo de{' '}
                <span className="font-semibold text-slate-100">Isabel Ayuda para la Vida, A.C.</span>
                </p>
            <div className="mt-4 flex flex-wrap items-center gap-3 lg:mt-0 lg:shrink-0">
                <img
                  src="/assets/logoapp.webp"
                  alt="Logo #GatoEncerrado"
                  className="h-10 w-10 rounded-lg border border-white/10 bg-black/30 p-1"
                  width={40}
                  height={40}
                  loading="lazy"
                />
                <img
                  src="/assets/incendiologo.webp"
                  alt="Logo Incendio Producciones"
                  className="h-10 w-10 rounded-lg border border-white/10 bg-black/30 p-1"
                  width={40}
                  height={40}
                  loading="lazy"
                />
                <img
                  src="/assets/isabel_banner.png"
                  alt="Banner Isabel Ayuda para la Vida, A.C."
                  className="h-10 w-auto max-w-[140px] rounded-lg border border-white/10 bg-black/30 px-2 object-contain"
                  width={140}
                  height={40}
                  loading="lazy"
                />
              </div>
          </motion.div>
        </div>
      </div>
      {causeSiteOverlay}
    </section>
  );
};

export default Contact;
