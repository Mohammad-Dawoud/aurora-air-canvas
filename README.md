# Air Canvas · الرسم في الهواء

[اقرأ التوثيق بالعربية](README.ar.md)

<div align="center">

![Aurora Air Canvas Banner](https://img.shields.io/badge/Aurora-Air%20Canvas-00f0ff?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0id2hpdGUiIGQ9Ik03IDJhMiAyIDAgMCAwLTIgMnYxNmEyIDIgMCAwIDAgMiAyaDEwYTIgMiAwIDAgMCAyLTJWNGEyIDIgMCAwIDAtMi0ySDd6Ii8+PC9zdmc+)
![MediaPipe](https://img.shields.io/badge/MediaPipe-Hands-4285F4?style=for-the-badge&logo=google)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)
![Status](https://img.shields.io/badge/Status-Active-brightgreen?style=for-the-badge)

**Draw in the air using AI-powered hand tracking.**

Air Canvas is the educational edition of [Aurora Air Canvas](https://github.com/shard-c6/aurora-air-canvas), built for a school science exhibition.

[Live Demo](#) · [Report Bug](../../issues) · [Request Feature](../../issues)

</div>

---

## 🎯 What is this?

Aurora Air Canvas turns your webcam into a touchless drawing tablet. Using **Google MediaPipe Hands** running entirely in the browser, it tracks your hand in real time and maps gestures to drawing actions — draw in the air by pinching your thumb and index finger, erase with four fingers raised and the thumb folded, select colours with your index finger, and clear the canvas with an open palm.

Built with a **glassmorphic dark-mode HUD**, a solid-colour pen, geometric tools, and smooth anti-aliased line rendering — no native app, no backend, no dependencies to install.

---

## ✨ Features

- 🌐 **Arabic and English** — the interface opens in Arabic with right-to-left layout. Change the language in **Settings**. The app remembers the preference where browser storage is available.
- 🎓 **Gesture guide and About the project** — illustrated hand poses and a student-friendly explanation of the camera, model, geometry, and drawing layers
- 🖐️ **Real-time single-hand tracking** via MediaPipe Hands (WebAssembly, runs fully in-browser)
- ✏️ **Freehand Pen** — a solid-colour stroke with rounded ends and joins
- 📐 **Geometric shapes** — Straight Line, Rectangle, Square, Circle, and Triangle, with a live outline preview
- 🎨 **10 brush colours** — Cyan, Purple, Green, White, Red, Black, Blue, Yellow, Orange, and Violet
- 4️⃣ **Four-finger eraser** — extend four fingers with the thumb folded
- 📏 **Adjustable brush and eraser sizes** — use the toolbar controls
- 🖐️ **Open-palm clear** — hold all five fingers open for 2 seconds to clear the canvas; undo can restore it
- ↩️ **Undo / Redo** for strokes, shapes, erasing, and clearing
- 💾 **Export to PNG** — downloads your artwork as a transparent PNG
- 📷 **Camera / Whiteboard modes** — toggle between live video and a white background
- 🖱️ **Mouse & touch fallback** — draw with mouse or finger on touchscreen without camera
- ⌨️ **Keyboard shortcuts** — `Z` undo, `Y` redo, `C` clear, `S` save, `W` toggle whiteboard
- 📊 **Live FPS & diagnostics HUD** — engine speed, brush size, active gesture display

---

## 🖐️ Gesture Reference

| Hand Gesture | Action |
|---|---|
| 🤏 Pinch (thumb + index finger) | **Draw** |
| ☝️ Index finger up (alone) | **Move cursor / select colour** by hovering over a palette colour for 850 ms (default) |
| 4️⃣ Four fingers up (thumb folded) | **Erase** |
| ✊ Closed fist | **Idle** — stop drawing, erasing and selecting |
| 🖐️ All five fingers extended for 2 seconds | **Clear** entire canvas (undo available) |

> These gestures apply to the customised web version. Palette colours support hand-controlled selection. The other toolbar controls use the mouse, touch, or supported keyboard shortcuts.

---

## Drawing tools

Choose **Freehand Pen** for solid-colour strokes, or open **Shapes** and choose an outline tool. Set the colour and pen size before drawing. The ten swatches sit in a single row at the top.

- **Hand** — pinch to set the start, move while pinching to preview the shape, then release to place it.
- **Mouse or touchscreen** — press, drag, and release on the canvas.
- **Colour palette** — use a raised index finger to hold over a swatch for 850 ms by default, or click or tap it. Adjust the dwell duration under **Settings**.

Shapes can be partially erased. Each outline is a single undoable operation. Camera and Whiteboard modes share the same artwork. PNG export includes the committed drawing layer and has a transparent background.

---

## 🚀 Quick Start

No build step. No npm install. Just open in a browser.

### Option 1 — Local server (recommended)

```bash
git clone https://github.com/Mohammad-Dawoud/aurora-air-canvas.git
cd aurora-air-canvas
python -m http.server 9011 --bind 127.0.0.1 --directory web
# Open http://127.0.0.1:9011
```

### Option 2 — Any static host

Drop the `web/` folder onto [GitHub Pages](https://pages.github.com/), [Vercel](https://vercel.com/), [Netlify](https://netlify.com/), or [Surge](https://surge.sh/) — it works with zero configuration.

> **Camera permissions required.** The browser will prompt for webcam access when you click "Initialize Camera Feed". MediaPipe and its model assets load from jsDelivr, and Lucide icons load from unpkg when those resources are not cached. The web app processes camera frames in the browser and has no video upload step for hand tracking. The Cairo font is served with the app.

---

## 🗂️ Project Structure

```
aurora-air-canvas/
├── web/                        # ← Deploy this folder
│   ├── index.html              # App shell & HUD markup
│   ├── app.js                  # Core engine: tracking, gestures, drawing and history
│   ├── i18n.js                 # Arabic and English UI text
│   ├── assets/                 # SVGs, Cairo font, and font licence
│   └── style.css               # Glassmorphic design system
│
├── hand_tracking/
│   └── hand_tracker.py         # Python/OpenCV MediaPipe tracker (standalone)
├── gesture_engine/
│   └── gestures.py             # Python gesture state machine
├── drawing_engine/
│   └── canvas.py               # Python canvas layer manager
├── recognition/
│   ├── model.py                # CNN architecture (A–Z classifier)
│   └── preprocess.py           # Image preprocessing pipeline
├── ui/
│   └── hud.py                  # Python OpenCV HUD renderer
├── scripts/
│   └── train_emnist.py         # EMNIST CNN training script
├── models/                     # Trained model weights (gitignored)
├── exports/                    # Saved canvas exports
├── requirements.txt            # Python dependencies
└── README.md
```

---

## 🏗️ Architecture

### Web App (Browser)

```
Camera video stream
        │ frame (up to 30 processing FPS)
        ▼
  Hands.send(videoFrame)
        │ landmarks [21 points × {x,y,z}]
        ▼
  onHandTrackingResults()
   ├─ detectFingerStates()    → which fingers are extended?
   ├─ pinch distance calc     → thumb tip ↔ index tip distance
   ├─ Gesture state machine   → DRAW / ERASE / SELECT / CLEAR / IDLE
   └─ renderHandOverlay()     → hand landmarks and cursor on separate overlay
        │
        ▼
  paintAt()                  → dispatches the pen, eraser, or shape tool
        ├─ drawSegment()      → solid stroke on the drawing canvas
        └─ updateShape()      → outline on the preview canvas
            finishShape()    → single shape operation on the drawing canvas
```

### Gesture Priority (highest → lowest)

```
Four fingers extended:
  thumb extended → CLEAR (hold 2s)
  thumb folded   → ERASE
  thumb uncertain → IDLE
Otherwise:
  DRAW (thumb–index pinch) → SELECT (index alone) → IDLE
```

> **Why distinguish thumb states?** With four fingers extended, a clearly folded thumb activates the eraser and a clearly extended thumb enables the two-second clear countdown. An uncertain thumb position is treated as idle to reduce accidental erasing or clearing.

---

## 🛠️ Original Python desktop app (optional)

The `web/` folder is fully self-contained. The Python modules are the original optional standalone desktop app. They use OpenCV for rendering and have their own setup and alphabet recogniser. This edition's Arabic UI, illustrations, and web drawing enhancements apply to the browser app.

### Setup

```bash
python -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python main.py
```

> Requires Python 3.10 or 3.11 for best MediaPipe + TensorFlow compatibility.

### Train the Alphabet Recogniser

```bash
python scripts/train_emnist.py --epochs 12
# Quick smoke test:
python scripts/train_emnist.py --epochs 1 --limit-train 5000
```

After training, start the Python app with `python main.py` and press `Space` or `R` to classify a drawn letter.

---

## 🎨 Design System

The UI is built with a custom CSS design system — no frameworks, no Tailwind.

| Token | Value |
|---|---|
| Background | `#0a0a0f` |
| Glass panels | `rgba(18,18,29,0.55)` + `backdrop-filter: blur(20px)` |
| Neon Cyan | `rgb(0, 240, 255)` |
| Neon Purple | `rgb(255, 85, 210)` |
| Neon Green | `rgb(125, 255, 90)` |
| Arabic UI | Cairo |
| English UI | Inter or a system sans-serif |

The drawing layer uses solid colours and rounded strokes. Shape previews and hand landmarks use their own canvas layers.

---

## 📋 Keyboard Shortcuts

| Key | Action |
|---|---|
| `Z` | Undo last drawing action |
| `Y` | Redo drawing action |
| `C` | Clear canvas |
| `S` | Export PNG |
| `W` | Toggle whiteboard / camera mode |

---

## 🗺️ Roadmap

- [ ] Multi-hand support (one hand draws, other controls tools)
- [ ] Radial gesture menu for brush style and opacity
- [ ] On-device user adaptation (personalise gesture thresholds after calibration)
- [ ] Word-level recognition using a sequence model
- [ ] Left/right hand toggle for stricter thumb detection
- [ ] Sound cues for gesture events
- [ ] Recording mode — export a timelapse of the canvas

---

## 🤝 Contributing

Contributions, issues and feature requests are welcome!

1. Fork the repo
2. Create your branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m 'feat: add your feature'`
4. Push: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for more information.

---

## 🙏 Acknowledgements

- [Google MediaPipe](https://mediapipe.dev/) — hand landmark detection models
- [Lucide Icons](https://lucide.dev/) — icon library
- [jsDelivr](https://www.jsdelivr.com/) — CDN for MediaPipe WASM bundles
- [Aurora Air Canvas by shard-c6](https://github.com/shard-c6/aurora-air-canvas) — original MIT-licensed project
- [Cairo](https://github.com/google/fonts/tree/main/ofl/cairo) — bundled Arabic font under the [SIL Open Font License](web/assets/cairo-OFL.txt)

---

<div align="center">
Made with ☕ and computer vision

⭐ Star this repo if it saved you some time!
</div>
