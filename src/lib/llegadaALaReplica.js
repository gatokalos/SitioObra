// La altura a la que llega La Réplica (Carlos, 1 dic 2026: «cuando la usuaria
// llega por su cuenta encuentra la altura del título más arriba. Entonces yo
// necesito que cuando llega desde el pozo haya la misma consistencia»).
//
// La cabecera de La Réplica (ceja, título y descripción) queda siempre a la
// misma distancia del borde de arriba, se llegue por el menú, por el ancla o
// desde el fondo del pozo: la orilla que el sitio deja a las anclas
// (scroll-padding-top del html) más 3rem. El fondo del pozo dibuja su
// cabecera y su contenedor a esa misma altura, así que al pasar al sitio nada
// se mueve.

const CABECERA = '#provoca .provoca-stage-intro';

// La marca que deja el login en línea de La Réplica antes de salir a Google o
// Apple: al volver con sesión, la página regresa a La Réplica (App.jsx). Guarda
// la hora; vale quince minutos (1 dic 2026).
export const VOLVER_A_LA_REPLICA_KEY = 'gatoencerrado:volver-a-la-replica';

// La marca de quien tocó «Armar mi texto» sin sesión: al entrar, por correo o
// al volver de Google o Apple, «Tu texto» se abre solo. Guarda la hora; vale
// quince minutos (1 dic 2026, noche).
export const TU_TEXTO_TRAS_ENTRAR_KEY = 'gatoencerrado:tu-texto-tras-entrar';

export const llegadaDeLaReplica = () => {
  if (typeof window === 'undefined') return 128;
  const raiz = document.documentElement;
  const orilla = parseFloat(getComputedStyle(raiz).scrollPaddingTop) || 80;
  const rem = parseFloat(getComputedStyle(raiz).fontSize) || 16;
  return Math.round(orilla + 3 * rem);
};

// Lleva la página hasta que la cabecera quede a su altura. Devuelve false si
// La Réplica todavía no está montada.
export const irALaReplica = ({ suave = true } = {}) => {
  if (typeof document === 'undefined') return false;
  const cabecera = document.querySelector(CABECERA);
  if (!cabecera) return false;
  const delta = cabecera.getBoundingClientRect().top - llegadaDeLaReplica();
  if (Math.abs(delta) < 1) return true;
  window.scrollTo({ top: window.scrollY + delta, behavior: suave ? 'smooth' : 'instant' });
  return true;
};

// ¿Ya está a su altura? (tolerancia en píxeles)
export const laReplicaEstaASuAltura = (tolerancia = 2) => {
  const cabecera = typeof document !== 'undefined' ? document.querySelector(CABECERA) : null;
  if (!cabecera) return false;
  return Math.abs(cabecera.getBoundingClientRect().top - llegadaDeLaReplica()) <= tolerancia;
};
