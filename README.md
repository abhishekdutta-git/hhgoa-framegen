# FrameGoa — HH Goa 2026 Frame / ID Card Generator

Shortlisting task submission for Hacker House Goa 2026.

Upload a photo and instantly get a branded HH Goa 2026 graphic — a **PFP frame** or a **Builder ID card** — with 1-click download and 1-click Share to X (`#FrameInGoa`).

## Features
- JPG / PNG / WebP / **HEIC (iPhone)** upload, decoded fully in-browser
- Format A — PFP frame: 1:1 branded overlay around your photo
- Format B — Builder ID card: photo + name + stack + generated builder class (e.g. "Feni Thread · Class II")
- Handles any crop / aspect ratio: auto cover-crop, plus drag-to-reposition and zoom slider (no manual pre-crop needed)
- Download as PNG
- Share to X: native share sheet with the image attached (mobile), clipboard image + pre-filled tweet fallback (desktop), caption with #FrameInGoa
- No login, no signup, no server — everything runs client-side on Canvas
- Mobile-first layout

## Run locally
```
python -m http.server 8123
```
then open http://localhost:8123

## Structure
- `index.html`, `css/style.css` — app shell
- `js/app.js` — upload, HEIC decode (heic2any), crop controls, download/share
- `js/render.js` — canvas rendering for both formats
- `js/classes.js` — deterministic builder-class generator
- `assets/` — brand assets (wordmark, clock badge) from hhgoa.com

Deadline: 11:59 pm, 13 Aug 2026 · Made for #FrameInGoa