// Cuánto falta para que vuelva la pregunta, dicho con palabras. La fecha la
// manda el servidor (D-35: el plazo vive en una sola fuente); aquí solo se
// cuenta. La usan el recuadro del método en la ficha y el bloque verde de la
// espera en el cuaderno, que la muestra desde el principio en lugar de
// «Cuando vuelva la pregunta te escribo…» (Carlos, 2 dic 2026: «el mensaje se
// repite en el recuadro»).
export const cuentaDelRegreso = (iso, ahora = Date.now()) => {
  if (!iso) return null;
  const t = new Date(iso).getTime() - ahora;
  if (Number.isNaN(t)) return null;
  if (t <= 0) return 'Tu pregunta ya volvió.';
  const dias = Math.floor(t / 864e5);
  const horas = Math.floor((t % 864e5) / 36e5);
  const enDias = `${dias} ${dias === 1 ? 'día' : 'días'}`;
  const enHoras = `${horas} ${horas === 1 ? 'hora' : 'horas'}`;
  if (dias === 0 && horas === 0) return 'Tu pregunta vuelve en menos de una hora.';
  if (dias === 0) return `Tu pregunta vuelve en ${enHoras}.`;
  if (horas === 0) return `Tu pregunta vuelve en ${enDias}.`;
  return `Tu pregunta vuelve en ${enDias} y ${enHoras}.`;
};
