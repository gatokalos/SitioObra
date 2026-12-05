import React, { lazy, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from '@/App';
import '@/index.css';
import { AuthProvider } from '@/contexts/SupabaseAuthContext';

// Las vistas de laboratorio se bajan solo cuando se piden con ?Lab=: antes
// iban dentro del código de entrada de todas las visitas (auditoría de
// eficiencia, área 3, 4 dic 2026).
const HashtagDoradoLab = lazy(() => import('@/components/lab/HashtagDoradoLab'));
const ResonanceAccordionLab = lazy(() => import('@/components/lab/ResonanceAccordionLab'));

// Gate de un solo uso para vistas de "Lab" (piezas visuales sueltas que no
// vale la pena cablear dentro del árbol real de App.jsx, con todo su estado
// de Hero/sesión/GAT, solo para poder verlas). Se revisa ANTES del árbol
// normal, a propósito, para no tocar el orden de hooks de App().
const labParam = new URLSearchParams(window.location.search).get('Lab');

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {labParam === 'HashtagDorado' ? (
      <Suspense fallback={null}><HashtagDoradoLab /></Suspense>
    ) : labParam === 'ResonanceAccordion' ? (
      <Suspense fallback={null}><ResonanceAccordionLab /></Suspense>
    ) : (
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    )}
  </React.StrictMode>
);
