import React, { useEffect, useMemo } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { useToast } from '@/components/ui/use-toast';
import { MINIVERSE_PORTAL_REGISTRY } from '@/lib/miniversePortalRegistry';
import { ORACULO_RECOMMENDED_SHOWCASE_KEY } from '@/components/transmedia/transmediaConstants';
import { CATALOG, readResonanceProgress } from '@/lib/bitacoraShared';
import { SEGUNDO_ACTO_SIN_PRIMER_ACTO } from '@/lib/segundoActoAbierto';

// Guardián de las nueve rutas de portal.
//
// Hasta el 18 de septiembre de 2026 estaban sueltas: escribir /portal-cine en la
// barra bastaba para entrar, con sesión o sin ella. La regla de acceso vivía
// solo en el toque de la vitrina (`handleFormatClick` en Transmedia.jsx), así
// que cualquier enlace directo la saltaba entera.
//
// La regla, ahora también en la puerta: quien tiene cuenta entra a las nueve,
// si pasó por la Bienvenida (desde el 30 nov 2026); quien no, entra únicamente
// a la forma que el Oráculo le recomendó, y sólo si pasó por la Bienvenida. El resto vuelve al inicio, que es donde el recorrido
// empieza de verdad.
//
// Dentro de su forma, el invitado hace todo: la resonancia colectiva es suya sin
// cuenta, y el regreso a los tres días también. La sesión no es la puerta de la
// obra; es la puerta para cruzar a las demás formas.

const rutaAFormatId = new Map(
  MINIVERSE_PORTAL_REGISTRY
    .filter((entry) => entry.route && entry.formatId)
    .map((entry) => [entry.route, entry.formatId]),
);

const leerRecomendada = () => {
  try {
    return window.localStorage.getItem(ORACULO_RECOMMENDED_SHOWCASE_KEY);
  } catch {
    return null;
  }
};

const pasoPorBienvenida = () => {
  try {
    return window.localStorage.getItem('gatoencerrado:bienvenida-completed') === '1';
  } catch {
    return false;
  }
};

// La forma que la persona ya empezó a contestar en este navegador es suya,
// la haya recomendado el Oráculo o la haya elegido ella (D-81).
const yaEmpezada = (formatId) => {
  const portal = CATALOG.find((f) => f.showcase === formatId)?.key;
  return Boolean(portal) && readResonanceProgress(portal).l1Done;
};

const PortalGuard = ({ children }) => {
  const { user, isDevAuth } = useAuth();
  const { toast } = useToast();
  const location = useLocation();

  const permitido = useMemo(() => {
    // La vista previa de desarrollo no se bloquea: es como se prueban los nueve.
    if (isDevAuth) return true;
    const formatId = rutaAFormatId.get(location.pathname);
    // Una ruta que no está en el registro no la gobierna este guardián.
    if (!formatId) return true;
    // Con cuenta, las nueve, pero solo después del Primer acto (Carlos, 30 nov
    // 2026, noche: «El segundo acto solo se revela cuando haces el primer
    // acto»). Con D-81 (6 dic 2026) el Segundo acto se abre sin él y la
    // cuenta vuelve a bastar; por ahora, solo en desarrollo.
    if (user) return SEGUNDO_ACTO_SIN_PRIMER_ACTO || pasoPorBienvenida();
    // Sin cuenta, una sola forma: la recomendada si hizo el Primer acto o,
    // con D-81, la que ya empezó.
    if (SEGUNDO_ACTO_SIN_PRIMER_ACTO && yaEmpezada(formatId)) return true;
    // Y la que abre «Interpretar …» desde la Memoria (Carlos, 30 nov 2026:
    // sin sesión, ese botón abre la forma sin cuenta; «Iniciar sesión» va
    // aparte y no bloquea). En el teléfono ese botón trae aquí, y el guardián
    // la regresaba a la portada: Carlos lo encontró el 8 dic 2026 con La
    // imagen entre bambalinas y La proyección («sigue el salvaguardas
    // antiguo… debería no existir»). «Una forma a la vez» se cuida en la
    // Memoria: con otra forma en escena, ese botón está apagado.
    const estado = location.state;
    if (estado?.portalLaunchSource === 'video-narrative-cta' && estado?.portalReturnShowcaseId === formatId) return true;
    return pasoPorBienvenida() && leerRecomendada() === formatId;
  }, [user, isDevAuth, location.pathname, location.state]);

  useEffect(() => {
    if (permitido) return;
    toast({
      // Textos de Claude, por revisar. Con D-81 (6 dic 2026), sin cuenta y
      // sin Primer acto se cae aquí por la página de una forma que no se ha
      // empezado.
      description: user
        ? 'Las formas se abren después del Primer acto.'
        : SEGUNDO_ACTO_SIN_PRIMER_ACTO && !pasoPorBienvenida()
          ? 'Las formas se abren desde su tarjeta, en el Segundo acto.'
          : 'Esa forma se abre con tu sesión iniciada. Sin cuenta, el recorrido empieza por la que el Oráculo te recomendó.',
    });
  }, [permitido, toast, user]);

  if (!permitido) return <Navigate to="/" replace />;
  return children;
};

export default PortalGuard;
