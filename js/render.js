export const BRAND = {
  green: "#0B6839",
  greenLight: "#0D7A44",
  greenDeep: "#07522D",
  yellow: "#FEE101",
  yellowDim: "#EDD723",
  ink: "#0A0A0A",
  white: "#FFFFFF",
};

export const EXPORT = {
  frame: { w: 1200, h: 1200 },
  card: { w: 1080, h: 1528 },
};

const FONT_G = `'Imbue', serif`;
const FONT_M = `'Victor Mono', monospace`;

const FONT_LOAD = [
  `700 120px ${FONT_G}`,
  `600 80px ${FONT_G}`,
  `600 34px ${FONT_G}`,
  `700 44px ${FONT_M}`,
  `700 26px ${FONT_M}`,
  `700 22px ${FONT_M}`,
  `400 18px ${FONT_M}`,
];

export async function prepareFonts() {
  await Promise.all(FONT_LOAD.map((f) => document.fonts.load(f)));
}

const assetCache = new Map();
export function loadAsset(src) {
  if (!assetCache.has(src)) {
    assetCache.set(
      src,
      new Promise((resolve, reject) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      })
    );
  }
  return assetCache.get(src);
}

export function drawSpacedText(ctx, text, x, y, opts = {}) {
  const { font, color, spacing = 0, align = "center", maxWidth = Infinity } = opts;
  ctx.font = font;
  ctx.fillStyle = color;
  const chars = String(text);
  let width = 0;
  const widths = [];
  for (const ch of chars) {
    const w = ctx.measureText(ch).width;
    widths.push(w);
    width += w;
  }
  width += spacing * Math.max(0, chars.length - 1);
  let cursor = align === "center" ? x - width / 2 : align === "right" ? x - width : x;
  for (let i = 0; i < chars.length; i++) {
    if (cursor < x + width) ctx.fillText(chars[i], cursor, y);
    cursor += widths[i] + spacing;
  }
  return width;
}

export function roundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function coverSource(srcW, srcH, dstW, dstH, z, ox, oy) {
  const s0 = Math.max(dstW / srcW, dstH / srcH);
  const s = s0 * z;
  const sw = dstW / s;
  const sh = dstH / s;
  const maxX = Math.max(0, (srcW - sw) / 2);
  const maxY = Math.max(0, (srcH - sh) / 2);
  const sx = Math.min(maxX, Math.max(-maxX, ox * maxX)) + maxX;
  const sy = Math.min(maxY, Math.max(-maxY, oy * maxY)) + maxY;
  return { sx, sy, sw, sh, s };
}

function drawCover(ctx, img, x, y, w, h, z, ox, oy) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const r = coverSource(iw, ih, w, h, z, ox, oy);
  ctx.drawImage(img, r.sx, r.sy, r.sw, r.sh, x, y, w, h);
}

function drawCircularPhoto(ctx, img, cx, cy, r, z, ox, oy) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  drawCover(ctx, img, cx - r, cy - r, r * 2, r * 2, z, ox, oy);
  ctx.restore();
}

function drawRoundedPhoto(ctx, img, x, y, w, h, r, z, ox, oy) {
  ctx.save();
  roundedRect(ctx, x, y, w, h, r);
  ctx.clip();
  drawCover(ctx, img, x, y, w, h, z, ox, oy);
  ctx.restore();
}

function cornerTicks(ctx, x, y, w, h, len, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  const corners = [
    [x, y, 1, 1],
    [x + w, y, -1, 1],
    [x, y + h, 1, -1],
    [x + w, y + h, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * len, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + dy * len);
    ctx.stroke();
  }
}

function bgFill(ctx, w, h, stopBottom) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, BRAND.greenLight);
  g.addColorStop(1, stopBottom || BRAND.greenDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/* ------------------------------------------------------------------ */
/* FORMAT A - PFP frame                                                */
/* ------------------------------------------------------------------ */

export async function renderFrame(ctx, size, img, crop) {
  const { w, h } = size;
  bgFill(ctx, w, h);
  const glow = ctx.createRadialGradient(w / 2, h * 0.42, 100, w / 2, h * 0.42, w * 0.62);
  glow.addColorStop(0, "rgba(254,225,1,0.14)");
  glow.addColorStop(1, "rgba(254,225,1,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const wordmark = await loadAsset("assets/Hacker house.png");
  const badge = await loadAsset("assets/2-47.svg");

  const ww = w * 0.60;
  const wh = ww * (wordmark.naturalHeight / wordmark.naturalWidth);
  ctx.drawImage(wordmark, (w - ww) / 2, h * 0.034, ww, wh);

  drawSpacedText(ctx, "GOA, INDIA  ·  28\u201331 OCT 2026", w / 2, h * 0.197, {
    font: `700 ${Math.round(h * 0.0195)}px ${FONT_M}`,
    color: BRAND.yellow,
    spacing: h * 0.0042,
  });

  const badgeW = w * 0.107;
  const badgeH = badgeW * (badge.naturalHeight / badge.naturalWidth);
  ctx.drawImage(badge, w - badgeW - w * 0.038, h * 0.04, badgeW, badgeH);
  drawSpacedText(ctx, "2:47 PM", w - badgeW - w * 0.038, h * 0.04 + badgeH + h * 0.02, {
    font: `700 ${Math.round(h * 0.012)}px ${FONT_M}`,
    color: BRAND.yellowDim,
    align: "right",
    spacing: h * 0.003,
  });

  const cx = w / 2;
  const cy = h * 0.53;
  const r = w * 0.285;

  const sunGlow = ctx.createRadialGradient(cx, h * 0.3, 10, cx, h * 0.3, r * 1.25);
  sunGlow.addColorStop(0, "rgba(254,225,1,0.55)");
  sunGlow.addColorStop(1, "rgba(254,225,1,0)");
  ctx.fillStyle = sunGlow;
  ctx.fillRect(cx - r * 1.25, h * 0.3 - r * 1.25, r * 2.5, r * 2.5);

  ctx.fillStyle = BRAND.yellow;
  ctx.beginPath();
  ctx.arc(cx, h * 0.285, r * 0.17, 0, Math.PI * 2);
  ctx.fill();

  drawCircularPhoto(ctx, img, cx, cy, r, crop.z, crop.ox, crop.oy);

  ctx.strokeStyle = BRAND.yellow;
  ctx.lineWidth = h * 0.0105;
  ctx.setLineDash([h * 0.02, h * 0.016]);
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.055, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  drawSpacedText(ctx, "THE ROAD TO 247", w / 2, h * 0.945, {
    font: `700 ${Math.round(h * 0.016)}px ${FONT_M}`,
    color: BRAND.white,
    spacing: h * 0.006,
  });

  ctx.fillStyle = BRAND.yellow;
  ctx.font = `${600} ${Math.round(h * 0.071)}px ${FONT_G}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("#FRAMEINGOA", w / 2, h * 0.988);

  cornerTicks(ctx, w * 0.017, h * 0.017, w * 0.966, h * 0.966, w * 0.035, h * 0.006, BRAND.yellow);
  ctx.strokeStyle = BRAND.yellow;
  ctx.lineWidth = h * 0.0032;
  ctx.strokeRect(w * 0.017, h * 0.017, w * 0.966, h * 0.966);
}

/* ------------------------------------------------------------------ */
/* FORMAT B - Builder ID card                                          */
/* ------------------------------------------------------------------ */

export async function renderCard(ctx, size, img, crop, profile) {
  const { w, h } = size;
  bgFill(ctx, w, h);

  const glow = ctx.createRadialGradient(w / 2, 0, 50, w / 2, 0, w * 0.75);
  glow.addColorStop(0, "rgba(254,225,1,0.20)");
  glow.addColorStop(1, "rgba(254,225,1,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const wordmark = await loadAsset("assets/Hacker house.png");
  const badge = await loadAsset("assets/2-47.svg");

  const badgeW = w * 0.105;
  const badgeH = badgeW * (badge.naturalHeight / badge.naturalWidth);
  ctx.drawImage(badge, w * 0.045, h * 0.032, badgeW, badgeH);

  const ww = w * 0.50;
  const wh = ww * (wordmark.naturalHeight / wordmark.naturalWidth);
  ctx.drawImage(wordmark, (w - ww) / 2, h * 0.026, ww, wh);

  drawSpacedText(ctx, "28\u201331 OCT 2026", w - w * 0.045, h * 0.062, {
    font: `700 ${Math.round(h * 0.0135)}px ${FONT_M}`,
    color: BRAND.yellow,
    align: "right",
    spacing: h * 0.002,
  });

  drawSpacedText(ctx, "OFFICIAL BUILDER ID \u00B7 HH GOA 2026", w / 2, h * 0.132, {
    font: `700 ${Math.round(h * 0.013)}px ${FONT_M}`,
    color: BRAND.yellowDim,
    spacing: h * 0.0045,
  });

  ctx.strokeStyle = "rgba(254,225,1,0.5)";
  ctx.lineWidth = h * 0.0018;
  ctx.beginPath();
  ctx.moveTo(w * 0.14, h * 0.148);
  ctx.lineTo(w * 0.86, h * 0.148);
  ctx.stroke();

  const px = w * 0.215, py = h * 0.175, pwh = w * 0.57;
  const photoR = w * 0.028;

  ctx.fillStyle = BRAND.yellow;
  roundedRect(ctx, px - w * 0.009, py - w * 0.009, pwh + w * 0.018, pwh + w * 0.018, photoR + w * 0.009);
  ctx.fill();

  drawRoundedPhoto(ctx, img, px, py, pwh, pwh, photoR, crop.z, crop.ox, crop.oy);

  drawSpacedText(ctx, "GOA, INDIA  \u00B7  THE ROAD TO 247", w / 2, h * 0.605, {
    font: `700 ${Math.round(h * 0.0135)}px ${FONT_M}`,
    color: BRAND.white,
    spacing: h * 0.0035,
  });

  let nameFont = Math.round(h * 0.0305);
  ctx.font = `700 ${nameFont}px ${FONT_M}`;
  while (ctx.measureText(profile.name || "HH BUILDER").width > w * 0.86 && nameFont > 14) {
    nameFont -= 1;
    ctx.font = `700 ${nameFont}px ${FONT_M}`;
  }
  drawSpacedText(ctx, profile.name || "HH BUILDER", w / 2, h * 0.672, {
    font: `700 ${nameFont}px ${FONT_M}`,
    color: BRAND.white,
    spacing: h * 0.0015,
  });

  drawSpacedText(ctx, String(profile.stack || "builder").toUpperCase(), w / 2, h * 0.715, {
    font: `700 ${Math.round(h * 0.018)}px ${FONT_M}`,
    color: BRAND.yellow,
    spacing: h * 0.0025,
    maxWidth: w * 0.8,
  });

  const cls = profile.className || { label: "", tierTag: "" };
  ctx.fillStyle = BRAND.ink;
  roundedRect(ctx, w * 0.16, h * 0.765, w * 0.68, h * 0.052, h * 0.026);
  ctx.fill();
  const chipY = h * 0.765 + h * 0.032;
  drawSpacedText(ctx, cls.tierTag, w * 0.78, chipY, {
    font: `700 ${Math.round(h * 0.0145)}px ${FONT_M}`,
    color: BRAND.yellow,
    align: "right",
    spacing: h * 0.002,
  });
  drawSpacedText(ctx, cls.label, w * 0.36, chipY, {
    font: `700 ${Math.round(h * 0.0205)}px ${FONT_M}`,
    color: BRAND.white,
    spacing: h * 0.0018,
    maxWidth: w * 0.55,
  });

  ctx.fillStyle = "rgba(254,225,1,0.10)";
  ctx.font = `${600} ${Math.round(h * 0.10)}px ${FONT_G}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("\u201C247\u201D", w / 2, h * 0.90);

  ctx.font = `700 ${Math.round(h * 0.013)}px ${FONT_M}`;
  drawSpacedText(ctx, "HACKER HOUSE GOA 2026 \u00B7 2:47PM STUDIO", w / 2, h * 0.955, {
    font: `700 ${Math.round(h * 0.013)}px ${FONT_M}`,
    color: BRAND.white,
    spacing: h * 0.004,
  });

  const bandY = h * 0.966;
  ctx.fillStyle = BRAND.ink;
  ctx.fillRect(0, bandY, w, h - bandY);
  ctx.fillStyle = BRAND.yellow;
  ctx.fillRect(0, bandY, w, h * 0.0038);

  drawSpacedText(ctx, "GOA, INDIA \u00B7 28\u201331 OCT 2026", w / 2, h * 0.978, {
    font: `700 ${Math.round(h * 0.0125)}px ${FONT_M}`,
    color: "rgba(255,255,255,0.85)",
    spacing: h * 0.0035,
  });
  drawSpacedText(ctx, "#FRAMEINGOA", w / 2, h * 0.997, {
    font: `700 ${Math.round(h * 0.0175)}px ${FONT_M}`,
    color: BRAND.yellow,
    spacing: h * 0.004,
  });

  cornerTicks(ctx, w * 0.018, h * 0.011, w * 0.964, h * 0.962, w * 0.03, h * 0.0035, BRAND.yellow);
  ctx.strokeStyle = BRAND.yellow;
  ctx.lineWidth = h * 0.0018;
  ctx.strokeRect(w * 0.018, h * 0.011, w * 0.964, h * 0.962);
}

export async function renderOutput(canvas, mode, img, crop, profile, targetWidth) {
  const size = EXPORT[mode];
  const scale = targetWidth ? targetWidth / size.w : 1;
  canvas.width = Math.round(size.w * scale);
  canvas.height = Math.round(size.h * scale);
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  if (mode === "frame") await renderFrame(ctx, size, img, crop);
  else await renderCard(ctx, size, img, crop, profile);
  return canvas;
}