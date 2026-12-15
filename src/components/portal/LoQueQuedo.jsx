// El bloque de la forma recorrida en la Memoria (Carlos, 27 y 28 oct 2026): su
// nombre y la fila «Lo que falta · Contestarle a la obra». Sin categoría ni
// verso («Simplifiqué el bloque, quitando la ceja y los tres versos», 28 oct).
// Al abrirla, el gato propone la palabra de la obra dentro de la frase («Falta
// una palabra para decirlo. / Por lo que dijiste, quizá sea …, / o ….»): las
// dos palabras se tocan ahí mismo, la primera viene marcada, y un solo botón,
// «Pasar al acto final», lleva a la cabina, donde el gato cuenta en tres
// momentos lo que dejó, lo que volvió y adónde va. Nada se escoge allá. Lo que
// quedó se lee después de las preguntas del regreso (D-34), y lo dice el gato.
// «Retirar lo que escribí» vive en La Réplica (D-38), no aquí.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronDown, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ensureAnonId } from '@/lib/identity';
import { encenderAlAparecer } from '@/lib/pantallita';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { useMisReplicas, quitarMisReplicas, recordarFormasDeOrigen, formasDe } from '@/lib/misReplicas';
import { CATALOG } from '@/lib/bitacoraShared';
import { PALABRAS_DE_LA_OBRA, FUERA_DE_LA_LISTA } from '@/lib/provocaDraft';
import { PORTAL_EMBLEM_URL } from '@/lib/resonanceDramaturgy';

const OBRA_API_URL = (import.meta.env.VITE_OBRA_API_URL ?? 'https://api.gatoencerrado.ai').replace(/\/+$/, '');

const CONFIRMA_RETIRO_REPLICA = 'Se retira tu réplica del acto final. Lo que escribiste en tu recorrido se queda. No se puede deshacer.';

// En la vista previa DEV no hay registro de nadie: un ejemplo, marcado, para
// poder recorrer el beat completo.
const SESION_DE_EJEMPLO = {
  id: 'ejemplo',
  created_at: '2026-10-12T18:00:00Z',
  bitacora_completed_at: '2026-10-16T19:30:00Z',
  intuicion_question: '¿Qué cambia en ti cuando una experiencia personal se convierte en relato?',
  intuicion_answer: 'Esperaba encontrar algo que me explicara por qué me cuesta tanto quedarme en un lugar.',
  bitacora_p1_afirmativa: true,
  // En el sitio la primera respuesta del regreso es el botón, no palabras suyas.
  bitacora_p1_response: 'Sí, regresó algo',
  bitacora_p2_response: 'En el camión, de regreso del trabajo, cuando no estaba pensando en nada.',
  bitacora_p3_response: 'Que no es que no quepa en ningún lado; es que no me quedo el tiempo suficiente.',
};
const PROPUESTA_DE_EJEMPLO = {
  terminos: ['la desconexión', 'la búsqueda de sentido'],
  respuestas: {
    'la desconexión': 'Quizá lo que me provoca la desconexión es no quedarme el tiempo suficiente en ningún lado.',
    'la búsqueda de sentido': 'Quizá lo que me provoca la búsqueda de sentido es no quedarme el tiempo suficiente en ningún lado.',
  },
  borradorId: null,
};

// Lo que este navegador guardó del recorrido (la misma llave que usa
// ResonanceModal). En la vista previa DEV no hay servidor: lo que se escribió
// aquí es la única fuente, y el gato debe contar eso y no un ejemplo (Carlos,
// 28 oct 2026: «se quedó grabado el machote y no las que pongo en local»). En
// el sitio sirve para citar las preguntas segunda y tercera tal como se
// mostraron, que el servidor aún no guarda.
const registroLocal = (portal) => {
  try { return JSON.parse(localStorage.getItem(`gatoencerrado:resonance:${portal}`)) ?? {}; }
  catch { return {}; }
};
const sesionLocal = (portal) => {
  const r = registroLocal(portal);
  const aIso = (ms) => (typeof ms === 'number' && ms > 0 ? new Date(ms).toISOString() : null);
  const sesion = {
    id: 'local',
    miniverso_id: portal,
    created_at: aIso(r.l1) ?? aIso(r.l2_ts),
    intuicion_question: r.l1_question ?? null,
    intuicion_answer: r.l1_answer ?? null,
    bitacora_completed_at: r.bitacora_completed_at ?? null,
    bitacora_p1_afirmativa: typeof r.bitacora_p1_afirmativa === 'boolean' ? r.bitacora_p1_afirmativa : null,
    bitacora_p1_response: r.bitacora_p1_response ?? null,
    bitacora_p2_response: r.bitacora_p2_response ?? null,
    bitacora_p3_response: r.bitacora_p3_response ?? null,
    bitacora_p2_question: r.bitacora_p2_question ?? null,
    bitacora_p3_question: r.bitacora_p3_question ?? null,
  };
  const conPalabras = [sesion.intuicion_answer, sesion.bitacora_p1_response, sesion.bitacora_p2_response, sesion.bitacora_p3_response]
    .some((v) => typeof v === 'string' && v.trim());
  return conPalabras ? sesion : null;
};
// La propuesta del gato se guarda en este navegador: en el pozo la tarjeta
// llega abierta, y sin esto cada visita le pediría otra vez la propuesta al
// modelo y dejaría otro borrador en el servidor.
const guardarPropuestaLocal = (portal, propuesta) => {
  try {
    const llave = `gatoencerrado:resonance:${portal}`;
    const r = JSON.parse(localStorage.getItem(llave)) ?? {};
    if (propuesta) r.ultima_propuesta = propuesta; else delete r.ultima_propuesta;
    localStorage.setItem(llave, JSON.stringify(r));
  } catch { /* sin almacenamiento */ }
};
// La palabra que la persona eligió en la cabina, un nombre a la vez (Carlos,
// 27 nov 2026). Con ella, el fondo del pozo ya no pide nada: «Memoria» con su
// palomita y el botón al acto final.
export const guardarPalabraElegida = (portal, termino) => {
  try {
    const llave = `gatoencerrado:resonance:${portal}`;
    const r = JSON.parse(localStorage.getItem(llave)) ?? {};
    if (termino) r.palabra_elegida = termino; else delete r.palabra_elegida;
    localStorage.setItem(llave, JSON.stringify(r));
  } catch { /* sin almacenamiento */ }
};
// La ficha de escena cumplida se enciende como pantallita al aparecer en el
// cuaderno del vestíbulo, como las demás cajas del cuaderno (Carlos, 9 dic
// 2026, noche: «hemos estado usando ya un estilo de pantallita. Y aquí tenemos
// restos de lo que era el vidrio esmerilado»). En el teléfono ya va dentro de
// la bandeja, que es la pantallita: ahí no se enciende dos veces.
function FichaQueEnciende({ children, ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    // En el cuaderno del vestíbulo y, desde el 10 dic 2026, en el panel del
    // cuaderno del teléfono: la misma pantallita en los dos.
    if (!el || !el.closest('.cuaderno-vestibulo__bloque, [data-panel-del-cuaderno]')) return undefined;
    return encenderAlAparecer(el);
  }, []);
  return <section ref={ref} {...props}>{children}</section>;
}

const palabraElegidaLocal = (portal) => {
  const t = registroLocal(portal).palabra_elegida;
  return t && (PALABRAS_DE_LA_OBRA.includes(t) || t === FUERA_DE_LA_LISTA) ? t : null;
};

// La propuesta del gato: la que ya guardó este navegador o, si no, la que lee
// el modelo del recorrido (POST /api/huella/ultima-pregunta). La usan la cabina
// (para proponer un nombre a la vez) y la Memoria. Si falla, sin palabras: la
// persona escoge entre todas.
export const pedirPropuestaDelGato = async ({ portal, anonId, isDevAuth }) => {
  if (isDevAuth) return PROPUESTA_DE_EJEMPLO;
  const guardada = registroLocal(portal).ultima_propuesta;
  if (Array.isArray(guardada?.terminos)) {
    const validos = guardada.terminos.filter((t) => PALABRAS_DE_LA_OBRA.includes(t));
    return { terminos: validos, respuestas: guardada.respuestas ?? {}, borradorId: guardada.borradorId ?? null };
  }
  try {
    const res = await fetch(`${OBRA_API_URL}/api/huella/ultima-pregunta`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ anon_id: anonId, miniverso_id: portal }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error();
    const terminos = Array.isArray(data.terminos) ? data.terminos.filter((t) => PALABRAS_DE_LA_OBRA.includes(t)) : [];
    const nueva = { terminos, respuestas: data.respuestas ?? {}, borradorId: data.borrador_id ?? null };
    guardarPropuestaLocal(portal, nueva);
    return nueva;
  } catch {
    return { terminos: [], respuestas: {}, borradorId: null };
  }
};

// Con varias formas en un mismo regreso (D-45, nota del 14 dic 2026: «un solo
// pozo y una sola réplica»), el gato escribe UN borrador con las palabras de
// todas, y la respuesta tentativa lleva la palabra que la persona eligió para la
// más reciente. Si falla, se queda la propuesta de la forma más reciente.
const pedirBorradorDelGrupo = async ({ formas, termino, anonId, isDevAuth }) => {
  const palabra = termino && termino !== FUERA_DE_LA_LISTA ? termino : null;
  if (isDevAuth) {
    // Ejemplo para la vista previa DEV, como PROPUESTA_DE_EJEMPLO.
    return palabra
      ? { terminos: [palabra], respuestas: { [palabra]: `Quizá lo que me provoca ${palabra} es que algo siguió moviéndose solo, sin que yo le diera permiso.` }, borradorId: null }
      : { terminos: [], respuestas: {}, borradorId: null };
  }
  try {
    const res = await fetch(`${OBRA_API_URL}/api/huella/ultima-pregunta`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ anon_id: anonId, miniverso_id: formas[formas.length - 1], formas, termino: palabra }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error();
    // Un servidor viejo no conoce `formas` y devuelve el borrador de una sola.
    if (!Array.isArray(data.formas) || data.formas.length < 2) return null;
    return { terminos: data.terminos ?? [], respuestas: data.respuestas ?? {}, borradorId: data.borrador_id ?? null, formas: data.formas };
  } catch {
    return null;
  }
};

// Qué tan grandes van las esferas del grupo, respecto a la de una sola: con dos
// y tres, las medidas de la maqueta; con más, las que caben en el teléfono.
const tamanoDelGrupo = (n) => (n <= 2 ? 0.86 : n === 3 ? 0.78 : Math.round((2.85 / (n * 0.95 + 0.05)) * 100) / 100);
const nombreDeLaForma = (k) => CATALOG.find((f) => f.key === k)?.form ?? null;
const enLista = (nombres) => {
  try { return new Intl.ListFormat('es', { type: 'conjunction' }).format(nombres); } catch { return nombres.join(' y '); }
};
// La palabra de cada forma del grupo, juntando las formas que comparten palabra:
// [{ palabra: 'la ira reprimida', formas: ['El riesgo', 'La pregunta'] }, …].
const nombresDelGrupo = (grupo) => {
  const lista = [];
  grupo.forEach((k) => {
    const palabra = palabraElegidaLocal(k);
    const forma = nombreDeLaForma(k);
    if (!palabra || palabra === FUERA_DE_LA_LISTA || !forma) return;
    const ya = lista.find((x) => x.palabra === palabra);
    if (ya) ya.formas.push(forma); else lista.push({ palabra, formas: [forma] });
  });
  return lista;
};

// Las preguntas que el servidor no guarda, desde este navegador si las tiene.
const conPreguntasLocales = (sesiones, portal) => {
  const r = registroLocal(portal);
  if (!r.bitacora_p2_question && !r.bitacora_p3_question) return sesiones;
  return sesiones.map((s) => (s.miniverso_id === portal
    ? {
      ...s,
      bitacora_p2_question: s.bitacora_p2_question ?? r.bitacora_p2_question ?? null,
      bitacora_p3_question: s.bitacora_p3_question ?? r.bitacora_p3_question ?? null,
    }
    : s));
};

const fechaCorta = (iso) => {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long' });
};

const sesionDeLaForma = (sessions = [], portal = null) => {
  const conTexto = sessions.filter((s) => (
    (!portal || s.miniverso_id === portal) && (s.intuicion_answer || s.bitacora_completed_at)
  ));
  return conTexto[conTexto.length - 1] ?? null;
};

// Lo que viaja a La Réplica si no hay propuesta: la última respuesta dada; si
// no la hay, la intuición. `campo` permite corregir o retirar lo guardado (D-38).
const ultimaPalabra = (sesion) => {
  if (!sesion) return null;
  const campos = [
    ['bitacora_p3_response', sesion.bitacora_p3_response],
    ['bitacora_p2_response', sesion.bitacora_p2_response],
    ['bitacora_p1_response', sesion.bitacora_p1_response],
    ['intuicion_answer', sesion.intuicion_answer],
  ];
  const elegido = campos.find(([, v]) => typeof v === 'string' && v.trim());
  if (!elegido) return null;
  return { campo: elegido[0], texto: elegido[1].trim() };
};

// Si la fila de este navegador no trae texto, lo que la cuenta trajo al
// registro local (Carlos, 13 dic 2026: en la app del iPhone, «Pasar al acto
// final» llegó apagado al fondo del pozo). La app no comparte almacenamiento
// con Safari: su anon_id es otro, y el regreso contestado ahí crea una fila
// nueva solo con el regreso. Con «Todavía no» esa fila no tiene ningún texto,
// y la intuición vive en la fila del otro navegador. El recorrido de la
// cuenta sí la trae al registro local. Sin `campo`: ese texto no es de esta
// fila y no se corrige desde aquí.
const palabraDelRegistro = (portal) => {
  const r = registroLocal(portal);
  const texto = [r.bitacora_p3_response, r.bitacora_p2_response, r.bitacora_p1_response, r.l1_answer]
    .find((v) => typeof v === 'string' && v.trim());
  return texto ? { campo: null, texto: texto.trim() } : null;
};

// Los momentos del gato, en plantilla: nada que no haya dicho la persona, y
// cada respuesta en su propio globo, precedida de lo que se le preguntó
// (Carlos, 28 oct 2026: «dos respuestas del usuario se junten en un solo
// globo… se pierde el sentido si el gato no le da contexto»). Las preguntas
// segunda y tercera del regreso las redacta el modelo; si este navegador las
// guardó, el gato las cita tal cual; si no, las dice en su voz, por su tema:
// dónde lo encontró, qué se movió. La primera respuesta del regreso es el botón
// «Sí, regresó algo» / «Todavía no», no palabras suyas: el gato lo cuenta, no
// lo cita. Y si el regreso acaba de terminar en esta misma visita (`recien`),
// lo que volvió no se repite: se acaba de decir (Carlos, 28 oct 2026).
const ETIQUETA_SI = /^s[ií][.,]?\s*regres[oó] algo\.?$/i;
const momentosDe = (sesion, termino, nombreForma = 'la obra', { recien = false } = {}) => {
  const entrada = fechaCorta(sesion.created_at);
  const regreso = fechaCorta(sesion.bitacora_completed_at);
  const limpio = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
  // Sus palabras van entre comillas; el punto final lo pone la frase del gato.
  const cita = (s) => `«${s.replace(/[.\s]+$/, '')}»`;
  const momentos = [];

  // Lo que dejaste: la pregunta que contestó antes de entrar, y su respuesta.
  const pregunta = limpio(sesion.intuicion_question);
  const intuicion = limpio(sesion.intuicion_answer);
  const antesDeEntrar = entrada ? `El ${entrada}, antes de entrar,` : 'Antes de entrar,';
  momentos.push({
    preludio: 'Lo que dejaste',
    texto: intuicion
      ? pregunta
        ? `${antesDeEntrar} te pregunté: ${cita(pregunta)}. Dijiste: ${cita(intuicion)}.`
        : `${antesDeEntrar} dejaste esto: ${cita(intuicion)}.`
      : `${antesDeEntrar} dejaste una intuición.`,
  });

  // Lo que volvió: la primera pregunta del regreso y, si hubo, las otras dos.
  const volviste = regreso ? `Volviste el ${regreso}.` : 'Volviste días después.';
  const preguntaP1 = `Te pregunté si algo de ${nombreForma} había regresado por su cuenta`;
  const p1 = limpio(sesion.bitacora_p1_response);
  const p2 = limpio(sesion.bitacora_p2_response);
  const p3 = limpio(sesion.bitacora_p3_response);
  const q2 = limpio(sesion.bitacora_p2_question);
  const q3 = limpio(sesion.bitacora_p3_question);
  if (recien) {
    // Se acaba de contestar en esta visita: no se vuelve a leer.
  } else if (sesion.bitacora_p1_afirmativa === false) {
    momentos.push({ preludio: 'Lo que volvió', texto: `${volviste} ${preguntaP1}, y dijiste que todavía no.` });
  } else if (sesion.bitacora_p1_afirmativa === true || p1 || p2 || p3) {
    momentos.push({
      preludio: 'Lo que volvió',
      texto: p1 && !ETIQUETA_SI.test(p1)
        ? `${volviste} ${preguntaP1}. Dijiste: ${cita(p1)}.`
        : `${volviste} ${preguntaP1}, y dijiste que sí.`,
    });
    if (p2) {
      momentos.push({
        preludio: 'Dónde te encontró',
        texto: q2
          ? `Te pregunté: ${cita(q2)}. Dijiste: ${cita(p2)}.`
          : `Te pregunté dónde te había encontrado. Dijiste: ${cita(p2)}.`,
      });
    }
    if (p3) {
      momentos.push({
        preludio: 'Lo que se movió',
        texto: q3
          ? `Te pregunté: ${cita(q3)}. Dijiste: ${cita(p3)}.`
          : `Te pregunté si ahora veías algo de otra manera. Dijiste: ${cita(p3)}.`,
      });
    }
  } else {
    momentos.push({ preludio: 'Lo que volvió', texto: volviste });
  }

  // Lo que sigue: la palabra, si la hay, y el acto final.
  const acabas = recien ? 'Lo que volvió me lo acabas de contar. ' : '';
  momentos.push({
    preludio: 'Lo que sigue',
    texto: termino
      ? `${acabas}Lo que te quedó quizá es ${termino}. Lo que sigue es el acto final: ahí le contestas a la obra con tus palabras. Te llevo.`
      : `${acabas}Lo que sigue es el acto final: ahí le contestas a la obra con tus palabras. Te llevo.`,
  });
  return momentos;
};

// `enElPozo` (Carlos, 14 nov 2026): en escritorio el bloque deja la columna de
// la constelación y va al panel derecho, sobre el gato del fondo del pozo, como
// una tarjeta de vidrio: las siete palabras de la obra a la vista y el botón
// dorado. De ahí se pasa directo al acto final, sin los globos del gato.
// `grupo` (D-45, nota del 14 dic 2026): al fondo del pozo, las formas que
// llegaron juntas al mismo regreso, de la más antigua a la más reciente, que es
// `portal`. Un solo pozo y una sola réplica para todas.
const LoQueQuedo = ({ portal, entry, chip = null, late = false, regresoRecien = false, enElPozo = false, gradiente = 'from-emerald-400 via-teal-500 to-cyan-500', onUltimaPregunta, onPedirPalabra, onGoToSite, onEmpezarOtraForma = null, variante = 'cuaderno', grupo = null }) => {
  const { isDevAuth, user } = useAuth();
  const misReplicas = useMisReplicas(user?.id ?? null);
  const anonId = useMemo(() => ensureAnonId(), []);
  const [sessions, setSessions] = useState(null);
  const [replicas, setReplicas] = useState([]);
  // la fila cerrada → el paso previo abierto
  const [abierto, setAbierto] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [propuesta, setPropuesta] = useState(null); // { terminos, respuestas, borradorId }
  const [termino, setTermino] = useState(null);
  // En el pozo las palabras que el gato no sugirió esperan plegadas.
  const [otrasAbiertas, setOtrasAbiertas] = useState(false);
  // Si la palabra ya se eligió en la cabina, el pozo no la vuelve a pedir.
  const [palabraElegida] = useState(() => palabraElegidaLocal(portal));
  // El candado (Carlos, 1 dic 2026): quien ya saltó a La Réplica desde esta
  // forma terminó con ella. «Necesita tener un punto de decir, ah, ya acabé»;
  // nada de volver a pedir la palabra ni de saltar otra vez. Se lee al
  // abrir: durante el telón la ficha no cambia.
  const [escenaCerrada] = useState(() => Boolean(registroLocal(portal).ultima_pregunta_abierta));
  // La pista «Toca otra esfera…» se apaga tras el primer toque a otra esfera
  // (CuadernoHolografico la marca); su lugar queda libre, sin brincar.
  const [yaTocoOtraEsfera, setYaTocoOtraEsfera] = useState(() => {
    try { return window.localStorage.getItem('gatoencerrado:esferas-tocadas') === '1'; } catch { return false; }
  });
  useEffect(() => {
    const alTocar = () => setYaTocoOtraEsfera(true);
    window.addEventListener('gatoencerrado:esferas-tocadas', alTocar);
    return () => window.removeEventListener('gatoencerrado:esferas-tocadas', alTocar);
  }, []);

  const fetchHuella = useCallback(async () => {
    if (isDevAuth) {
      // Lo que se escribió en este navegador; el ejemplo sólo si no hay nada.
      setSessions([sesionLocal(portal) ?? { ...SESION_DE_EJEMPLO, miniverso_id: portal }]);
      return;
    }
    try {
      const response = await fetch(`${OBRA_API_URL}/api/huella?anon_id=${encodeURIComponent(anonId)}`);
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error();
      setSessions(conPreguntasLocales(data.sesiones ?? [], portal));
    } catch {
      setSessions([]);
    }
  }, [anonId, isDevAuth, portal]);

  const fetchReplicas = useCallback(async () => {
    if (isDevAuth) return;
    try {
      const response = await fetch(`${OBRA_API_URL}/api/replica?anon_id=${encodeURIComponent(anonId)}`);
      const data = await response.json();
      if (response.ok && data.ok) setReplicas(data.replicas ?? []);
    } catch {}
  }, [anonId, isDevAuth]);

  useEffect(() => { void fetchHuella(); }, [fetchHuella]);
  useEffect(() => { void fetchReplicas(); }, [fetchReplicas]);

  const sesion = useMemo(() => sesionDeLaForma(sessions ?? [], portal), [sessions, portal]);
  const palabra = useMemo(() => ultimaPalabra(sesion) ?? (sesion ? palabraDelRegistro(portal) : null), [sesion, portal]);
  // La réplica que cuenta aquí es la de esta forma, no cualquiera del navegador
  // (1 dic 2026, noche). Con La Réplica abierta para todos, alguien puede dejar
  // la suya por el camino corto (D-45) antes o durante su forma; si el pozo la
  // contara, al volver no habría «Pasar al acto final» ni borrador, y se perdería el
  // camino largo, que es el dato de D-45. Carlos preguntó por ese caso el 1 dic.
  // Una réplica de varias formas cuenta para todas ellas (14 dic 2026).
  const replicaPublicada = misReplicas.some((r) => formasDe(r).includes(portal));
  const grupoDelPozo = variante === 'pozo' && Array.isArray(grupo) && grupo.length > 1 && grupo[grupo.length - 1] === portal
    ? grupo
    : null;
  const [borradorDelGrupo, setBorradorDelGrupo] = useState(null);
  const [cargandoGrupo, setCargandoGrupo] = useState(false);
  const grupoPedido = useRef(false);
  useEffect(() => {
    if (!enElPozo || !grupoDelPozo || !sesion || replicaPublicada || !palabraElegida || grupoPedido.current) return;
    grupoPedido.current = true;
    setCargandoGrupo(true);
    void pedirBorradorDelGrupo({ formas: grupoDelPozo, termino: palabraElegida, anonId, isDevAuth })
      .then((b) => setBorradorDelGrupo(b))
      .finally(() => setCargandoGrupo(false));
  }, [enElPozo, grupoDelPozo, sesion, replicaPublicada, palabraElegida, anonId, isDevAuth]);

  // Al abrir la fila, el gato lee el recorrido y propone una o dos palabras
  // (POST /api/huella/ultima-pregunta). Si falla, la frase no propone ninguna y
  // la palabra se pone en el acto final.
  const cargarPropuesta = async () => {
    if (propuesta || cargando) return;
    setCargando(true);
    const nueva = await pedirPropuestaDelGato({ portal, anonId, isDevAuth });
    setPropuesta(nueva);
    setTermino(palabraElegidaLocal(portal) ?? nueva.terminos[0] ?? null);
    setCargando(false);
  };

  const alternar = () => {
    const siguiente = !abierto;
    setAbierto(siguiente);
    if (siguiente) void cargarPropuesta();
  };

  // Si el regreso acaba de terminar en esta visita, la fila se abre sola: lo
  // que sigue está a un paso y no hay nada que volver a leer (28 oct 2026).
  const abiertoSolo = useRef(false);
  useEffect(() => {
    if (!regresoRecien || abiertoSolo.current || !sesion || replicaPublicada) return;
    abiertoSolo.current = true;
    setAbierto(true);
    void cargarPropuesta();
  }, [regresoRecien, sesion, replicaPublicada]); // eslint-disable-line react-hooks/exhaustive-deps

  // En el pozo no hay fila que abrir: la tarjeta llega con las palabras a la
  // vista (Carlos, 14 nov 2026: el acordeón «tiene la mecánica barata del
  // bloque morado y necesitamos algo más rico de este lado»).
  useEffect(() => {
    if (!enElPozo || !sesion || replicaPublicada) return;
    setAbierto(true);
    void cargarPropuesta();
  }, [enElPozo, sesion, replicaPublicada]); // eslint-disable-line react-hooks/exhaustive-deps

  // Lo que viaja al acto final con una palabra dada.
  // Con un grupo, la respuesta del borrador de todas si trae la palabra; si no,
  // la de la forma más reciente, con su borrador.
  const delGrupo = (t) => (grupoDelPozo && borradorDelGrupo?.respuestas?.[t] ? borradorDelGrupo : null);
  const cargaCon = (t) => ({
    // La forma va con la carga: en el cuaderno la ficha puede ser de otra
    // forma cumplida, no la de la cabina (1 dic 2026).
    portal,
    ...(grupoDelPozo ? { formas: grupoDelPozo } : {}),
    anonId,
    sessionId: sesion.id,
    campo: palabra.campo,
    original: palabra.texto,
    texto: palabra.texto,
    termino: t,
    respuestas: delGrupo(t)?.respuestas ?? propuesta?.respuestas ?? {},
    borradorId: delGrupo(t) ? (delGrupo(t).borradorId ?? null) : (propuesta?.borradorId ?? null),
    momentos: momentosDe(sesion, t === FUERA_DE_LA_LISTA ? null : t, entry?.form ?? entry?.name ?? 'la obra', { recien: regresoRecien }),
  });
  // Sin ningún texto que llevar (ni en el servidor ni en la cuenta), el botón
  // igual lleva al acto final, sin borrador: un botón apagado en el fondo del
  // pozo deja a la persona sin salida (Carlos, 13 dic 2026).
  // Sin borrador, La Réplica igual debe saber de qué forma viene quien baja
  // del pozo (D-45, nota del 14 dic 2026): cada réplica guarda de dónde viene.
  const irAlActoFinalSinBorrador = () => {
    recordarFormasDeOrigen(grupoDelPozo ?? [portal]);
    onGoToSite?.('#provoca');
  };
  const pasarAlActoFinal = () => {
    if (!sesion || !palabra) { irAlActoFinalSinBorrador(); return; }
    onUltimaPregunta?.(cargaCon(termino));
  };
  // Sin palabra elegida (cerró la cabina a media elección, o contestó antes del
  // 27 nov 2026): el gato la pregunta en su cabina, un nombre a la vez, y de
  // ahí baja el telón al acto final. Es el mismo paso de todos, no uno nuevo.
  const pedirPalabra = () => {
    if (!propuesta) return;
    if (!sesion || !palabra) { irAlActoFinalSinBorrador(); return; }
    // La forma va con la petición: en el cuaderno la ficha puede ser la de
    // otra forma cumplida, no la de la cabina (1 dic 2026).
    onPedirPalabra?.({ propuesta, armarCarga: cargaCon, portal });
  };

  // Retira la réplica de este pozo, no todas las del navegador (Carlos, 14 dic
  // 2026). Sin ids no se manda nada: el servidor, sin ids, retira todas.
  const retirarReplica = async () => {
    const ids = [...new Set(misReplicas
      .filter((r) => formasDe(r).includes(portal))
      .map((r) => Number(r.perspectiveId))
      .filter((n) => Number.isInteger(n) && n > 0))];
    if (!ids.length) { await fetchReplicas(); return; }
    if (typeof window !== 'undefined' && !window.confirm(CONFIRMA_RETIRO_REPLICA)) return;
    try {
      const response = await fetch(`${OBRA_API_URL}/api/replica`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ anonId, anon_id: anonId, ids }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error();
      const retiradas = Array.isArray(data.ids) ? data.ids.map(Number) : [];
      setReplicas((antes) => antes.filter((r) => !retiradas.includes(Number(r.id))));
      quitarMisReplicas(retiradas);
      // Retirar la réplica no cambia lo que el gato leyó (Carlos, 28 nov 2026):
      // al retirarla le salió otra propuesta con otros nombres. La propuesta se
      // queda; solo la palabra vuelve a elegirse, entre los mismos nombres.
      // Con un grupo, las palabras se quedan: se eligieron forma por forma en la
      // cabina, y el pozo no sabe volver a pedirlas juntas (14 dic 2026).
      if (!grupoDelPozo) guardarPalabraElegida(portal, null);
    } catch {
      await fetchReplicas();
    }
  };

  const cargandoSesion = sessions === null;
  const terminos = propuesta?.terminos ?? [];

  // La palabra se toca dentro de la frase: sin chips (Carlos, 28 oct 2026).
  const palabraEnFrase = (p) => (
    <button type="button" aria-pressed={termino === p} onClick={() => setTermino(p)} className="palabra-en-frase">
      {p}
    </button>
  );

  // En el pozo hay sitio para todas las palabras de la obra (Carlos, 14 nov
  // 2026: «poner todos los chips de las emociones del universo, no nada más
  // las dos que sugiere… las dos que sugiere y después las otras de abajo»).
  // Al final, «otra»: la salida para quien no se reconoce en ninguna (15 nov
  // 2026). Va detrás del pliegue, después de las de la obra, para que no sea la
  // salida cómoda.
  const otrasPalabras = [...PALABRAS_DE_LA_OBRA.filter((p) => !terminos.includes(p)), FUERA_DE_LA_LISTA];
  const chipDePalabra = (p, sugerida = false) => (
    <button
      key={p}
      type="button"
      aria-pressed={termino === p}
      onClick={() => setTermino(p)}
      data-fuera-de-la-lista={p === FUERA_DE_LA_LISTA ? '' : undefined}
      className={`palabra-del-pozo${sugerida ? ' palabra-del-pozo--sugerida' : ''}${p === FUERA_DE_LA_LISTA ? ' palabra-del-pozo--otra' : ''}`}
    >
      {p}
    </button>
  );

  // La tarjeta del pozo (escritorio). Sin el nombre de la forma, que se queda a
  // la izquierda, y sin acordeón de entrada. Segunda vuelta (Carlos, 14 nov
  // 2026: «no se ve prominente lo que tiene que hacer… que sean más prominentes
  // las dos opciones, que se sepa que tiene que escoger… poner el icono de
  // memoria arriba para que se entienda que ya es la última. Y que haga un
  // guiño al tablero»): arriba, el nodo de Memoria de la línea; lo que falta,
  // como título; las dos palabras del gato como una elección a la vista; las
  // otras cinco, plegadas; y la salida dorada, que dice lo que se va a hacer.
  if (enElPozo) {
    const opcionDelPozo = (p) => (
      <button
        key={p}
        type="button"
        role="radio"
        aria-checked={termino === p}
        onClick={() => setTermino(p)}
        className="opcion-del-pozo"
      >
        <span className="opcion-del-pozo__marca" aria-hidden="true" />
        <span className="opcion-del-pozo__palabra">{p}</span>
      </button>
    );
    const eligioOtra = Boolean(termino) && !terminos.includes(termino);
    const nodoDeMemoria = (
      <span className="tarjeta-del-pozo__nodo" aria-hidden="true">
        <span className={`tarjeta-del-pozo__nodo-halo bg-gradient-to-br ${gradiente}`} />
        <span className={`tarjeta-del-pozo__nodo-disco bg-gradient-to-br ${gradiente}`}>
          {/* Memoria lleva corazón (Carlos, 2 dic 2026: «memoria como recordar, volver al corazón»; el librito ya es de La escritura y del camerino). */}
          <Heart size={18} className="text-white drop-shadow-sm" />
        </span>
      </span>
    );
    // Al fondo del pozo, la quinta ficha de la caída (Carlos, 1 dic 2026,
    // maqueta «El fondo del pozo», aprobada con sus dos ajustes): la misma
    // piel verde y el mismo lugar que las cuatro que caen, que es el del
    // bloque del cuaderno (28 nov). Lleva la esfera de la forma cumplida
    // mordiendo la ficha por el centro, la palabra que se eligió con el gato
    // («Lo que aquí dijiste, todavía no tiene nombre», 14 nov, ya lo tiene) y
    // las dos salidas: «Pasar al acto final», también verde porque la ficha se va
    // con el telón, y «Empezar otra forma», que abre el cuaderno alrededor de
    // la ficha. En el cuaderno la ficha se queda sin esfera (la esfera está en
    // la constelación) y, en vez del enlace, la pista de las esferas. Si aún
    // no hay palabra, el botón lleva al gato, que la pide, también desde el
    // cuaderno: ahí la tarjeta que volvía a pedir la palabra «es vieja, ya
    // escogió, ya se escribió… debería de dar la tranquilidad de que la
    // escena ya forma parte de su obra» (Carlos, 1 dic 2026). Mientras se lee
    // lo que dejó, la misma ficha con el botón apagado, no la tarjeta vieja.
    // En el cuaderno, también después de la réplica de su forma: la ficha
    // verde con «Ya forma parte de tu obra», en lugar de la tarjeta vieja «Tu
    // réplica · Ya está en el acto final» (Carlos, 2 dic 2026: las
    // discrepancias del cuaderno con lo que se había hecho, «son evidentes»).
    const fichaVerdeTrasLaReplica = variante === 'cuaderno' && replicaPublicada;
    // Tras la réplica, la ficha verde aunque este navegador no encuentre el
    // regreso de la forma (lo busca por su anon_id, y el regreso pudo hacerse
    // en otro navegador de la misma cuenta). Antes caía a la tarjeta vieja
    // «Tu réplica · Ya está en el acto final» (Carlos, 9 dic 2026, noche: «se
    // ve incompleto. Debería de reflejar lo mismo que la escritura, que
    // también ya llegó a su fin»). La palabra viaja con el marcador.
    if (fichaVerdeTrasLaReplica || (!replicaPublicada && (sesion || cargandoSesion) && (palabraElegida || onPedirPalabra))) {
      const enElPozoMismo = variante === 'pozo';
      const forma = entry?.form ?? entry?.name ?? '';
      const conNombre = Boolean(palabraElegida) && palabraElegida !== FUERA_DE_LA_LISTA;
      // Con un grupo (Carlos, 14 dic 2026, maqueta «El pozo de varias formas»):
      // las esferas en fila, de la más antigua a la más reciente, la más reciente
      // al frente; «Escenas cumplidas»; y una sola frase con la palabra que eligió
      // en cada forma, en el orden en que el gato las preguntó. Textos de Claude,
      // por revisar.
      const conGrupo = enElPozoMismo && Boolean(grupoDelPozo);
      const nombres = conGrupo ? nombresDelGrupo(grupoDelPozo) : [];
      const ningunoCabe = conGrupo && !nombres.length && grupoDelPozo.every((k) => palabraElegidaLocal(k) === FUERA_DE_LA_LISTA);
      // En el cuaderno, «Ya forma parte de tu obra» solo con la réplica de esta
      // forma. Quien saltó a La Réplica y no la dejó encuentra, en el lugar de
      // la pista, cómo volver a dejarla (Carlos, 2 dic 2026: el candado del 1
      // dic la daba por terminada aunque no la hubiera dejado).
      const sinReplicaTrasElSalto = variante === 'cuaderno' && escenaCerrada && !replicaPublicada;
      return (
        <FichaQueEnciende
          className={`quinta-ficha quinta-ficha--${variante}${conGrupo ? ' quinta-ficha--grupo' : ''}`}
          style={conGrupo ? { '--tamano-grupo': tamanoDelGrupo(grupoDelPozo.length) } : undefined}
          data-bloque-en-el-pozo={portal}
          data-quinta-ficha
        >
          {conGrupo ? (
            <span className="quinta-ficha__esferas" data-formas={grupoDelPozo.length} aria-hidden="true">
              {grupoDelPozo.map((k, i) => (
                <span key={k} className="quinta-ficha__esfera" style={{ zIndex: i + 1 }}>
                  {PORTAL_EMBLEM_URL[k] ? <img src={PORTAL_EMBLEM_URL[k]} alt="" decoding="async" /> : null}
                  <span className="palomita-de-escena"><Check strokeWidth={3.2} /></span>
                </span>
              ))}
            </span>
          ) : enElPozoMismo ? (
            <span className="quinta-ficha__esfera" aria-hidden="true">
              {PORTAL_EMBLEM_URL[portal] ? <img src={PORTAL_EMBLEM_URL[portal]} alt="" decoding="async" /> : null}
              <span className="palomita-de-escena"><Check strokeWidth={3.2} /></span>
            </span>
          ) : null}
          {/* Textos de Claude, aprobados por Carlos el 1 dic 2026: la ceja y
              «ya tiene nombre» (variación de la línea que eligió el 14 nov). */}
          <p className="quinta-ficha__ceja">{conGrupo ? 'Escenas cumplidas' : `Escena cumplida${forma ? ` · ${forma}` : ''}`}</p>
          {conGrupo ? (
            nombres.length ? (
              <>
                <p className="quinta-ficha__titulo"><span className="block">Lo que dijiste</span><span className="block">{nombres.length === 1 ? 'ya tiene nombre:' : 'ya tiene nombres:'}</span></p>
                <p className="quinta-ficha__nombres">
                  {nombres.map((n, i) => {
                    const ultimo = i === nombres.length - 1;
                    return (
                      <span key={n.palabra} className="block">
                        {ultimo && i > 0 ? 'y ' : ''}<em className={n.palabra.length > 24 ? 'quinta-ficha__nombre-largo' : undefined}>«{n.palabra}»</em> en {enLista(n.formas.map((f, j) => (j === 0 ? f : `en ${f}`)))}{ultimo ? '.' : i === nombres.length - 2 ? '' : ','}
                      </span>
                    );
                  })}
                </p>
              </>
            ) : (
              <p className="quinta-ficha__titulo quinta-ficha__titulo--solo"><span className="block">{ningunoCabe ? 'Lo que dijiste' : 'Lo que dijiste,'}</span><span className="block">{ningunoCabe ? 'no cabe en un nombre.' : 'todavía no tiene nombre.'}</span></p>
            )
          ) : conNombre ? (
            <>
              <p className="quinta-ficha__titulo"><span className="block">Lo que aquí dijiste</span><span className="block">ya tiene nombre:</span></p>
              <p className="quinta-ficha__palabra">«{palabraElegida}»</p>
            </>
          ) : palabraElegida === FUERA_DE_LA_LISTA ? (
            /* Quien eligió «otro» no dejó nada a medias: ninguno de los nombres
               le quedó, y no se le vuelve a pedir uno. Texto de Claude, la A de
               tres que eligió Carlos el 2 dic 2026. «Todavía no tiene nombre»
               se queda para quien cerró la cabina sin elegir. */
            <p className="quinta-ficha__titulo quinta-ficha__titulo--solo"><span className="block">Lo que aquí dijiste</span><span className="block">no cabe en un nombre.</span></p>
          ) : (
            <p className="quinta-ficha__titulo quinta-ficha__titulo--solo"><span className="block">Lo que aquí dijiste,</span><span className="block">todavía no tiene nombre.</span></p>
          )}
          {fichaVerdeTrasLaReplica || (escenaCerrada && variante !== 'cuaderno') ? (
            /* En lugar del botón, la frase de la vitrina cumplida (28 nov). */
            <p className="quinta-ficha__cierre" data-escena-cerrada>
              <span className="quinta-ficha__cierre-marca" aria-hidden="true"><Check strokeWidth={3} /></span>
              Ya forma parte de tu obra.
            </p>
          ) : sinReplicaTrasElSalto ? null : (
            <Button
              type="button"
              variant="outline"
              onClick={palabraElegida ? pasarAlActoFinal : pedirPalabra}
              disabled={cargando || !propuesta || (conGrupo && cargandoGrupo)}
              className="ge-chip-action ge-mobile-cta-width quinta-ficha__ahora"
              data-ahora-te-toca
              data-salida-del-pozo={enElPozoMismo ? '' : undefined}
            >
              Pasar al acto final
            </Button>
          )}
          {/* El pie, con el enlace (pozo) y la pista (cuaderno) en el mismo
              lugar: las dos fichas miden lo mismo y, al pasar del pozo al
              cuaderno, el enlace se va, llega la pista y nada brinca. */}
          {/* Al fondo del pozo, sin «Empezar otra forma»: la única salida es
              «Pasar al acto final» (Carlos, 10 dic 2026: era lo que dejaba la
              réplica pendiente). */}
          {enElPozoMismo && !onEmpezarOtraForma ? null : (
          <div className="quinta-ficha__pie">
            <button
              type="button"
              onClick={enElPozoMismo && onEmpezarOtraForma ? onEmpezarOtraForma : undefined}
              className="pozo-memoria__otra pozo-memoria__otra--pequena quinta-ficha__otra"
              data-empezar-otra-forma={enElPozoMismo && onEmpezarOtraForma ? '' : undefined}
              aria-hidden={enElPozoMismo && onEmpezarOtraForma ? undefined : true}
              tabIndex={enElPozoMismo && onEmpezarOtraForma ? undefined : -1}
            >
              Empezar otra forma
            </button>
            {sinReplicaTrasElSalto ? (
              <button
                type="button"
                onClick={palabraElegida ? pasarAlActoFinal : pedirPalabra}
                disabled={cargando || !propuesta}
                className="pozo-memoria__otra pozo-memoria__otra--pequena quinta-ficha__dejar"
                data-dejar-mi-replica
              >
                Dejar mi réplica
              </button>
            ) : null}
            {/* Texto de Claude, aprobado por Carlos el 1 dic 2026 (de la pista de la espera). */}
            <p className={`bloque-espera__pista quinta-ficha__pista${(yaTocoOtraEsfera || sinReplicaTrasElSalto) && !enElPozoMismo ? ' quinta-ficha__pista--aprendida' : ''}`} data-pista-de-las-esferas={enElPozoMismo ? undefined : ''} aria-hidden={enElPozoMismo || yaTocoOtraEsfera || sinReplicaTrasElSalto ? true : undefined}>
              Toca otra esfera: cada una es otra forma de la obra.
            </p>
          </div>
          )}
        </FichaQueEnciende>
      );
    }
    return (
      <section className="bloque-forma bloque-forma--pozo tarjeta-del-pozo" data-bloque-en-el-pozo={portal}>
        {replicaPublicada ? (
          <>
            <header className="tarjeta-del-pozo__cabecera">
              {nodoDeMemoria}
              <span className="tarjeta-del-pozo__titulos">
                <span className="huella-puerta__eyebrow">Tu réplica</span>
                <h3 className="tarjeta-del-pozo__titulo">Ya está en el acto final</h3>
              </span>
              <button type="button" className="tarjeta-del-pozo__ir" onClick={() => onGoToSite?.('#provoca')} aria-label="Ir al acto final">
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </header>
            <div className="flex justify-end">
              <button type="button" onClick={() => void retirarReplica()} className="lo-que-quedo__enlace">Retirar mi réplica</button>
            </div>
          </>
        ) : (
          <>
            <header className="tarjeta-del-pozo__cabecera">
              {nodoDeMemoria}
              <span className="tarjeta-del-pozo__titulos">
                <span className="huella-puerta__eyebrow">Memoria</span>
                <h3 className="tarjeta-del-pozo__titulo">
                  {cargandoSesion ? 'Leyendo lo que dejaste…' : sesion ? (
                    /* El copy lo eligió Carlos (14 nov 2026, juego 2): lo que
                       había «no se siente como un gran final». */
                    <>
                      <span className="block">Lo que aquí dijiste,</span>
                      <span className="block">todavía no tiene nombre.</span>
                    </>
                  ) : 'No encontramos lo que escribiste en este navegador'}
                </h3>
              </span>
            </header>
            {sesion ? (
              <div className="tarjeta-del-pozo__cuerpo">
                {cargando || !propuesta ? (
                  <p className="palabras-del-pozo__rotulo">El gato está leyendo lo que dejaste…</p>
                ) : terminos.length > 0 ? (
                  <>
                    <div className="eleccion-del-pozo" role="radiogroup" aria-label="La palabra que falta" data-palabras-del-pozo>
                      <p className="palabras-del-pozo__rotulo">
                        {terminos.length === 1 ? 'El gato lo rodeó con un nombre probable. ¿Se acerca?' : 'El gato lo rodeó con dos nombres probables. Elige el que más se acerca.'}
                      </p>
                      {terminos.map((p) => opcionDelPozo(p))}
                    </div>
                    <div className="otras-del-pozo">
                      <button
                        type="button"
                        className="otras-del-pozo__puerta"
                        aria-expanded={otrasAbiertas}
                        onClick={() => setOtrasAbiertas((v) => !v)}
                      >
                        {eligioOtra && !otrasAbiertas ? <>Elegiste <b>{termino}</b></> : terminos.length === 1 ? 'No se acerca' : 'Ninguno se acerca'}
                        <ChevronDown size={14} aria-hidden="true" />
                      </button>
                      {otrasAbiertas ? (
                        <div className="palabras-del-pozo__fila">{otrasPalabras.map((p) => chipDePalabra(p))}</div>
                      ) : null}
                    </div>
                  </>
                ) : (
                  <div className="eleccion-del-pozo" data-palabras-del-pozo>
                    <p className="palabras-del-pozo__rotulo">Quizá sea alguna de estas</p>
                    <div className="palabras-del-pozo__fila">{otrasPalabras.map((p) => chipDePalabra(p))}</div>
                  </div>
                )}
                {!cargando && propuesta ? (
                  <button type="button" onClick={pasarAlActoFinal} className="tarjeta-del-pozo__salida">
                    Pasar al acto final
                    <ArrowRight size={16} aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            ) : null}
          </>
        )}
      </section>
    );
  }

  return (
    <section className={`bloque-forma${abierto ? ' bloque-forma--abierto' : ''}`}>
      <div className="bloque-forma__cabecera">
        <h2 className={`min-w-0 font-display text-2xl leading-snug ${entry?.color ?? ''}`}>{entry?.form ?? entry?.name}</h2>
        {chip}
      </div>

      {replicaPublicada ? (
        <>
          <button type="button" className="huella-puerta" onClick={() => onGoToSite?.('#provoca')}>
            <span className="huella-puerta__texto">
              <span className="huella-puerta__eyebrow">Tu réplica</span>
              <span className="huella-puerta__titulo">Ya está en el acto final</span>
            </span>
            <ArrowRight size={17} className="huella-puerta__flecha huella-puerta__flecha--avanza" aria-hidden="true" />
          </button>
          <div className="flex justify-end pb-3">
            <button type="button" onClick={() => void retirarReplica()} className="lo-que-quedo__enlace">Retirar mi réplica</button>
          </div>
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={alternar}
            aria-expanded={abierto}
            aria-controls="memoria-paso-previo"
            disabled={cargandoSesion || !sesion}
            className={`huella-puerta${late && !abierto ? ' huella-puerta--late' : ''}`}
          >
            <span className="huella-puerta__texto">
              <span className="huella-puerta__eyebrow">Lo que falta</span>
              <span className="huella-puerta__titulo">
                {cargandoSesion ? 'Leyendo lo que dejaste…' : sesion ? 'Contestarle a la obra' : 'No encontramos lo que escribiste en este navegador'}
              </span>
            </span>
            <ChevronDown size={17} className="huella-puerta__flecha" aria-hidden="true" />
          </button>

          {abierto ? (
            <div id="memoria-paso-previo" className="bloque-forma__abierto">
              {/* «Falta una palabra para decirlo. / Por lo que dijiste, quizá sea …, / o ….»
                  (Carlos, 27 oct: opción B). Las dos palabras se tocan en la frase. */}
              <p className="memoria-descripcion text-sm leading-relaxed text-slate-300/80">
                <span className="block">Falta una palabra para decirlo.</span>
                {cargando ? (
                  <span className="block">El gato está leyendo lo que dejaste…</span>
                ) : terminos.length === 2 ? (
                  <>
                    <span className="block">Por lo que dijiste, quizá sea {palabraEnFrase(terminos[0])},</span>
                    <span className="block">o {palabraEnFrase(terminos[1])}.</span>
                  </>
                ) : terminos.length === 1 ? (
                  <span className="block">Por lo que dijiste, quizá sea {palabraEnFrase(terminos[0])}.</span>
                ) : (
                  <span className="block">La pones tú en el acto final.</span>
                )}
              </p>
              {!cargando ? (
                <button type="button" onClick={pasarAlActoFinal} disabled={!sesion || !palabra} className="ultima-pregunta__salida">
                  Pasar al acto final
                </button>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </section>
  );
};

export default LoQueQuedo;
