import React from 'react';

// La cabecera de La Réplica: ceja, título y descripción. Es una sola pieza
// para el sitio y para el fondo del pozo (1 dic 2026), así las dos miden lo
// mismo y la cabecera aparece en el pozo exactamente donde queda en el sitio.
export default function CabeceraDeLaReplica({ className = '' }) {
  return (
    <header className={`provoca-stage-intro${className ? ` ${className}` : ''}`}>
      <p className="provoca-stage-eyebrow">
        ACTO FINAL
      </p>
      <h2
        className="provoca-act-title provoca-act-title--section"
        aria-label="La réplica"
      >
        {/* La É es la del alfabeto, no una tilde dibujada aparte: con la
            capa de texto del Hero (index.css), Safari y Chrome la trazan
            con el mismo contorno que las demás letras (12 nov 2026). */}
        <span aria-hidden="true">LA RÉPLICA</span>
      </h2>
      <p className="provoca-stage-description">
        Lo que traes también forma parte. Una emoción, una pregunta, algo que todavía no sabes nombrar.
        <span className="hidden lg:inline"><br /><em>Ahora te toca</em>.</span>
      </p>
    </header>
  );
}
