/* ── Canvas souvenir card para miniversos completados ─────────────────── */

const CANVAS_WIDTH  = 1080;
const CANVAS_HEIGHT = 1920;

const PORTAL_DISPLAY_NAME = {
  obra:        'Obra',
  literatura:  'Literatura',
  artesanias:  'Artesanías',
  grafico:     'Gráficos',
  cine:        'Cine',
  sonoridades: 'Sonoridades',
  movimiento:  'Movimiento',
  juegos:      'Juegos',
  oraculo:     'Oráculo',
};

const PORTAL_NUMBER = {
  obra:        '01',
  literatura:  '02',
  artesanias:  '03',
  grafico:     '04',
  cine:        '05',
  sonoridades: '06',
  movimiento:  '07',
  juegos:      '08',
  oraculo:     '09',
};


const MERCH = 'https://ytubybkoucltwnselbhc.supabase.co/storage/v1/object/public/Merch';
const PORTAL_ICON_URL = {
  obra:        `${MERCH}/la_obra.png`,
  literatura:  `${MERCH}/literatura.png`,
  artesanias:  `${MERCH}/la_taza.png`,
  grafico:     `${MERCH}/los_graficos.png`,
  cine:        `${MERCH}/cortos.png`,
  sonoridades: `${MERCH}/sonoridades.png`,
  movimiento:  `${MERCH}/lasdiosas.png`,
  juegos:      `${MERCH}/juegos.png`,
  oraculo:     `${MERCH}/el_oraculo.png`,
};

const stripEslabon = (text) => {
  if (!text) return text;
  const idx = text.indexOf(': ');
  return idx !== -1 ? text.slice(idx + 2) : text;
};

const sanitizeMessage = (value) =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, 460) : '';


const loadImage = (src) =>
  new Promise((resolve, reject) => {
    if (!src) { reject(new Error('Missing src')); return; }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload  = () => resolve(img);
    img.onerror = () => reject(new Error(`Cannot load: ${src}`));
    img.src = src;
  });

const loadFirstAvailable = async (sources = []) => {
  for (const src of sources) {
    if (!src) continue;
    try { return await loadImage(src); } catch (_) {}
  }
  return null;
};

const drawCoverImage = (ctx, img, x, y, w, h) => {
  if (!img) return;
  const ir = img.width / img.height;
  const cr = w / h;
  let sw = img.width, sh = img.height, sx = 0, sy = 0;
  if (ir > cr) { sw = img.height * cr; sx = (img.width - sw) / 2; }
  else          { sh = img.width / cr;  sy = (img.height - sh) / 2; }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
};

const wrapText = (ctx, text, maxWidth) => {
  const words = String(text ?? '').split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const word of words) {
    const trial = current ? `${current} ${word}` : word;
    if (ctx.measureText(trial).width <= maxWidth || !current) { current = trial; }
    else { lines.push(current); current = word; }
  }
  if (current) lines.push(current);
  return lines;
};

const drawOrnateRule = (ctx, left, right, y) => {
  const mid = (left + right) / 2;
  ctx.save();
  ctx.strokeStyle = 'rgba(232,240,252,0.42)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 8]);
  ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(right, y); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(248,232,177,0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(mid - 8, y); ctx.lineTo(mid, y - 8);
  ctx.lineTo(mid + 8, y); ctx.lineTo(mid, y + 8);
  ctx.closePath(); ctx.stroke();
  ctx.restore();
};

const letterSpace = (ctx, pxStr) => { try { ctx.letterSpacing = pxStr; } catch (_) {} };

const toBlob = (canvas) =>
  new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => blob ? resolve(blob) : reject(new Error('Cannot generate blob')),
      'image/png', 0.95
    );
  });

/* ── Main export ─────────────────────────────────────────────────────────── */

// La fecha del regreso la manda el servidor (D-35: el plazo vive en una sola
// fuente y el frontend no lo calcula). Llega como ISO y aquí sólo se da forma.
const formatearRegreso = (iso) => {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  try {
    return new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long' }).format(d);
  } catch {
    return null;
  }
};

export const createMiniverseSouvenirBlob = async ({
  portal = 'grafico',
  step3  = '',
  backgroundUrl = null,
  regresoAt = null,
  // Las formas cuya pregunta vuelve en esa fecha (D-35: un regreso cubre todo
  // lo recorrido desde el anterior), la más reciente primero: se asoman a la
  // izquierda del ícono, detrás (Carlos, 2 dic 2026, noche: «dejamos el icono
  // fijo y a su izquierda se le asoman 1 o 2»).
  iconosDetras = [],
} = {}) => {
  if (typeof document === 'undefined') throw new Error('Requires browser context');

  const W = CANVAS_WIDTH, H = CANVAS_HEIGHT;
  const canvas = document.createElement('canvas');
  canvas.width  = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D context not available');

  const displayName = PORTAL_DISPLAY_NAME[portal] ?? portal;
  const number      = PORTAL_NUMBER[portal] ?? '00';
  const message     = sanitizeMessage(stripEslabon(step3)) || 'El laboratorio registró tu recorrido.';

  const detras = (Array.isArray(iconosDetras) ? iconosDetras : [])
    .filter((p) => p !== portal && PORTAL_ICON_URL[p])
    .slice(0, 2);
  const [bgImg, boletoImg, iconImg, ...iconosAtras] = await Promise.all([
    loadFirstAvailable([backgroundUrl]),
    // WebP: 0,2 MB en vez de 1 MB (auditoría de eficiencia, 4 dic 2026). El PNG queda de respaldo.
    loadFirstAvailable(['/assets/boleto_vintage.webp', '/assets/boleto_vintage.png']),
    loadFirstAvailable([PORTAL_ICON_URL[portal]]),
    ...detras.map((p) => loadFirstAvailable([PORTAL_ICON_URL[p]])),
  ]);

  // ── 1. Poster a full opacity ─────────────────────────────────────────────
  ctx.fillStyle = '#040916';
  ctx.fillRect(0, 0, W, H);
  if (bgImg) drawCoverImage(ctx, bgImg, 0, 0, W, H);

  // ── 2. Panel geometry (boleto is 540×960 → same 9:16 as canvas) ──────────
  const panelW = Math.round(W * 0.88);
  const panelH = Math.round(panelW * (960 / 540));
  const panelX = Math.round((W - panelW) / 2);
  const panelY = Math.round((H - panelH) / 2);
  const cx     = W / 2;

  // ── 3. Boleto frame — straight, no tilt ──────────────────────────────────
  if (boletoImg) {
    ctx.save();
    ctx.shadowColor   = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur    = 40;
    ctx.shadowOffsetY = 16;
    ctx.drawImage(boletoImg, panelX, panelY, panelW, panelH);
    ctx.restore();
  }

  // ── 4. Typography ─────────────────────────────────────────────────────────
  const glow = (blur = 10) => {
    ctx.shadowColor   = 'rgba(0,0,0,0.92)';
    ctx.shadowBlur    = blur;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2;
  };
  const palette = {
    heading:    'rgba(244,230,197,0.97)',
    subheading: 'rgba(220,235,255,0.93)',
    label:      'rgba(234,217,183,0.96)',
    body:       'rgba(241,230,205,0.97)',
    minor:      'rgba(214,192,151,0.88)',
  };

  ctx.textAlign = 'center';

  // Padding proporcional al boleto: 13% top, 10% bottom, 11% horizontal
  const safeTop    = panelY + Math.round(panelH * 0.13);
  const safeBottom = panelY + panelH - Math.round(panelH * 0.10);
  const safeLeft   = panelX + Math.round(panelW * 0.11);
  const safeRight  = panelX + panelW - Math.round(panelW * 0.11);

  let y = safeTop;

  // Title
  glow(14);
  ctx.fillStyle = palette.heading;
  ctx.font = '500 66px “Times New Roman”, Georgia, serif';
  y += 66;
  ctx.fillText('Resonancia Colectiva', cx, y);

  // Subtitle
  y += 70;
  glow(10);
  ctx.fillStyle = palette.subheading;
  ctx.font = '500 42px “Times New Roman”, Georgia, serif';
  letterSpace(ctx, '1.5px');
  ctx.fillText(`MINIVERSO ${number}: ${displayName.toUpperCase()}`, cx, y);
  letterSpace(ctx, '0px');

  // Rule
  y += 44;
  drawOrnateRule(ctx, safeLeft, safeRight, y);

  // TU CONSIGNA
  y += 72;
  glow(12);
  ctx.fillStyle = palette.label;
  ctx.font = '600 50px “Times New Roman”, Georgia, serif';
  letterSpace(ctx, '3px');
  ctx.fillText('TU CONSIGNA', cx, y);
  letterSpace(ctx, '0px');

  // ── 5. Oracular message — flujo natural tras SEDIMENTO ───────────────────
  y += 68;
  glow(8);
  ctx.fillStyle = palette.body;
  ctx.font = 'italic 500 50px “Times New Roman”, Georgia, serif';
  const msgLines = wrapText(ctx, message, (safeRight - safeLeft) * 0.92).slice(0, 7);
  const lineH    = 62;

  msgLines.forEach((line, i) => {
    const prefix = i === 0 ? '“' : '';
    const suffix = i === msgLines.length - 1 ? '”' : '';
    ctx.fillText(`${prefix}${line}${suffix}`, cx, y + i * lineH);
  });

  // ── 6. El recordatorio del regreso ───────────────────────────────────────
  // Aquí vivía un pie que decía "No garantiza continuidad. Solo testifica que
  // estuviste." Se retiró el 18 sep 2026: la ficha pasó a ser justamente la
  // continuidad de quien no deja su WhatsApp, y ese pie la contradecía.
  //
  // El texto va al costado del icono, no debajo: es el espacio que quedaba
  // vacío, y ahí el recordatorio se lee como parte del boleto y no como letra
  // chica. Enuncia el hecho del instrumento —la pregunta vuelve— sin prometerle
  // nada a nadie.
  const regreso = formatearRegreso(regresoAt);
  const ftY = safeBottom - 36;
  drawOrnateRule(ctx, safeLeft, safeRight, ftY - 52);

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur  = 0;

  // ── 7. App icon — esquina inferior derecha, dentro del safe area ──────────
  if (iconImg) {
    const iconSize = 204;
    const iconR    = 52;
    const iconX    = safeRight - iconSize - Math.round(panelW * 0.06);
    const iconY    = safeBottom - iconSize - Math.round(panelH * 0.07);

    // Glow detrás del ícono
    ctx.save();
    ctx.shadowColor   = 'rgba(200,220,255,0.65)';
    ctx.shadowBlur    = 32;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    // Rounded square blanco (iOS style)
    const rr = (x, y, w, h, r) => {
      const s = Math.min(r, w/2, h/2);
      ctx.beginPath();
      ctx.moveTo(x+s,y); ctx.lineTo(x+w-s,y); ctx.quadraticCurveTo(x+w,y,x+w,y+s);
      ctx.lineTo(x+w,y+h-s); ctx.quadraticCurveTo(x+w,y+h,x+w-s,y+h);
      ctx.lineTo(x+s,y+h); ctx.quadraticCurveTo(x,y+h,x,y+h-s);
      ctx.lineTo(x,y+s); ctx.quadraticCurveTo(x,y,x+s,y);
      ctx.closePath();
    };
    // Las que se asoman: detrás y a la izquierda, un poco más chicas y en
    // penumbra; la más lejana se dibuja primero.
    // La penumbra se mide con la franja que se asoma (Carlos, 3 dic 2026: con
    // La escritura detrás, su ícono crema salía como una tarjeta blanca). Un
    // velo fijo solo oscurecía las oscuras: ahora cada una baja hasta la misma
    // penumbra, y las oscuras conservan el velo que se aprobó el 2 dic.
    const ASOMO = 48;
    const claridadDeLaFranja = (img, fraccion) => {
      try {
        const N = 40;
        const c = document.createElement('canvas');
        c.width = N; c.height = N;
        const k = c.getContext('2d');
        k.drawImage(img, 0, 0, N, N);
        const { data } = k.getImageData(0, 0, Math.max(1, Math.round(N * fraccion)), N);
        let suma = 0; let n = 0;
        for (let j = 0; j < data.length; j += 4) {
          if (data[j + 3] < 16) continue;
          suma += 0.2126 * data[j] + 0.7152 * data[j + 1] + 0.0722 * data[j + 2];
          n += 1;
        }
        return n ? suma / n : 0;
      } catch { return 0; }
    };
    const atras = iconosAtras.filter(Boolean);
    for (let i = atras.length - 1; i >= 0; i -= 1) {
      const lado = Math.round(iconSize * (1 - 0.09 * (i + 1)));
      const radio = Math.round(iconR * (lado / iconSize));
      const x = iconX - ASOMO * (i + 1);
      const yAtras = iconY + Math.round((iconSize - lado) / 2);
      const claridad = claridadDeLaFranja(atras[i], ASOMO / lado);
      // La claridad de la franja va de 19 (El cine) a 55 (El sonido) en las
      // seis oscuras y de 141 a 229 en las tres claras (El objeto, La imagen,
      // La escritura): estas bajan al tono de las oscuras. La meta queda por
      // debajo porque el resplandor del ícono de adelante también las aclara.
      const meta = 40 - 10 * i;
      const velo = Math.min(0.82, Math.max(0.14 + 0.14 * i, claridad > meta ? (claridad - meta) / (claridad - 4) : 0));
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetX = -4;
      rr(x, yAtras, lado, lado, radio);
      ctx.fillStyle = 'rgba(10,12,24,0.9)';
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.shadowColor = 'transparent';
      rr(x, yAtras, lado, lado, radio);
      ctx.clip();
      ctx.drawImage(atras[i], x, yAtras, lado, lado);
      ctx.fillStyle = `rgba(4, 6, 16, ${velo.toFixed(3)})`;
      ctx.fillRect(x, yAtras, lado, lado);
      ctx.restore();
    }
    rr(iconX, iconY, iconSize, iconSize, iconR);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.fill();
    ctx.restore();

    // Ícono clipeado al mismo rounded rect
    ctx.save();
    rr(iconX, iconY, iconSize, iconSize, iconR);
    ctx.clip();
    ctx.drawImage(iconImg, iconX, iconY, iconSize, iconSize);
    ctx.restore();

    // El recordatorio, a la izquierda del icono y alineado con él.
    if (regreso) {
      ctx.save();
      ctx.textAlign = 'left';
      glow(6);
      // Dentro del vidrio del boleto: a partir del margen de safeLeft el texto
      // pisaba el borde decorado (Carlos, 2 dic 2026: «se sale del PNG
      // traslúcido»). El borde termina hacia el 7.6 % del ancho del panel.
      const textoX = panelX + Math.round(panelW * 0.155);
      const anchoDisponible = iconX - ASOMO * atras.length - Math.round(panelW * 0.05) - textoX;

      ctx.fillStyle = palette.minor;
      ctx.font = '500 26px “Times New Roman”, Georgia, serif';
      letterSpace(ctx, '2px');
      ctx.fillText('LA PREGUNTA VUELVE', textoX, iconY + 72);
      letterSpace(ctx, '0px');

      ctx.fillStyle = palette.label;
      ctx.font = '600 38px “Times New Roman”, Georgia, serif';
      const lineasFecha = wrapText(ctx, `a partir del ${regreso}`, anchoDisponible).slice(0, 2);
      lineasFecha.forEach((linea, i) => ctx.fillText(linea, textoX, iconY + 126 + i * 44));

      ctx.restore();
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur  = 0;
    }
  }

  return toBlob(canvas);
};

export const downloadBlob = (blob, filename) => {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const url = window.URL.createObjectURL(blob);
  const a   = document.createElement('a');
  a.href = url; a.download = filename; a.rel = 'noopener';
  document.body.append(a);
  a.click(); a.remove();
  window.setTimeout(() => window.URL.revokeObjectURL(url), 0);
};
