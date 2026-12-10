import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { resolvePortalReturnTarget } from '@/lib/portalNavigation';
import GATChip from '@/components/portal/GATChip';
import { ECONOMIA_GAT_ENCENDIDA } from '@/hooks/useTransmediaCredits';

const DEFAULT_RETURN_URL = '/?heroTab=experiences#hero';

const PortalHeaderActions = ({ returnUrl = DEFAULT_RETURN_URL }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [showTransferChip, setShowTransferChip] = useState(false);

  useEffect(() => {
    if (!location.state?.showGatTransferChip) return;
    setShowTransferChip(true);
    const t = window.setTimeout(() => setShowTransferChip(false), 2500);
    return () => window.clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Sin bocina desde el 19 nov 2026 (Carlos: «Ya no creo que tenga caso
  // conservar el botón de la bocina»): la ficha solo lleva el cierre.
  const { portalReturnUrl, portalReturnScrollY, portalReturnShowcaseId, restoreToken } = useMemo(
    () => resolvePortalReturnTarget(location.state, returnUrl),
    [location.state, returnUrl]
  );
  const portalLaunchSource = location.state?.portalLaunchSource ?? '';

  const handleBackToSite = useCallback(() => {
    const isMobile =
      typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches;
    const fromTransmedia = portalLaunchSource === 'transmedia-mobile-portal';

    if (isMobile && !user && portalReturnScrollY == null) {
      // Anonymous mobile users with no captured launch context (e.g. a raw
      // portal deep link, no scrollY to restore) have nowhere pixel-accurate
      // to return to — send them to About so they continue discovering the
      // site naturally. Guests who opened the portal from a real place on
      // the page (Antes de irte, MiniverseModal, etc.) DO have a valid
      // portalReturnScrollY and fall through to the pixel restore below —
      // otherwise they'd always land on About regardless of where they came
      // from, collapsing/erratically scrolling past wherever they actually were.
      navigate('/#about', { replace: true });
      return;
    }

    if (isMobile && fromTransmedia) {
      // Mobile + opened from Transmedia section: hash-based navigation so
      // HashAnchorScroller handles scrollIntoView with retry — avoids React 18
      // concurrent-mode timing issues that break pixel-based scroll restoration.
      const baseUrl = portalReturnUrl.split('#')[0];
      navigate(`${baseUrl}#transmedia`, { replace: true });
      return;
    }

    // All other cases (desktop, or mobile opened from Hero/MiniverseModal/Header):
    // pixel-based scroll restoration.
    const restoreState =
      portalReturnScrollY == null
        ? undefined
        : {
            portalRestoreScrollY: portalReturnScrollY,
            portalRestoreShowcaseId: portalReturnShowcaseId,
            portalRestoreToken: restoreToken,
          };
    navigate(portalReturnUrl, { replace: true, state: restoreState });
  }, [navigate, portalLaunchSource, portalReturnScrollY, portalReturnShowcaseId, portalReturnUrl, restoreToken]);

  const handleSharePortal = useCallback(async () => {
    if (typeof window === 'undefined') return;

    const shareUrl = window.location.href;
    const sharePayload = {
      title: '#GatoEncerrado',
      text: 'Te comparto este portal de #GatoEncerrado.',
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(sharePayload);
        return;
      }

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        toast({ description: 'Enlace del portal copiado.' });
        return;
      }

      window.prompt('Copia este enlace para compartir:', shareUrl);
    } catch (error) {
      if (error?.name === 'AbortError') return;
      toast({ description: 'No pudimos compartir este portal por ahora.' });
    }
  }, []);


  return (
    <div className="inline-flex items-center gap-2">
      <AnimatePresence>
        {ECONOMIA_GAT_ENCENDIDA && showTransferChip && (
          <motion.span
            key="portal-transfer-chip"
            className="rounded-full border border-amber-300/40 bg-amber-500/10 px-3 py-1 text-xs uppercase tracking-[0.3em] text-amber-200 whitespace-nowrap shadow-[0_4px_16px_rgba(0,0,0,0.3)]"
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 8 }}
            transition={{ type: 'spring', stiffness: 280, damping: 22 }}
          >
            GAT transferido
          </motion.span>
        )}
      </AnimatePresence>
      {/* La flecha en vez de la X, la misma de la ficha de escritorio (Carlos,
          9 dic 2026: «Sigue con la flecha en vez de la X»). */}
      <button
        type="button"
        onClick={handleBackToSite}
        aria-label="Cerrar vitrina"
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200/90 transition hover:border-purple-300/40 hover:text-white"
      >
        <ArrowLeft size={14} />
      </button>
    </div>
  );
};

export default PortalHeaderActions;
