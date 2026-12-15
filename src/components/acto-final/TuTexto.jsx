// «Tu texto»: el otro lado de la ficha del acto final (Carlos, 19 nov 2026:
// «necesito toda la ficha… que se vea todo el protagonismo de ese otro lado»).
// Se abre con «Armar mi texto»; «← Las voces» la regresa.
//
// Segunda versión, 19 nov 2026, noche (maqueta aprobada: «Lo único que no me
// gustó fue el botón kilométrico…», corregido). Carlos: «vamos a quitar las
// esferas de la ficha y las vamos a poner adentro de arma mi texto… ahí puede
// ver botón esfera por esfera, qué es lo que ha puesto, lo puede editar si
// quiere y ahí vamos a tener abajo la botón de pasarlo por la IA de gato
// encerrado y eso va a ser lo increíble».
//
// Tercera versión, 1 dic 2026, noche, con su maqueta: «no hay un aliciente…
// Debería de estar muy claro la interfaz sin sorpresas»; «en lugar de pasarlas
// por la IA, debería de decir los botones de cambiar de género»; «cuando haya
// sesión, las esferas irán al lado derecho»; «tiene que tener más protagonismo
// el botón de juntarlo todo, porque… puedo quitar algunas, modificar y ya
// después picarle para que me haga el género». Queda así:
//   1. Sus réplicas: la que toca en las esferas se ve y se edita aquí (la
//      publicada no cambia).
//   2. «Juntarlas todas»: todas en un solo campo, para quitar y cambiar.
//   3. «¿En qué género?»: los nueve géneros de la IA; cada uno pide una
//      versión en ese género, hecha con lo juntado si ya lo juntó, o con sus
//      réplicas. Tres versiones por persona; agotadas, la invitación a dejar
//      una huella con palabras de Carlos.
//   4. Lo juntado y la versión de la IA se guardan por separado, y las dos se
//      vuelven a ver desde «Todas juntas» y «Tu carta», «Tu monólogo»…
//   5. Las dos salidas: «Llevármelo» (tarjeta o PDF, privado) y «Proponerlo
//      para Narrativas» (con nombre, lo lee el equipo; D-76).
// Con sesión, las esferas y las versiones van a la derecha, bajo el archivo que
// se genera. Sin sesión todo se ve, apagado, como muestra («es más que nada
// como un dummy»), y a la derecha va la tarjeta para entrar.
// Lo que es suyo se guarda solo, en el navegador y en su cuenta. De lo que no
// comparte queda solo el gesto, sin contenido (D-76). Textos de Claude, por
// revisar, salvo la invitación de la huella.

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import ChevronQueSigue from '@/components/ChevronQueSigue';
import { Download, FileText, HeartHandshake, Image as ImagenIcono, Layers, Maximize2, Minimize2, PenLine, Send, Sparkles } from 'lucide-react';
import { PORTAL_EMBLEM_URL } from '@/lib/resonanceDramaturgy';
import { CATALOG } from '@/lib/bitacoraShared';
import { leerTuTexto, guardarTuTexto, traerTuTextoDelServidor, guardarTuTextoEnElServidor, fechaCorta, formasDe } from '@/lib/misReplicas';
import { hilarConLaIA, versionesDeLaIA, anotarGestoDeTuTexto, proponerParaElBlog } from '@/lib/tuTextoIA';
import { pdfDeTuTexto, llevarseElPdf, llevarseElArchivo } from '@/lib/pdfDeTuTexto';
import { tarjetaDeTuTexto, esMicroliteratura } from '@/lib/tarjetaDeTuTexto';

// Para Narrativas, hasta 2,000 caracteres con el título: lo que acepta la base
// (Carlos, 2 dic 2026: «Recortar»; antes, dos cuartillas).
const LIMITE_PARA_PROPONER = 2000;
// Sin sesión, el campo de la muestra apagada lleva una voz del laboratorio y
// no la réplica de la persona (Carlos, 2 dic 2026: «que se vea algo del
// laboratorio transmedia en vez de lo que puso el usuario»).
const MUESTRA_DEL_LABORATORIO = 'Pensé que era la única que fingía entender. Resulta que no, y eso me tranquilizó menos de lo que pensaba.';
// Lo que la IA lee de cada pieza y cuántas piezas recibe (servidor, 19 nov).
const MAX_POR_REPLICA = 700;
const MAX_PIEZAS = 9;
// Los nueve géneros de la IA (servidor, lib/tuTextoIA.js), de los más
// cercanos a los más raros.
const GENEROS_DE_LA_IA = ['Carta', 'Diario íntimo', 'Monólogo', 'Crónica poética', 'Guion escénico', 'Ensayo breve', 'Prosa alegórica', 'Ensayo dramático', 'Informe simbólico'];
const nombreDe = (portal) => CATALOG.find((f) => f.key === portal)?.form ?? null;
export const claveDe = (r) => (r.perspectiveId ? `p-${r.perspectiveId}` : String(r.id));
// Una réplica de varias formas (D-45, nota del 14 dic 2026) vive en la esfera
// de la más reciente. Las otras formas del grupo tienen su propio campo, vacío
// de entrada, con la invitación de Carlos como placeholder: no se guarda, no se
// junta y la IA no la lee. Lo que la persona escriba ahí es una pieza más.
const INVITACION_DE_LA_FORMA = 'Si algo particular se te ocurrió de esta forma, siéntete libre de ponerlo aquí.';
const claveDeForma = (r, forma) => `${claveDe(r)}::${forma}`;
const enLista = (nombres) => {
  try { return new Intl.ListFormat('es', { type: 'conjunction' }).format(nombres); } catch { return nombres.join(' y '); }
};
// Lo guardado antes del 19 nov en la noche traía las fuentes como lista de ids.
const desplegarFuentes = (fuentes) => (fuentes && !Array.isArray(fuentes) && typeof fuentes === 'object' ? fuentes : {});

// `aparte`: lo de la derecha sin sesión (la tarjeta para entrar). `bloqueado`:
// sin sesión se ve todo, pero no se edita, no se junta ni pasa por la IA.
const TuTexto = ({ replicas, user = null, onVolver, onSostener, aparte = null, bloqueado = false, elegidaInicial = null }) => {
  const userId = user?.id ?? null;
  const guardado = useMemo(() => leerTuTexto(), []);
  // Hasta el 1 dic 2026, «Juntarlas yo» guardaba lo juntado como el texto, sin IA.
  const juntasDeAntes = guardado && !guardado.conIA && !guardado.juntas && guardado.texto?.trim() ? guardado.texto : '';
  const [ediciones, setEdiciones] = useState(() => guardado?.ediciones ?? {});
  const [juntas, setJuntas] = useState(() => guardado?.juntas ?? juntasDeAntes);
  const [texto, setTexto] = useState(() => (guardado?.conIA ? guardado.texto ?? '' : ''));
  const [titulo, setTitulo] = useState(() => (guardado?.conIA ? guardado.titulo ?? '' : ''));
  const [genero, setGenero] = useState(() => (guardado?.conIA ? guardado.genero ?? null : null));
  const [conIA, setConIA] = useState(() => Boolean(guardado?.conIA));
  const [version, setVersion] = useState(() => guardado?.version ?? null);
  // Título y género de cada versión que ya le dio la IA: la siguiente no repite
  // título (19 nov 2026: con solo la última, la tercera repetía la primera).
  const [vistas, setVistas] = useState(() => (Array.isArray(guardado?.vistas) ? guardado.vistas : []));
  const [limite, setLimite] = useState(3);
  const [usadas, setUsadas] = useState(null);
  const [etapa, setEtapa] = useState(() => {
    if (guardado?.conIA && guardado.texto?.trim()) return 'texto';
    if ((guardado?.juntas ?? juntasDeAntes)?.trim()) return 'juntas';
    return 'replicas';
  });
  // Sin sesión solo se ven sus réplicas: lo armado vive con la cuenta.
  const etapaVista = bloqueado ? 'replicas' : etapa;
  const [ampliado, setAmpliado] = useState(false);
  // El archivo generado, para verlo en miniatura a la derecha y descargarlo ahí
  // (Carlos, 2 dic 2026: «que diga generar en vez de llevarme y la podamos
  // visualizar en el recuadro como miniatura y que ahí esté la opción de
  // descargarla»).
  const [archivo, setArchivo] = useState(null);
  const [generando, setGenerando] = useState(false);
  const [panelAgotadas, setPanelAgotadas] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [estadoBlog, setEstadoBlog] = useState(() => (guardado?.compartidoAt ? 'propuesto' : 'listo'));
  const [nombreBlog, setNombreBlog] = useState(() => (
    user?.user_metadata?.alias || user?.user_metadata?.full_name || [...replicas].reverse().find((r) => r.nombre)?.nombre || ''
  ));
  const tocado = useRef(false);
  const abortRef = useRef(null);
  const tituloRef = useRef(null);
  const campoRef = useRef(null);
  const replicaRef = useRef(null);
  const raizRef = useRef(null);
  const [sigue, setSigue] = useState(false);
  const etapaAntes = useRef('replicas');

  // La esfera elegida: la última réplica, de entrada; o la que se tocó en las
  // esferas del formulario del acto final (Carlos, 10 dic 2026: «empezar con la
  // seleccionada al darle reverso a la tarjeta»).
  const [elegida, setElegida] = useState(() => elegidaInicial ?? (replicas.length ? claveDe(replicas[replicas.length - 1]) : null));
  useEffect(() => {
    if (elegidaInicial) setElegida(elegidaInicial);
  }, [elegidaInicial]);
  const [claveElegida, formaElegida] = String(elegida ?? '').split('::');
  const replicaElegida = replicas.find((r) => claveDe(r) === claveElegida) ?? replicas[replicas.length - 1] ?? null;
  // La esfera tocada es otra forma del grupo de esa réplica, no la suya.
  const otraFormaDelGrupo = replicaElegida && formaElegida && formaElegida !== replicaElegida.portal
    && formasDe(replicaElegida).includes(formaElegida) ? formaElegida : null;
  const formasConReplica = new Set(replicas.flatMap(formasDe));
  const enFrio = [...replicas].reverse().find((r) => !formasDe(r).length) ?? null;
  const textoDe = (r) => ediciones[claveDe(r)] ?? r.texto;
  const nombresDe = (r) => formasDe(r).map(nombreDe).filter(Boolean);
  // Las piezas, en orden: de cada réplica de varias formas, primero lo que la
  // persona escribió en las otras formas del grupo, y luego la réplica.
  const material = replicas
    .flatMap((r) => {
      const otras = formasDe(r).filter((k) => k !== r.portal && formasDe(r).length > 1);
      return [
        ...otras.map((k) => ({ forma: nombreDe(k), nombres: [nombreDe(k)].filter(Boolean), texto: String(ediciones[claveDeForma(r, k)] ?? '').trim() })),
        { forma: nombresDe(r).length > 1 ? enLista(nombresDe(r)) : nombreDe(r.portal), nombres: nombresDe(r), texto: String(textoDe(r) ?? '').trim() },
      ];
    })
    .filter((m) => m.texto.length >= 10)
    .slice(-MAX_PIEZAS);
  const formasDelMaterial = [...new Set(material.flatMap((m) => m.nombres))];

  // Con cuenta, lo de la cuenta manda si es más reciente que lo del navegador.
  useEffect(() => {
    if (!userId) return undefined;
    let vigente = true;
    void traerTuTextoDelServidor().then((delServidor) => {
      if (!vigente || !delServidor?.texto || tocado.current) return;
      const local = leerTuTexto();
      if (local && String(delServidor.updatedAt) <= String(local.updatedAt)) return;
      const extra = desplegarFuentes(delServidor.fuentes);
      if (extra.conIA) {
        setTexto(delServidor.texto);
        setTitulo(extra.titulo ?? '');
        setGenero(extra.genero ?? null);
        setConIA(true);
        setJuntas(extra.juntas ?? '');
        setEtapa('texto');
      } else {
        setJuntas(extra.juntas ?? delServidor.texto);
        setTexto('');
        setTitulo('');
        setGenero(null);
        setConIA(false);
        setEtapa('juntas');
      }
      setVersion(extra.version ?? null);
      if (extra.ediciones) setEdiciones(extra.ediciones);
      if (delServidor.compartidoAt) setEstadoBlog('propuesto');
    });
    void versionesDeLaIA().then((v) => {
      if (!vigente || !v) return;
      setUsadas(v.usadas);
      setLimite(v.limite);
    });
    return () => { vigente = false; };
  }, [userId]);

  // Se guarda solo: en el navegador siempre; en la cuenta cuando ella tocó algo.
  useEffect(() => {
    const ids = replicas.map((r) => r.perspectiveId ?? r.id);
    const extra = { titulo, genero, conIA, version, ediciones, juntas };
    const t = window.setTimeout(() => {
      guardarTuTexto(texto, ids, { ...extra, vistas, ...(estadoBlog === 'propuesto' ? { compartidoAt: leerTuTexto()?.compartidoAt ?? new Date().toISOString() } : {}) });
      if (userId && tocado.current) void guardarTuTextoEnElServidor(userId, texto || juntas, { ids, ...extra });
    }, 800);
    return () => window.clearTimeout(t);
  }, [texto, juntas, titulo, genero, conIA, version, vistas, ediciones, replicas, userId, estadoBlog]);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Las cajas miden lo que su texto, para que se lea todo (Carlos, 20 nov
  // 2026: en escritorio el último párrafo quedaba escondido sin aviso). Si en
  // escritorio el marco de la ficha se queda corto, el marco se recorre y abajo
  // aparece el chevron de «la sección sigue».
  const medirMarco = useCallback(() => {
    const marco = raizRef.current?.closest('.provoca-stage-lado-texto');
    if (!marco) return;
    setSigue(marco.scrollHeight - marco.clientHeight - marco.scrollTop > 24);
  }, []);
  const medirCampos = useCallback(() => {
    // Se mide desde cero y sin crecer con el marco: medida sobre su propio
    // alto, la caja sumaba dos puntos en cada vuelta y llegaba a desbordar.
    for (const el of [campoRef.current, replicaRef.current]) {
      if (!el) continue;
      el.style.flex = '0 0 auto';
      el.style.height = '0px';
      const alto = el.scrollHeight + 2;
      el.style.flex = '';
      el.style.height = `${alto}px`;
    }
    medirMarco();
  }, [medirMarco]);
  useLayoutEffect(() => { medirCampos(); }, [texto, juntas, etapa, elegida, ediciones, panelAgotadas, estadoBlog, ampliado, medirCampos]);
  useEffect(() => {
    const marco = raizRef.current?.closest('.provoca-stage-lado-texto');
    marco?.addEventListener('scroll', medirMarco, { passive: true });
    window.addEventListener('resize', medirCampos);
    return () => {
      marco?.removeEventListener('scroll', medirMarco);
      window.removeEventListener('resize', medirCampos);
    };
  }, [medirCampos, medirMarco]);

  // El campo del título mide lo que su texto.
  useEffect(() => {
    const el = tituloRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [titulo, etapa]);

  // «Juntarlas todas»: si ya las juntó, vuelve a lo suyo; si no, las junta.
  const juntarDeNuevo = () => {
    tocado.current = true;
    setJuntas(material.map((m) => m.texto).join('\n\n'));
    setPanelAgotadas(false);
    setAviso(null);
    setEtapa('juntas');
    void anotarGestoDeTuTexto(userId, 'juntado', { formas: formasDelMaterial, nReplicas: material.length });
  };
  const juntarlasTodas = () => {
    if (juntas.trim()) {
      setPanelAgotadas(false);
      setAviso(null);
      setEtapa('juntas');
      return;
    }
    juntarDeNuevo();
  };

  // Lo que recibe la IA: lo juntado, si ya lo juntó y lo editó (párrafo por
  // párrafo, como piezas), o sus réplicas.
  const piezasParaLaIA = () => {
    const comoReplicas = material.map((m) => ({ forma: m.forma, texto: m.texto.slice(0, MAX_POR_REPLICA) }));
    if (!juntas.trim()) return comoReplicas;
    const piezas = juntas.split(/\n\s*\n/).map((t) => t.trim()).filter((t) => t.length >= 10);
    if (!piezas.length) return comoReplicas;
    return piezas.slice(0, MAX_PIEZAS).map((t) => {
      const de = material.find((m) => t.includes(m.texto.slice(0, 40)) || m.texto.includes(t.slice(0, 40)));
      return { forma: de?.forma ?? null, texto: t.slice(0, MAX_POR_REPLICA) };
    });
  };

  const hilar = async (generoElegido) => {
    const piezas = piezasParaLaIA();
    if (!piezas.length) return;
    setAviso(null);
    etapaAntes.current = etapa;
    setEtapa('hilando');
    const control = new AbortController();
    abortRef.current = control;
    const respuesta = await hilarConLaIA({
      replicas: piezas,
      anteriores: vistas,
      genero: generoElegido,
      signal: control.signal,
    });
    abortRef.current = null;
    if (respuesta?.ok) {
      tocado.current = true;
      setTitulo(respuesta.titulo ?? '');
      setGenero(respuesta.genero ?? null);
      setTexto(respuesta.texto ?? '');
      setConIA(true);
      setVersion(respuesta.version ?? null);
      setVistas((v) => [...v, { genero: respuesta.genero ?? null, titulo: respuesta.titulo ?? null }].slice(-3));
      if (respuesta.limite) setLimite(respuesta.limite);
      setUsadas(respuesta.version ?? null);
      setPanelAgotadas(Boolean(respuesta.version && respuesta.limite && respuesta.version >= respuesta.limite));
      setEtapa('texto');
      return;
    }
    setEtapa(etapaAntes.current);
    if (respuesta?.agotadas) {
      if (respuesta.limite) setLimite(respuesta.limite);
      setUsadas(respuesta.usadas ?? respuesta.limite ?? null);
      setPanelAgotadas(true);
      return;
    }
    if (respuesta?.error === 'cancelado') return;
    // Sin sesión real (por ejemplo, la cuenta de prueba del ensayo), el servidor
    // dice que hace falta iniciar sesión: se dice eso y no «no contestó».
    setAviso(/sesi[oó]n/i.test(String(respuesta?.error ?? ''))
      ? 'Para pedirle un género a la IA hace falta iniciar sesión.'
      : 'La IA no contestó esta vez. Inténtalo de nuevo en un momento.');
  };

  const cancelar = () => abortRef.current?.abort();

  // Lo que se ve y se lleva: lo juntado o la versión de la IA.
  const actual = etapa === 'juntas'
    ? { titulo: '', genero: null, texto: juntas, conIA: false }
    : { titulo, genero, texto, conIA };

  // Carlos, 20 nov 2026: la microliteratura se lleva en una tarjeta para
  // compartir; lo largo (el diario íntimo), en PDF. El nombre de la tarjeta es
  // el que ella puso al firmar sus réplicas.
  const micro = esMicroliteratura(actual.texto);
  // El archivo vale para el texto con el que se generó: si el texto cambia, se
  // vuelve a generar.
  const claveDelArchivo = `${actual.titulo.trim()}\n${actual.texto.trim()}`;
  const archivoAlDia = Boolean(archivo && archivo.clave === claveDelArchivo);
  useEffect(() => () => { if (archivo?.url) URL.revokeObjectURL(archivo.url); }, [archivo]);
  const generar = async () => {
    if (!actual.texto.trim() || generando) return;
    setGenerando(true);
    try {
      let blob;
      if (micro) {
        const nombre = [...replicas].reverse().find((r) => r.nombre)?.nombre ?? null;
        blob = await tarjetaDeTuTexto({ titulo: actual.titulo, genero: actual.genero, texto: actual.texto, nombre, formas: [...formasConReplica] });
      } else {
        const fecha = new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
        blob = pdfDeTuTexto({ titulo: actual.titulo, texto: actual.texto, pie: `#GatoEncerrado · universo.gatoencerrado.org · ${fecha}` });
      }
      if (!blob) return;
      setArchivo({ url: URL.createObjectURL(blob), blob, tipo: micro ? 'tarjeta' : 'pdf', clave: claveDelArchivo, titulo: actual.titulo, texto: actual.texto });
    } finally {
      setGenerando(false);
    }
  };
  const descargar = async () => {
    if (!archivo) return;
    const como = archivo.tipo === 'tarjeta'
      ? await llevarseElArchivo(archivo.blob, 'tu-texto-gatoencerrado.png', 'image/png')
      : await llevarseElPdf(archivo.blob);
    if (como !== 'cancelado') void anotarGestoDeTuTexto(userId, 'llevado', { conIA: actual.conIA, version, formas: formasDelMaterial, nReplicas: material.length });
  };

  const mandarAlBlog = async () => {
    if (!nombreBlog.trim()) return;
    setEstadoBlog('enviando');
    const listo = await proponerParaElBlog({
      nombre: nombreBlog.trim().slice(0, 80),
      correo: user?.email ?? null,
      titulo: actual.titulo.trim(),
      texto: actual.texto.trim(),
      meta: {
        // La sección del blog a la que se propone (Carlos, 20 nov 2026:
        // «Proponerlo para Narrativas»; en el blog, Expansiones Narrativas).
        categoria: 'expansiones',
        microliteratura: micro,
        genero: actual.genero,
        con_ia: actual.conIA,
        version,
        formas: formasDelMaterial,
        n_replicas: material.length,
        replicas: replicas.map((r) => r.perspectiveId).filter(Boolean),
        user_id: userId,
      },
    });
    if (!listo) {
      setEstadoBlog('consentimiento');
      setAviso('No se pudo mandar. Inténtalo de nuevo.');
      return;
    }
    setEstadoBlog('propuesto');
    setAviso(null);
    if (userId) void guardarTuTextoEnElServidor(userId, texto || juntas, { ids: replicas.map((r) => r.perspectiveId ?? r.id), titulo, genero, conIA, version, ediciones, juntas }, { compartido_at: new Date().toISOString() });
    void anotarGestoDeTuTexto(userId, 'propuesto', { conIA: actual.conIA, version, formas: formasDelMaterial, nReplicas: material.length });
  };

  const largo = actual.texto.trim().length;
  const largoParaProponer = largo + (actual.titulo.trim() ? actual.titulo.trim().length + 2 : 0);
  const pasado = largoParaProponer > LIMITE_PARA_PROPONER;
  const sinMasVersiones = usadas != null && usadas >= limite;
  const pedirGenero = (g) => (sinMasVersiones ? setPanelAgotadas(true) : void hilar(g));

  // ── Piezas ────────────────────────────────────────────────────────────────
  const esferas = (
    <div className="tu-texto__esferas" role="list">
      {CATALOG.map((forma) => {
        const encendida = formasConReplica.has(forma.key);
        const suya = encendida ? [...replicas].reverse().find((r) => formasDe(r).includes(forma.key)) : null;
        const deOtraForma = Boolean(suya) && suya.portal !== forma.key && formasDe(suya).length > 1;
        const claveDeLaEsfera = suya ? (deOtraForma ? claveDeForma(suya, forma.key) : claveDe(suya)) : null;
        const activa = !bloqueado && etapaVista === 'replicas' && suya && claveDeLaEsfera === (otraFormaDelGrupo ? elegida : claveDe(replicaElegida ?? {}));
        return (
          <button
            key={forma.key}
            type="button"
            role="listitem"
            disabled={bloqueado || !encendida}
            onClick={encendida && !bloqueado ? () => { setElegida(claveDeLaEsfera); setEtapa('replicas'); } : undefined}
            title={forma.form}
            aria-label={!encendida ? `${forma.form}: todavía sin réplica` : deOtraForma ? `${forma.form}: lo que se te ocurrió de esta forma` : `Tu réplica de ${forma.form}`}
            className={`tus-replicas__esfera${encendida ? ' tus-replicas__esfera--encendida' : ''}${activa ? ' tus-replicas__esfera--en-el-recuadro' : ''}`}
            data-esfera-de-tu-texto={forma.key}
          >
            <img src={PORTAL_EMBLEM_URL[forma.key]} alt="" aria-hidden="true" />
          </button>
        );
      })}
      {enFrio ? (
        <button
          type="button"
          role="listitem"
          disabled={bloqueado}
          onClick={bloqueado ? undefined : () => { setElegida(claveDe(enFrio)); setEtapa('replicas'); }}
          title="Desde el acto final"
          aria-label="Tu réplica escrita desde el acto final"
          className={`tus-replicas__esfera tus-replicas__esfera--encendida tus-replicas__esfera--frio${!bloqueado && etapaVista === 'replicas' && claveDe(enFrio) === elegida ? ' tus-replicas__esfera--en-el-recuadro' : ''}`}
        >
          <PenLine size={14} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );

  // Lo juntado y la versión de la IA, para volver a verlos.
  const hayVersionIA = conIA && texto.trim();
  const versiones = !bloqueado && (juntas.trim() || hayVersionIA) ? (
    <div className="tu-texto__versiones" role="list">
      {juntas.trim() ? (
        <button
          type="button"
          role="listitem"
          onClick={() => { setPanelAgotadas(false); setEtapa('juntas'); }}
          className={`tu-texto__volver tu-texto__version${etapaVista === 'juntas' ? ' tu-texto__version--activa' : ''}`}
          data-ver-juntas
        >
          <Layers size={15} aria-hidden="true" />
          Todas juntas
        </button>
      ) : null}
      {hayVersionIA ? (
        <button
          type="button"
          role="listitem"
          onClick={() => setEtapa('texto')}
          className={`tu-texto__volver tu-texto__version${etapaVista === 'texto' ? ' tu-texto__version--activa' : ''}`}
          data-ver-tu-version
        >
          <Sparkles size={15} aria-hidden="true" />
          {genero ? `Tu ${genero.toLowerCase()}` : 'Tu versión'}
        </button>
      ) : null}
    </div>
  ) : null;

  const botonAmpliar = (
    <button
      type="button"
      className="tu-texto__ampliar"
      onClick={() => setAmpliado((a) => !a)}
      aria-label={ampliado ? 'Achicar el campo' : 'Ampliar el campo'}
      aria-pressed={ampliado}
      data-ampliar-campo
    >
      {ampliado ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
    </button>
  );

  const propuesto = estadoBlog === 'propuesto';
  const enConsentimiento = estadoBlog === 'consentimiento' || estadoBlog === 'enviando';
  // La base pide entre 20 y 2,000 caracteres (normalize_and_guard_blog_contributions).
  const cortoParaProponer = largoParaProponer < 20;
  const NOTA_DE_LA_IA = 'La IA lee solo tus réplicas y te propone título y texto; tú decides qué se queda. Tres versiones por persona.';

  const cuartillas = (
    <span className={pasado ? 'tu-texto__cuenta--pasado' : undefined} data-cuartillas>
      {largoParaProponer.toLocaleString('es-MX')} / {LIMITE_PARA_PROPONER.toLocaleString('es-MX')}{pasado ? ' · recórtalo para proponerlo' : micro ? ' · cabe en una tarjeta' : ''}
    </span>
  );

  const botonJuntar = (
    <button
      type="button"
      className="ultima-pregunta__salida tu-texto__juntar"
      onClick={juntarlasTodas}
      disabled={bloqueado || !material.length}
      data-juntarlas-todas
    >
      <Layers size={16} aria-hidden="true" />
      Juntarlas todas
    </button>
  );

  const generos = (
    <div className="tu-texto__generos-bloque">
      <p className="tu-texto__etiqueta">¿En qué género?</p>
      <div className="tu-texto__generos" role="group" aria-label="Géneros">
        {GENEROS_DE_LA_IA.map((g) => {
          const actualIA = etapaVista === 'texto' && conIA && genero === g;
          return (
            <button
              key={g}
              type="button"
              onClick={() => pedirGenero(g)}
              disabled={bloqueado || !material.length || enConsentimiento}
              aria-pressed={actualIA}
              className={`tu-texto__genero-boton${actualIA ? ' tu-texto__genero-boton--actual' : ''}`}
              data-genero-boton={g}
            >
              {g}
            </button>
          );
        })}
      </div>
      <p className="tu-texto__nota">
        {enConsentimiento ? NOTA_DE_LA_IA : (aviso ?? NOTA_DE_LA_IA)}
      </p>
    </div>
  );

  const panelDeHuella = (seguir) => (
    <div className="tu-texto__agotadas" data-versiones-agotadas>
      {/* Palabras de Carlos (19 nov 2026). */}
      <p>Usaste tus {limite === 3 ? 'tres' : limite} versiones. Para que tú y otras personas puedan seguir usando esta IA sin costo, deja una huella. Con ella sostienes toda la causa.</p>
      <div className="tu-texto__acciones tu-texto__acciones--izquierda">
        <button type="button" className="tu-texto__huella" onClick={onSostener}>
          <HeartHandshake size={16} aria-hidden="true" />
          Sostener con mi huella
        </button>
        {seguir}
      </div>
    </div>
  );

  // Dentro del campo, como «Dejar mi réplica» en el frente de la ficha (Carlos,
  // 2 dic 2026: «para guardar la homogeneidad con el frente de la tarjeta»).
  const botonEnElCampo = enConsentimiento ? (
    <button
      type="button"
      className="cabina-escritura-accion tu-texto__en-el-campo"
      onClick={() => void mandarAlBlog()}
      disabled={nombreBlog.trim().length < 2 || estadoBlog === 'enviando'}
      data-mandar-al-blog
    >
      <Send size={14} aria-hidden="true" />
      {estadoBlog === 'enviando' ? 'Mandando…' : 'Mandarlo'}
    </button>
  ) : (
    <button
      type="button"
      className="cabina-escritura-accion tu-texto__en-el-campo"
      onClick={() => setEstadoBlog('consentimiento')}
      disabled={!largo || pasado || cortoParaProponer || propuesto}
      data-proponer-al-blog
    >
      <Send size={14} aria-hidden="true" />
      {propuesto ? 'Propuesto' : 'Proponerlo para Narrativas'}
    </button>
  );
  // El nombre, «Todavía no» y el aviso van dentro del campo, en el renglón del
  // contador: nada queda abajo, fuera de la vista (Carlos, 2 dic 2026: «se
  // vuelve enfadoso… tener que hacer scroll 2 veces para darle continuidad a
  // esta instrucción de enviar»).
  const consentimientoEnElCampo = (
    <>
      <p className={`tu-texto__consentimiento-nota${aviso ? ' tu-texto__cuenta--pasado' : ''}`} role={aviso ? 'alert' : undefined}>
        {aviso ?? 'Se lee antes de publicarse en Expansiones Narrativas, en el blog. Si se publica, va con este nombre:'}
      </p>
      <input
        value={nombreBlog}
        onChange={(e) => setNombreBlog(e.target.value)}
        placeholder="Tu nombre"
        aria-label="Tu nombre"
        maxLength={80}
        autoFocus
        className="tu-texto__nombre-en-el-campo"
      />
      <button type="button" className="tu-texto__todavia-no" onClick={() => { setEstadoBlog('listo'); setAviso(null); }}>Todavía no</button>
    </>
  );

  let cuerpo = null;
  let pie = null;

  if (etapaVista === 'replicas') {
    // Textos de Claude, por revisar (salvo la invitación, que es de Carlos).
    const etiquetaDeLaReplica = !replicaElegida ? ''
      : otraFormaDelGrupo ? `${nombreDe(otraFormaDelGrupo)} · ${fechaCorta(replicaElegida.fecha)}`
        : `${nombresDe(replicaElegida).length ? enLista(nombresDe(replicaElegida)) : 'Desde el acto final'} · ${fechaCorta(replicaElegida.fecha)}`;
    const claveDelCampo = otraFormaDelGrupo ? claveDeForma(replicaElegida, otraFormaDelGrupo) : null;
    const largoDeLaReplica = !replicaElegida ? 0
      : otraFormaDelGrupo ? String(ediciones[claveDelCampo] ?? '').length
        : String(textoDe(replicaElegida) ?? '').length;
    cuerpo = bloqueado ? (
      /* Sin sesión, una muestra apagada: el campo con una voz del laboratorio,
         no su réplica, y las esferas que no se tocan (Carlos, 2 dic 2026: «Los
         que no tienen cuenta solo ven lo que está del otro lado»). Su réplica
         sigue intacta del otro lado de la ficha. */
      <div className="tu-texto__replica" data-muestra-apagada>
        <div className="form-surface tu-texto__marco tu-texto__marco--quieto">
          <textarea
            value=""
            readOnly
            disabled
            rows={4}
            placeholder={MUESTRA_DEL_LABORATORIO}
            aria-label="Una voz del laboratorio, como muestra"
            className="tu-texto__campo-ficha"
            data-replica-de-tu-texto
          />
          <div className="tu-texto__marco-pie">
            <span>0 / {MAX_POR_REPLICA}</span>
          </div>
        </div>
        {esferas}
        <p className="tu-texto__etiqueta">Laboratorio transmedia · voz de ensayo</p>
      </div>
    ) : replicaElegida ? (
      <div className="tu-texto__replica">
        <p className="tu-texto__etiqueta">{etiquetaDeLaReplica}</p>
        <div className="form-surface tu-texto__marco">
          <textarea
            key={claveDelCampo ?? claveDe(replicaElegida)}
            value={otraFormaDelGrupo ? (ediciones[claveDelCampo] ?? '') : textoDe(replicaElegida)}
            onChange={(e) => { tocado.current = true; const v = e.target.value; setEdiciones((prev) => ({ ...prev, [claveDelCampo ?? claveDe(replicaElegida)]: v })); }}
            rows={4}
            ref={replicaRef}
            placeholder={otraFormaDelGrupo ? INVITACION_DE_LA_FORMA : undefined}
            aria-label={otraFormaDelGrupo ? `Lo que se te ocurrió de ${nombreDe(otraFormaDelGrupo)}` : `Tu réplica de ${nombreDe(replicaElegida.portal) ?? 'el acto final'}`}
            className="tu-texto__campo-ficha tu-texto__campo--mide"
            data-replica-de-tu-texto
          />
          {botonAmpliar}
          <div className="tu-texto__marco-pie">
            <span className={largoDeLaReplica > MAX_POR_REPLICA ? 'tu-texto__cuenta--pasado' : undefined} title="La IA lee hasta 700 caracteres de cada réplica.">
              {largoDeLaReplica} / {MAX_POR_REPLICA}
            </span>
          </div>
        </div>
        <p className="tu-texto__nota">
          {otraFormaDelGrupo
            ? `Tu réplica completa está en ${nombreDe(replicaElegida.portal) ?? 'otra forma'}.`
            : 'Cámbiala si quieres. La que ya publicaste se queda como está.'}
        </p>
      </div>
    ) : null;
    pie = (
      <div className="tu-texto__pie-columna">
        {panelAgotadas ? panelDeHuella(
          <button type="button" className="tu-texto__volver" onClick={juntarlasTodas} disabled={bloqueado}>Juntarlas todas</button>,
        ) : (
          <>
            {botonJuntar}
            {generos}
          </>
        )}
      </div>
    );
  } else if (etapaVista === 'hilando') {
    const suyas = CATALOG.filter((f) => formasConReplica.has(f.key)).slice(0, 9);
    const n = Math.max(suyas.length, 1);
    const puntos = suyas.map((f, i) => ({ key: f.key, x: 30 + (n === 1 ? 120 : (i * 240) / (n - 1)), y: i % 2 === 0 ? 78 : 34 }));
    const camino = puntos.length > 1
      ? puntos.reduce((d, p, i) => (i === 0 ? `M${p.x} ${p.y}` : `${d} S ${p.x - 30} ${p.y + (i % 2 ? -26 : 26)}, ${p.x} ${p.y}`), '') + ` S ${puntos[puntos.length - 1].x + 20} 100, ${puntos[puntos.length - 1].x + 10} 104`
      : 'M150 56 C 190 20, 230 90, 260 70';
    cuerpo = (
      <div className="tu-texto__hilando" data-ia-hilando>
        <svg viewBox="0 0 300 120" className="tu-texto__hilo" aria-hidden="true">
          <path d={camino} />
          {puntos.map((p) => (
            <g key={p.key}>
              <clipPath id={`hilo-${p.key}`}><circle cx={p.x} cy={p.y} r="15" /></clipPath>
              <image href={PORTAL_EMBLEM_URL[p.key]} x={p.x - 15} y={p.y - 15} width="30" height="30" clipPath={`url(#hilo-${p.key})`} preserveAspectRatio="xMidYMid slice" />
              <circle cx={p.x} cy={p.y} r="15" className="tu-texto__hilo-aro" />
            </g>
          ))}
        </svg>
        <p className="tu-texto__hilando-titulo font-display italic">La IA de #GatoEncerrado está hilando tus réplicas…</p>
        <p className="tu-texto__nota">{enLista(formasDelMaterial.length ? formasDelMaterial : ['Tus réplicas'])}</p>
      </div>
    );
    pie = (
      <div className="tu-texto__acciones">
        <button type="button" className="tu-texto__volver" onClick={cancelar}>Cancelar</button>
      </div>
    );
  } else {
    const enJuntas = etapaVista === 'juntas';
    cuerpo = (
      <div className="tu-texto__propuesta">
        <div className="tu-texto__titulo-fila">
          <span className="tu-texto__etiqueta">{enJuntas ? 'Todas juntas' : 'Título propuesto'}</span>
          {enJuntas ? (
            <button type="button" className="tu-texto__rejuntar" onClick={juntarDeNuevo} data-juntar-de-nuevo>
              Juntarlas de nuevo
            </button>
          ) : genero ? (
            <span className="tu-texto__genero" data-genero>{genero}</span>
          ) : null}
        </div>
        {enJuntas ? null : (
          /* El título crece si no cabe en un renglón (en teléfono, sobre todo). */
          <textarea
            ref={tituloRef}
            value={titulo}
            onChange={(e) => { tocado.current = true; setTitulo(e.target.value.replace(/\n/g, ' ').slice(0, 120)); }}
            rows={1}
            placeholder="Ponle un título, si quieres"
            aria-label="Título de tu texto"
            className="tu-texto__titulo-propio font-display italic"
            data-titulo-de-tu-texto
          />
        )}
        <div className="form-surface tu-texto__marco">
          <textarea
            key={enJuntas ? 'juntas' : 'version'}
            value={enJuntas ? juntas : texto}
            onChange={(e) => { tocado.current = true; const v = e.target.value; if (enJuntas) setJuntas(v); else setTexto(v); }}
            rows={9}
            ref={campoRef}
            aria-label={enJuntas ? 'Tus réplicas, juntas' : 'Tu texto'}
            className="tu-texto__campo-ficha tu-texto__campo--mide"
            data-texto-de-tu-texto={enJuntas ? 'juntas' : 'version'}
          />
          {botonAmpliar}
          <div className="tu-texto__marco-pie" data-consentimiento-del-blog={enConsentimiento ? '' : undefined}>
            {enConsentimiento ? consentimientoEnElCampo : (
              <span className="tu-texto__marco-cuentas">
                {cuartillas}
                {!enJuntas && version ? <span className={version >= limite ? 'tu-texto__cuenta--pasado' : undefined}>Versión {version} de {limite}</span> : null}
              </span>
            )}
            {botonEnElCampo}
          </div>
        </div>
        {propuesto
          ? <p className="tu-texto__nota tu-texto__nota--hecho">Llegó. Se lee antes de publicarse en Expansiones Narrativas.</p>
          : enJuntas && !enConsentimiento ? <p className="tu-texto__nota">Quita y cambia lo que quieras; luego elige el género.</p> : null}
      </div>
    );
    if (panelAgotadas && !enConsentimiento) {
      pie = panelDeHuella(
        <button type="button" className="tu-texto__volver" onClick={() => setPanelAgotadas(false)}>Seguir con esta versión</button>,
      );
    } else {
      pie = (
        <div className="tu-texto__pie-columna">
          {generos}
        </div>
      );
    }
  }

  // El archivo que se genera: de lo que se ve, o de lo juntado. Por ícono
  // hasta que se genera; luego, su miniatura.
  const textoDelArchivo = etapaVista === 'replicas'
    ? (juntas.trim() || material.map((m) => m.texto).join('\n\n'))
    : actual.texto;
  const archivoEnTarjeta = esMicroliteratura(textoDelArchivo);
  const hayTextoParaGenerar = (etapaVista === 'juntas' || etapaVista === 'texto') && Boolean(actual.texto.trim());
  const miniatura = archivoAlDia ? (
    archivo.tipo === 'tarjeta' ? (
      <img src={archivo.url} alt="Tu tarjeta" className="tu-texto-archivo__miniatura" data-miniatura="tarjeta" />
    ) : (
      <span className="tu-texto-archivo__pagina" data-miniatura="pdf" aria-label="Tu PDF">
        {archivo.titulo ? <span className="tu-texto-archivo__pagina-titulo">{archivo.titulo}</span> : null}
        <span className="tu-texto-archivo__pagina-texto">{archivo.texto.slice(0, 420)}</span>
      </span>
    )
  ) : null;

  return (
    <div className="tu-texto-repartido" data-tu-texto-repartido={bloqueado ? 'sin-sesion' : 'con-sesion'}>
      <div className={`tu-texto${ampliado ? ' tu-texto--ampliado' : ''}`} data-tu-texto data-etapa={etapaVista} ref={raizRef}>
        {/* Sin ceja y con «← Las voces» a la derecha del título, para que todo
            suba (Carlos, 1 dic 2026, noche: «mover el botón de volver… a ese
            lado vacío»; «no estoy seguro si la ceja funciona. Se me hace que
            me quita espacio»). La flecha lleva a las voces y al drama. */}
        <div className="tu-texto__cabecera">
          <div className="min-w-0">
            <h3 className="tu-texto__titulo font-display italic">Tu texto</h3>
            <p className="tu-texto__que-hace">Tus réplicas se vuelven un texto tuyo, en el género que elijas.</p>
          </div>
          <button type="button" className="tu-texto__a-las-voces" onClick={onVolver} data-volver-de-tu-texto>
            ← Las voces
          </button>
        </div>
        {cuerpo}
        <div className="tu-texto__pie">{pie}</div>
        {sigue ? <ChevronQueSigue className="tu-texto__sigue pointer-events-none" /> : null}
      </div>
      <aside className="tu-texto-repartido__aparte" data-aparte={aparte ? 'entrar' : 'archivo'}>
        {aparte ?? (
          <div className="tu-texto-repartido__con-sesion">
            <div className="tu-texto-archivo" data-archivo={archivoEnTarjeta ? 'tarjeta' : 'pdf'}>
              {miniatura ?? (
                <span className="tu-texto-archivo__icono" aria-hidden="true">
                  {archivoEnTarjeta ? <ImagenIcono size={44} strokeWidth={1.25} /> : <FileText size={44} strokeWidth={1.25} />}
                </span>
              )}
              <p className="tu-texto-archivo__tipo">{archivoEnTarjeta ? 'Tarjeta para compartir' : 'PDF'}</p>
              {hayTextoParaGenerar ? (
                <>
                  {/* El aviso, junto al archivo: se edita antes de descargar
                      (Carlos, 2 dic 2026). */}
                  <p className="tu-texto-archivo__nota">
                    {actual.conIA
                      ? 'Es una propuesta: edítala como quieras. Se guarda sola y no se publica hasta que lo propongas.'
                      : 'Se guarda solo. No se publica hasta que lo propongas.'}
                  </p>
                  {archivoAlDia ? (
                    <button type="button" className="tu-texto__volver tu-texto-archivo__accion" onClick={() => void descargar()} data-descargar={archivo.tipo}>
                      <Download size={15} aria-hidden="true" />
                      Descargar
                    </button>
                  ) : (
                    <button type="button" className="tu-texto__volver tu-texto-archivo__accion" onClick={() => void generar()} disabled={generando} data-generar={archivoEnTarjeta ? 'tarjeta' : 'pdf'}>
                      {archivoEnTarjeta ? <ImagenIcono size={15} aria-hidden="true" /> : <FileText size={15} aria-hidden="true" />}
                      {generando ? 'Generando…' : archivo ? 'Generar de nuevo' : 'Generar'}
                    </button>
                  )}
                </>
              ) : null}
            </div>
            {/* Con sesión, las esferas van a la derecha (Carlos, 1 dic 2026,
                noche): ahí se tocan para ver cada réplica, lo juntado o la
                versión de la IA. */}
            <div className="tu-texto-repartido__navegador">
              {esferas}
              {versiones}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};

export default TuTexto;
