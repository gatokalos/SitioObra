import { useMemo } from 'react';

// El manto estelar del cuaderno (vestíbulo sideral, 26 nov 2026): puntos fijos
// (la misma figura en cada visita) que titilan. Vive en su propio archivo
// desde el 3 dic 2026, para que el cuaderno del teléfono use el mismo manto
// que el de escritorio (Carlos: «Para que sea igual el fondo del escritorio a
// el del móvil. Cuando se abre el cuaderno»).
const ESTRELLAS = Array.from({ length: 140 }, (_, i) => ({
  id: i,
  left: ((i * 61 + 17) % 997) / 9.97,
  top: ((i * 89 + 31) % 991) / 9.91,
  size: i % 7 === 0 ? 2 : i % 3 === 0 ? 1.5 : 1,
  opacity: 0.25 + ((i * 13) % 7) * 0.1,
  delay: ((i * 37) % 50) / 10,
  duration: 3 + ((i * 17) % 40) / 10,
}));

export function MantoEstelar() {
  const estrellas = useMemo(() => ESTRELLAS, []);
  return (
    <div aria-hidden="true" className="vestibulo-sideral__manto">
      {estrellas.map((s) => (
        <span
          key={s.id}
          className="vestibulo-sideral__estrella"
          style={{
            left: `${s.left}%`,
            top: `${s.top}%`,
            width: s.size,
            height: s.size,
            '--star-opacity': s.opacity,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.duration}s`,
          }}
        />
      ))}
    </div>
  );
}

export default MantoEstelar;
