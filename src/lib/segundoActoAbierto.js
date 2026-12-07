// D-81 (Carlos, 6 dic 2026): el Segundo acto se abre sin el Primer acto, con
// dos condiciones «sin las cuales no se publica»: guardar con cada escritura
// previa lo que la persona traía del Primer acto, y que nadie escriba sin
// aviso. Mientras esas dos no estén construidas, la apertura vive solo en
// desarrollo: en el sitio publicado sigue la regla del 30 de noviembre (el
// Segundo acto se abre con el Primer acto). Cuando estén, esta línea pasa a
// `true` y se publica.
export const SEGUNDO_ACTO_SIN_PRIMER_ACTO = Boolean(import.meta.env.DEV);
