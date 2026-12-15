import { CATALOG, readResonanceProgress } from '@/lib/bitacoraShared';

// Otra forma sin cuenta (D-10, nota del 15 dic 2026: «la segunda forma vuelve a
// pedir la cuenta»). Sin cuenta se recorre una forma a la vez: la que ya
// empezaste sigue, y una nueva se abre cuando la anterior terminó su regreso
// (Carlos: «si no quieres, espérate 3 días»). Con cuenta, todas. Mirar sigue
// libre: esta regla solo frena el empezar a escribir otra forma.
//
// Es la única fuente de la regla. La leen las puertas que empiezan una forma
// —el reverso de la tarjeta en el carrusel y el recuadro de la ficha— y, como
// último seguro, enviarPrimeraIntuicion (ResonanceModal.jsx).

const momento = (valor) => (typeof valor === 'number' ? valor : Date.parse(valor) || 0);

// La forma empezada que todavía no termina su regreso; si hay varias (quien
// empezó más de una antes de esta regla), la más reciente. `salvo` deja fuera
// la forma por la que se pregunta.
export const formaSinTerminar = (salvo = null) => {
  const sinTerminar = CATALOG
    .filter((forma) => forma.key !== salvo)
    .map((forma) => ({ forma, progreso: readResonanceProgress(forma.key) }))
    .filter(({ progreso }) => progreso.l1Done && !progreso.bitacoraDone);
  if (!sinTerminar.length) return null;
  sinTerminar.sort((a, b) => momento(b.progreso.record.l1) - momento(a.progreso.record.l1));
  return sinTerminar[0].forma;
};

// ¿Empezar esta forma pide la cuenta? Nunca con cuenta ni en la forma ya
// empezada; sí cuando hay otra forma sin terminar su regreso.
export const pideCuentaParaEmpezar = (portal, { conCuenta = false } = {}) => {
  if (conCuenta || !portal) return false;
  if (readResonanceProgress(portal).l1Done) return false;
  return Boolean(formaSinTerminar(portal));
};

// El aviso, con el nombre de la forma que la persona tiene en curso (Carlos
// escogió el texto A, 15 dic 2026).
export const AVISO_DE_OTRA_FORMA = {
  titulo: 'Otra forma, con tu cuenta',
  frase: (formaEnCurso) =>
    `Con ella, todas las que quieras. Sin cuenta, esta te espera cuando vuelvas a ${formaEnCurso ?? 'tu forma en curso'}, en tres días.`,
};
