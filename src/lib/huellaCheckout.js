// La entrada «pure» no baja Stripe al importarse; la normal sí (1,2 MB de
// script al llegar al Segundo acto, antes de que nadie pagara; auditoría de
// eficiencia, 4 dic 2026). Ahora Stripe se baja cuando alguien abre el pago.
import { loadStripe } from '@stripe/stripe-js/pure';
import { supabase } from '@/lib/supabaseClient';
import { buildCheckoutRedirectUrls } from '@/lib/checkoutRedirectUrls';

const STRIPE_PUBLISHABLE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;

// Una sola promesa para toda la visita: <Elements> no admite que cambie.
// Si la descarga falla, se olvida, para que el siguiente intento vuelva a pedirla.
let stripePromise = null;
export function getStripe() {
  if (!stripePromise) {
    stripePromise = STRIPE_PUBLISHABLE_KEY
      ? loadStripe(STRIPE_PUBLISHABLE_KEY)
      : Promise.resolve(null);
    stripePromise.catch(() => { stripePromise = null; });
  }
  return stripePromise;
}

async function parseFunctionsError(error) {
  const response = error?.context;
  const status = typeof response?.status === 'number' ? response.status : null;

  if (!response || typeof response.clone !== 'function') {
    return { status, payload: null };
  }

  try {
    const payload = await response.clone().json();
    return { status, payload };
  } catch (_) {
    try {
      const payload = await response.clone().text();
      return { status, payload };
    } catch (__) {
      return { status, payload: null };
    }
  }
}

function buildCheckoutError({ error, status, payload, fallbackMessage }) {
  const payloadMessage =
    (payload && typeof payload === 'object'
      ? payload?.error_description || payload?.message || payload?.error
      : null) || null;
  const message = payloadMessage || error?.message || fallbackMessage;
  const normalized = new Error(message);
  normalized.status = status ?? null;
  normalized.code =
    (payload && typeof payload === 'object' ? payload?.error || payload?.code : null) ||
    error?.name ||
    'checkout_error';
  normalized.details = payload ?? null;
  normalized.cause = error;
  return normalized;
}

export async function createEmbeddedSubscription({ priceId, customerEmail, metadata = {} }) {
  // Stripe empieza a bajar mientras el servidor prepara el pago: cuando el
  // formulario se abre, ya suele estar listo.
  getStripe().catch(() => {});
  const { data, error } = await supabase.functions.invoke(
    'create-subscription-payment-element',
    {
      body: {
        price_id: priceId,
        customer_email: customerEmail || undefined,
        metadata,
      },
    }
  );

  if (error) {
    const { status, payload } = await parseFunctionsError(error);
    const normalizedCode =
      (payload && typeof payload === 'object'
        ? payload?.error || payload?.code || payload?.message
        : payload) || '';
    const codeText = String(normalizedCode).toLowerCase();
    if (
      status === 409 &&
      (
        codeText.includes('already_subscribed') ||
        codeText.includes('already subscribed') ||
        codeText.includes('already_active_subscription') ||
        codeText.includes('subscription already active')
      )
    ) {
      return { ok: false, error: 'already_subscribed' };
    }
    throw buildCheckoutError({
      error,
      status,
      payload,
      fallbackMessage: 'No se pudo abrir el formulario embebido.',
    });
  }

  return data;
}

export async function startCheckoutFallback({ priceId, customerEmail, metadata = {} }) {
  const { data, error } = await supabase.functions.invoke('create-checkout-session', {
    body: {
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      ...buildCheckoutRedirectUrls(),
      customer_email: customerEmail || undefined,
      metadata,
    },
  });

  if (error) {
    const { status, payload } = await parseFunctionsError(error);
    throw buildCheckoutError({
      error,
      status,
      payload,
      fallbackMessage: 'No se pudo iniciar el checkout externo.',
    });
  }

  if (!data?.url) {
    throw new Error('fallback_missing_checkout_url');
  }

  window.location.assign(data.url);
}

export async function claimPendingSubscription({ subscriptionId } = {}) {
  const { data, error } = await supabase.functions.invoke('claim-subscription', {
    body: {
      subscription_id: subscriptionId || undefined,
    },
  });

  if (error) {
    const { status, payload } = await parseFunctionsError(error);
    throw buildCheckoutError({
      error,
      status,
      payload,
      fallbackMessage: 'No se pudo identificar tu huella.',
    });
  }

  return data;
}
