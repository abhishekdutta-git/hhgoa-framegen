import { prepareFonts, renderOutput, loadAsset, EXPORT, drawSpacedText, roundedRect, coverSource } from "./render.js";
import { builderClass } from "./classes.js";

const $ = (id) => document.getElementById(id);

const state = {
  img: null,
  fileName: "",
  mode: "frame",
  zoom: 1,
  ox: 0,
  oy: 0,
  name: "",
  stack: "",
};

let renderToken = 0;

/* ---------------- demo sample ---------------- */

function makeSampleBitmap() {
  const c = document.createElement("canvas");
  c.width = 900;
  c.height = 1200;
  const x = c.getContext("2d");
  const sky = x.createLinearGradient(0, 0, 0, c.height);
  sky.addColorStop(0, "#1B3A5C");
  sky.addColorStop(0.45, "#E8875B");
  sky.addColorStop(0.62, "#F6C15A");
  x.fillStyle = sky;
  x.fillRect(0, 0, c.width, c.height);
  const sun = x.createRadialGradient(450, 640, 10, 450, 640, 190);
  sun.addColorStop(0, "rgba(255,240,180,0.95)");
  sun.addColorStop(1, "rgba(255,220,120,0)");
  x.fillStyle = sun;
  x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = "#F8E08E";
  x.beginPath();
  x.arc(450, 655, 95, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = "#14534D";
  x.fillRect(0, 700, c.width, 500);
  const glow = x.createLinearGradient(0, 690, 0, 735);
  glow.addColorStop(0, "rgba(248,224,142,0.85)");
  glow.addColorStop(1, "rgba(248,224,142,0)");
  x.fillStyle = glow;
  x.fillRect(0, 680, c.width, 60);
  for (let i = 0; i < 4; i++) {
    const py = 760 + i * 62;
    x.fillStyle = i % 2 ? "#0E3F3A" : "#1A5C55";
    x.beginPath();
    x.moveTo(0, py);
    x.quadraticCurveTo(c.width / 2, py + 52, c.width, py);
    x.lineTo(c.width, py + 34);
    x.quadraticCurveTo(c.width / 2, py - 18, 0, py + 34);
    x.closePath();
    x.fill();
  }
  x.fillStyle = "#10251F";
  for (const [tx, ty, lean] of [[140, 660, -14], [760, 650, 12], [560, 700, -8]]) {
    x.save();
    x.translate(tx, ty);
    x.rotate((lean * Math.PI) / 180);
    x.beginPath();
    x.moveTo(-8, 0);
    x.quadraticCurveTo(-30, -60, -14, -120);
    x.quadraticCurveTo(0, -80, 6, -120);
    x.quadraticCurveTo(40, -50, 18, 4);
    x.closePath();
    x.fill();
    x.restore();
  }
  return createImageBitmap(c);
}

/* ---------------- decode ---------------- */

let heic2anyPromise = null;

function loadHeic2any() {
  if (window.heic2any) return Promise.resolve(window.heic2any);
  if (heic2anyPromise) return heic2anyPromise;
  heic2anyPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js";
    s.onload = () =>
      window.heic2any ? resolve(window.heic2any) : reject(new Error("heic2any init failed"));
    s.onerror = () => reject(new Error("heic2any script failed to load"));
    document.head.appendChild(s);
  });
  return heic2anyPromise;
}

async function decodeHeic(file, onBusy) {
  onBusy(true);
  try {
    const heic2any = await loadHeic2any();
    const out = await heic2any({ blob: file, toType: "image/png", quality: 1 });
    return await createImageBitmap(Array.isArray(out) ? out[0] : out);
  } finally {
    onBusy(false);
  }
}

function looksLikeHeic(file) {
  return /\.(heic|heif|hif)$/i.test(file.name);
}

async function fileToBitmap(file) {
  if (looksLikeHeic(file)) {
    return decodeHeic(file, setBusy);
  }
  return createImageBitmap(file, { imageOrientation: "from-image" });
}

/* ---------------- render preview ---------------- */

const PREVIEW_W = 720;

async function computePreview() {
  const canvas = $("preview");
  await renderOutput(canvas, state.mode, state.img, cropState(), profile(), PREVIEW_W);
}

function cropState() {
  return { z: state.zoom, ox: state.ox, oy: state.oy };
}

function profile() {
  const cls = builderClass(state.name, state.stack);
  return { name: state.name, stack: state.stack, className: cls };
}

function refresh() {
  const t = ++renderToken;
  computePreview().then(() => {
    if (t !== renderToken) renderToken = t;
  });
}

/* ---------------- UI wiring ---------------- */

function setBusy(on) {
  $("dropzone").classList.toggle("busy", on);
}

function showEditor() {
  $("step-upload").classList.add("hidden");
  $("step-edit").classList.remove("hidden");
  $("btn-reset").classList.remove("hidden");
  $("step-edit").scrollIntoView({ block: "start", behavior: "smooth" });
}

async function handleFile(file) {
  if (!file || !/^image\//.test(file.type) && !looksLikeHeic(file)) return;
  try {
    const bmp = await fileToBitmap(file);
    state.img = bmp;
    state.fileName = file.name;
    state.zoom = 1;
    state.ox = 0;
    state.oy = 0;
    showEditor();
    refresh();
  } catch (e) {
    showError("Couldn't read that photo — try a JPG, PNG or HEIC.");
  }
}

function showError(msg) {
  $("upload-msg").textContent = msg;
  $("upload-msg").classList.remove("hidden");
}

function bindUpload() {
  const input = $("file");
  const dz = $("dropzone");
  dz.addEventListener("click", () => input.click());
  input.addEventListener("change", () => handleFile(input.files[0]));
  ["dragover", "dragenter"].forEach((ev) =>
    dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add("drag"); })
  );
  ["dragleave", "drop"].forEach((ev) =>
    dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove("drag"); })
  );
  dz.addEventListener("drop", (e) => handleFile(e.dataTransfer.files[0]));
  $("btn-sample").addEventListener("click", async () => {
    state.img = await makeSampleBitmap();
    showEditor();
    refresh();
  });
}

function bindMode() {
  for (const m of ["frame", "card"]) {
    $(`mode-${m}`).addEventListener("click", () => {
      state.mode = m;
      $("mode-frame").classList.toggle("active", m === "frame");
      $("mode-card").classList.toggle("active", m === "card");
      refresh();
    });
  }
}

function bindControls() {
  $("in-name").addEventListener("input", (e) => {
    state.name = e.target.value;
    updateClassPreview();
    refresh();
  });
  $("in-stack").addEventListener("input", (e) => {
    state.stack = e.target.value;
    updateClassPreview();
    refresh();
  });
  $("zoom").addEventListener("input", (e) => {
    state.zoom = parseFloat(e.target.value);
    $("zoom-val").textContent = `${state.zoom.toFixed(2)}\u00D7`;
    refresh();
  });
}

function updateClassPreview() {
  const cls = builderClass(state.name, state.stack);
  $("class-name").textContent = `${cls.label} \u00B7 ${cls.tierTag}`;
}

/* ---------------- drag to reposition ---------------- */

function bindDrag() {
  const canvas = $("preview");
  let dragging = false;
  let lastX = 0, lastY = 0;

  canvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add("dragging");
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!dragging || !state.img) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    const size = EXPORT[state.mode];
    const iw = state.img.naturalWidth || state.img.width;
    const ih = state.img.naturalHeight || state.img.height;
    const r = coverSource(iw, ih, size.w, size.h, state.zoom, 0, 0);
    const sx = (dx * size.w) / canvas.clientWidth;
    const sy = (dy * size.h) / canvas.clientHeight;
    const fx = (sx / r.s) / (iw - size.w / r.s);
    const fy = (sy / r.s) / (ih - size.h / r.s);
    state.ox = Math.max(-0.5, Math.min(0.5, state.ox + fx));
    state.oy = Math.max(-0.5, Math.min(0.5, state.oy + fy));
    refresh();
  });
  const end = (e) => {
    dragging = false;
    canvas.classList.remove("dragging");
  };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
}

/* ---------------- export / download / share ---------------- */

async function exportBlob() {
  const canvas = document.createElement("canvas");
  await renderOutput(canvas, state.mode, state.img, cropState(), profile());
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("export failed"))), "image/png"));
}

function slug() {
  const n = state.name.trim().replace(/\s+/g, "-").toLowerCase() || "builder";
  return `HH-Goa-2026-${n}.png`;
}

function bindActions() {
  $("btn-download").addEventListener("click", async () => {
    const blob = await exportBlob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = slug();
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  });

  $("btn-share").addEventListener("click", async () => {
    const blob = await exportBlob();
    const modeName = state.mode === "frame" ? "PFP frame" : "Builder ID card";
    const site = `${location.origin}${location.pathname}`;
    const text = `Turned my photo into an HH Goa 2026 ${modeName} \u{1F334}\n\n#FrameInGoa \u2014 make yours in seconds: ${site}`;
    const file = new File([blob], slug(), { type: "image/png" });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      const shareOutcome = await Promise.race([
        navigator.share({ files: [file], text }).then(
          () => "ok",
          (e) => "err:" + e.name
        ),
        new Promise((res) => setTimeout(() => res("timeout"), 2000)),
      ]);
      if (shareOutcome === "ok") return;
      if (shareOutcome === "err:AbortError") return;
    }

    let copied = false;
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      copied = true;
    } catch (e) {
      try {
        await navigator.clipboard.writeText(text);
      } catch (_) {}
    }

    const intent = `https://x.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(intent, "_blank", "noopener");

    $("share-note").innerHTML = copied
      ? `Image copied to clipboard \u2014 in X, paste it into the composer (Ctrl/Cmd+V) to attach, or ` +
        `<a href="${intent}" target="_blank" rel="noopener">open the pre-filled tweet</a> and the caption is ready (just re-attach the downloaded image).`
      : `Caption copied. In X, attach the downloaded image and paste the caption \u2014 or ` +
        `<a href="${intent}" target="_blank" rel="noopener">open the pre-filled tweet</a>.`;
  });

  $("btn-reset").addEventListener("click", () => {
    $("step-upload").classList.remove("hidden");
    $("step-edit").classList.add("hidden");
  });
}

/* ---------------- boot ---------------- */

async function boot() {
  await prepareFonts();
  bindUpload();
  bindMode();
  bindControls();
  bindDrag();
  bindActions();
  updateClassPreview();
}

boot();