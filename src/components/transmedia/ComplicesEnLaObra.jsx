import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

// Los cómplices dentro de la obra de origen (Carlos, 3 dic 2026, maqueta
// «Quirón · perfiles en la ficha»; «la zona de cómplices parece huérfana»).
// Solo en escritorio. La tarjeta de la obra no es la misma en las nueve fichas,
// así que esto entra por un portal en su caja, como el video del autor: el pie
// «Cómplices de la obra» al final de la caja y, al tocar un retrato, el perfil
// sobre la imagen de la obra, sin fondo propio: se apaga solo el texto de la
// obra y en el círculo de la estrella queda la flecha para volver (Carlos, 3
// dic 2026: «no le pongas un copy […] yo quiero que sea sin fondo, que las
// letras se vean sobre lo que hay»).
// En el teléfono (Carlos, 3 dic 2026): el video no se estira; los cómplices van
// en una zona negra pegada debajo, donde termina su degradado (un remate lo
// lleva a negro para que no se note la costura), y la pleca de las voces de La
// Réplica los separa del verso fundacional. El perfil entra sobre el video,
// como en escritorio.
// En El objeto el texto de la obra no va sobre la imagen sino debajo, en la
// misma tarjeta oscura: ahí los cómplices entran al final de la tarjeta, sobre
// su mismo fondo (`dentroDeLaTarjeta`), sin remate ni pleca, porque el verso va
// en otra tarjeta.
const NUESTROS = '[data-complices-en-la-obra],[data-perfil-en-la-obra],[data-librito-en-la-obra],.remate-del-degradado';

// El retrato; si la foto no carga, las iniciales en el mismo círculo.
function Retrato({ foto, nombre, className }) {
  const [fallo, setFallo] = useState(false);
  const iniciales = (nombre ?? '').split(/[\s,]+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  return (
    <span className={className}>
      {foto && !fallo
        ? <img src={foto} alt={`Retrato de ${nombre}`} loading="lazy" onError={() => setFallo(true)} />
        : <span className="retrato-con-iniciales font-display" role="img" aria-label={`Retrato de ${nombre}`}>{iniciales}</span>}
    </span>
  );
}

export default function ComplicesEnLaObra({ complices = [], caja, tituloDeLaObra = null, enElTelefono = false, dentroDeLaTarjeta = false }) {
  const [elegidoId, setElegidoId] = useState(null);
  // El título de la obra, si no viene: el que sigue a la ceja «Obra de origen».
  const [tituloLeido, setTituloLeido] = useState(null);
  useLayoutEffect(() => {
    if (!caja || tituloDeLaObra) return;
    const ceja = [...caja.querySelectorAll('p')].find((e) => e.textContent.trim() === 'Obra de origen');
    setTituloLeido(ceja?.nextElementSibling?.textContent?.trim() || null);
  }, [caja, tituloDeLaObra]);
  const titulo = tituloDeLaObra ?? tituloLeido;
  // En el teléfono el pie no está dentro de la caja: el perfil no le deja lugar,
  // y el texto de la obra queda por encima del remate.
  useLayoutEffect(() => {
    if (!caja || !enElTelefono || dentroDeLaTarjeta) return undefined;
    caja.setAttribute('data-con-remate', '');
    return () => caja.removeAttribute('data-con-remate');
  }, [caja, enElTelefono, dentroDeLaTarjeta]);
  const pieRef = useRef(null);
  const lista = complices.map((c, i) => ({ ...c, _id: c.id ?? `complice-${i}`, _foto: c.image || null }));
  const elegido = lista.find((c) => c._id === elegidoId) ?? null;

  // El perfil se acomoda contra la caja de la obra: si esa variante no la
  // posiciona, se le pone posición relativa mientras están los cómplices.
  useLayoutEffect(() => {
    if (!caja) return undefined;
    const antes = caja.style.position;
    if (window.getComputedStyle(caja).position === 'static') caja.style.position = 'relative';
    return () => { caja.style.position = antes; };
  }, [caja]);

  // Lo que es texto de la obra (no su imagen ni sus velos) lleva una marca, y
  // con un perfil abierto se apaga. Las nueve cajas no se arman igual: donde un
  // bloque trae imagen y texto juntos, se busca un nivel más adentro.
  useLayoutEffect(() => {
    if (!caja) return undefined;
    const marcados = [];
    const marcar = (nodo, nivel = 0) => {
      [...nodo.children].forEach((hijo) => {
        if (hijo.matches(NUESTROS)) return;
        const conImagen = hijo.matches('img,video') || Boolean(hijo.querySelector('img,video'));
        const conTexto = (hijo.textContent ?? '').trim().length > 0;
        if (!conImagen && conTexto) { hijo.setAttribute('data-texto-de-la-obra', ''); marcados.push(hijo); } else if (conImagen && conTexto && nivel < 3) marcar(hijo, nivel + 1);
      });
    };
    marcar(caja);
    return () => marcados.forEach((m) => m.removeAttribute('data-texto-de-la-obra'));
  }, [caja]);

  // Con un perfil abierto, lo de la obra se apaga (index.css lee la marca).
  useEffect(() => {
    if (!caja) return undefined;
    if (elegido) caja.setAttribute('data-perfil-abierto', '');
    else caja.removeAttribute('data-perfil-abierto');
    return () => caja.removeAttribute('data-perfil-abierto');
  }, [caja, elegido]);

  // El pie va pegado al fondo de la caja, y la caja le hace lugar abajo: en
  // las variantes de alto fijo la obra se recorre hacia arriba; en las de alto
  // libre, la caja crece. El perfil deja libre ese mismo alto.
  // Si la imagen de la obra va dentro de un envoltorio (La imagen), el lugar se
  // le hace a ese envoltorio, para que la imagen llegue hasta abajo.
  useLayoutEffect(() => {
    if (!caja || !pieRef.current || enElTelefono) return undefined;
    let objetivo = caja;
    for (let i = 0; i < 3; i += 1) {
      const hijos = [...objetivo.children].filter((h) => !h.matches(NUESTROS));
      const imagenSuelta = hijos.some((h) => h.matches('img,video') || (window.getComputedStyle(h).position === 'absolute' && h.querySelector('img,video')));
      if (imagenSuelta || hijos.length !== 1) break;
      [objetivo] = hijos;
    }
    const antes = objetivo.style.paddingBottom;
    const propio = Number.parseFloat(window.getComputedStyle(objetivo).paddingBottom) || 0;
    // El texto que va pegado al fondo de la imagen (La imagen, El sonido) no lo
    // mueve ese lugar: se sube lo que mide el pie, y queda sobre el mismo
    // degradado.
    const anclados = [...caja.querySelectorAll('[data-texto-de-la-obra]')].filter((t) => {
      if (window.getComputedStyle(t).position !== 'absolute' || !t.offsetParent) return false;
      return Math.abs(t.getBoundingClientRect().bottom - t.offsetParent.getBoundingClientRect().bottom) < 3;
    }).map((t) => ({ t, antes: t.style.bottom, propio: Number.parseFloat(window.getComputedStyle(t).bottom) || 0 }));
    const medir = () => {
      const alto = pieRef.current?.offsetHeight ?? 0;
      caja.style.setProperty('--alto-de-los-complices', `${alto}px`);
      objetivo.style.paddingBottom = `${propio + alto}px`;
      anclados.forEach((a) => { a.t.style.bottom = `${a.propio + alto}px`; });
    };
    medir();
    const vigia = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null;
    vigia?.observe(pieRef.current);
    return () => {
      vigia?.disconnect();
      caja.style.removeProperty('--alto-de-los-complices');
      objetivo.style.paddingBottom = antes;
      anclados.forEach((a) => { a.t.style.bottom = a.antes; });
    };
  }, [caja, enElTelefono]);

  useEffect(() => {
    if (!elegido) return undefined;
    const alTeclear = (e) => { if (e.key === 'Escape') setElegidoId(null); };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [elegido]);

  if (!lista.length) return null;
  // La ceja y el título de la obra van donde la obra los tiene: arriba, sobre
  // la imagen; en El objeto, debajo de ella, junto a la semblanza (sobre su
  // foto blanca no se leían).
  const encabezado = (
    <div className="perfil-en-la-obra__arriba">
      <p className="perfil-en-la-obra__ceja">Obra de origen</p>
      {titulo ? <p className="perfil-en-la-obra__obra font-display">{titulo}</p> : null}
    </div>
  );
  const perfil = elegido ? (
        <div className={`perfil-en-la-obra${enElTelefono ? ' perfil-en-la-obra--telefono' : ''}`} data-perfil-en-la-obra role="region" aria-label={`Perfil de ${elegido.name}`}>
          {dentroDeLaTarjeta ? null : encabezado}
          {/* El mismo círculo de la estrella, en su lugar, con la flecha. */}
          <button type="button" className="perfil-en-la-obra__volver" onClick={() => setElegidoId(null)} aria-label="Volver a la obra" title="Volver a la obra" data-volver-a-la-obra>
            <ArrowLeft size={16} aria-hidden="true" />
          </button>
          {/* Abajo, a la altura del texto de la obra, sobre su degradado. */}
          <div className="perfil-en-la-obra__abajo">
          {dentroDeLaTarjeta ? encabezado : null}
          <div className="perfil-en-la-obra__persona">
            <Retrato foto={elegido._foto} nombre={elegido.name} className="perfil-en-la-obra__retrato" />
            <div className="min-w-0">
              <p className="perfil-en-la-obra__nombre font-display">{elegido.name}</p>
              {elegido.role ? <p className="perfil-en-la-obra__oficio">{elegido.role}</p> : null}
            </div>
          </div>
          {elegido.bio ? <p className="perfil-en-la-obra__semblanza">{elegido.bio}</p> : null}
          </div>
        </div>
  ) : null;
  const pie = (
      <div
        ref={pieRef}
        className={enElTelefono ? `complices-del-telefono${dentroDeLaTarjeta ? ' complices-del-telefono--en-la-tarjeta' : ''}` : 'complices-en-la-obra'}
        data-complices-en-la-obra
      >
        <p className="complices-en-la-obra__rotulo">Cómplices de la obra</p>
        {/* Nunca dos veces la misma cara: la elegida sale de la fila y las
            demás se acomodan, como en el bloque de antes (Carlos, 3 dic 2026). */}
        <motion.div layout className="complices-en-la-obra__fila">
          <AnimatePresence initial={false}>
            {lista.filter((c) => c._id !== elegido?._id).map((c) => (
              <motion.button
                key={c._id}
                type="button"
                layout
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.96 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="complices-en-la-obra__persona"
                title={c.name}
                aria-label={`Ver a ${c.name}`}
                onClick={() => setElegidoId(c._id)}
              >
                <Retrato foto={c._foto} nombre={c.name} className="complices-en-la-obra__retrato" />
              </motion.button>
            ))}
          </AnimatePresence>
        </motion.div>
      </div>
  );
  if (enElTelefono) {
    return (
      <>
        {caja ? createPortal(<>{perfil}{dentroDeLaTarjeta ? null : <div className="remate-del-degradado" aria-hidden="true" />}</>, caja) : null}
        {pie}
        {dentroDeLaTarjeta ? null : <div className="pleca-de-las-voces" aria-hidden="true" />}
      </>
    );
  }
  return (
    <>
      {perfil}
      {pie}
    </>
  );
}
