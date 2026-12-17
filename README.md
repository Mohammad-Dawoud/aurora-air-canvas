# Air Canvas · الرسم في الهواء

[اقرأ التوثيق بالعربية](README.ar.md)

[Live Demo](https://aircanvasar.netlify.app/)

[Download the Windows offline bundle](https://github.com/Mohammad-Dawoud/aurora-air-canvas/releases/download/v1.2.0/Air-Canvas-v1.2.0-Offline.zip) · [Release notes and SHA-256](https://github.com/Mohammad-Dawoud/aurora-air-canvas/releases/tag/v1.2.0)

<div align="center">

<img src="web/assets/logo.svg" alt="Air Canvas logo" width="64">

**Draw in the air using AI-powered hand tracking.**

Air Canvas is the educational edition of [Aurora Air Canvas](https://github.com/shard-c6/aurora-air-canvas), built for a school science exhibition.

[Report a bug or request a feature](../../issues)

</div>

---

![Air Canvas v1.1.0 running in English](docs/screenshots/air-canvas-v1.1-en.png)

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
| ☝️ Index finger up (alone) | **Move cursor / choose a colour, drawing tool or size step** by holding over its button for 850 ms (default) |
| 4️⃣ Four fingers up (thumb folded) | **Erase** |
| ✊ Closed fist | **Idle** — stop drawing, erasing and selecting |
| 🖐️ All five fingers extended for 2 seconds | **Clear** entire canvas (undo available) |

> These gestures apply to the customised web version. The ten colours, six drawing tools, and four size buttons support hand-controlled selection. Camera, history, export, and information controls use the mouse, touch, or supported keyboard shortcuts.

---

## Drawing tools

Choose **Freehand Pen** for solid-colour strokes, or select an outline tool directly beside the palette. The header presents save and edit commands as icons, and display controls with icons and text. The ten swatches, six drawing tools and size controls sit below it. Start the camera in the centre of the canvas and stop it in the bottom-right corner.

- **Hand** — pinch to set the start, move while pinching to preview the shape, then release to place it.
- **Mouse or touchscreen** — press, drag, and release on the canvas.
- **Dwell selection** — hold the index cursor over a colour, drawing tool or size step for 850 ms by default. Move away and return to apply another step. Adjust the dwell duration under **Settings**. Pen size starts at 8 px and changes by 1 px. Eraser size starts at 84 px and changes by 4 px. Hand erasing follows the middle finger’s landmark 11.

Shapes can be partially erased. Each outline is a single undoable operation. Camera and Whiteboard modes share the same artwork. PNG export includes the committed drawing layer and has a transparent background.

---

## 🚀 Quick Start

The web edition runs offline from the first visit. The repository includes the model, WebAssembly, icons and font. Python 3.10 or later is needed only to run the supplied local HTTP server. The launcher uses Python’s standard library.

### Run on Windows

1. Extract or copy the entire project folder to the computer. Keep the location of the launcher, the web folder and the scripts folder relative to one another.
2. Double-click [Start-Air-Canvas.bat](Start-Air-Canvas.bat). The launcher opens [Air Canvas on port 9011](http://127.0.0.1:9011/) in your default browser after the server responds.
3. Leave the launcher window open while you work. Press Ctrl+C to stop the server.
4. If port 9011 is in use, the launcher reports the conflict. To use another port, open a terminal in the project folder and run `.\Start-Air-Canvas.bat --port 9012`.

From a terminal on other platforms, run:

~~~sh
python3 scripts/serve_air_canvas.py
~~~

Use a current Chrome or Edge with WebGL and WebAssembly enabled. Select **Start camera** and allow access only when you want gesture control. The browser requires a secure context for the camera. Use the loopback HTTP link locally or HTTPS when hosted. Mouse and touch drawing work without camera access.

See the [Arabic Windows launcher guide](RUN-LOCAL.ar.md) for the local development copy. The ZIP includes the local server and the files needed to start without internet access.

### Install and use offline

Open Air Canvas once over HTTPS or loopback and wait for **Ready for offline use** before disconnecting. In **Settings**, choose **Install app** when the browser supports a prompt, or **Installation steps** for manual instructions. An available update waits while the app is open. Export any drawing before choosing **Apply update**, which reloads the page after confirmation.

For local development, open [the uncached preview](http://127.0.0.1:9011/?dev=1). When changing a precached asset, bump the revision and keep the file list in `web/service-worker.js` in sync with its URL.

### Static hosting

Serve the complete web folder through a static host. The web edition uses relative paths and works in a subdirectory. The [response header configuration](web/_headers) is used by the local launcher and can be read by Netlify when web is the publish directory. On other hosts, configure the equivalent HTTP headers.

### Privacy and dependencies

The app submits frames to the local MediaPipe model in the browser. The camera starts on request and releases its tracks when stopped or when the page closes. PNG exports contain the drawing layer. Browser storage holds the language preference. The repository link in **About the project** requires internet access when followed.

See [third-party notices](THIRD_PARTY_NOTICES.md) for the pinned versions and licenses, and [the integrity manifest](THIRD_PARTY_MANIFEST.json) for file sizes and SHA-256 checksums.

MediaPipe Hands Legacy is the tracking engine in this release. Google ended its support in March 2023. The third-party notices describe the supported successor and the scope of the security review.

---

## 🗂️ Project Structure

```
aurora-air-canvas/
├── web/                        # ← Deploy this folder
│   ├── index.html              # App shell & HUD markup
│   ├── app.js                  # Core engine: tracking, gestures, drawing and history
│   ├── i18n.js                 # Arabic and English UI text
│   ├── assets/                 # SVGs, Cairo font, and font licence
│   ├── vendor/                 # MediaPipe runtime and models, Lucide icons
│   ├── _headers                # Same-origin security policy
│   └── style.css               # Interface styles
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
├── Start-Air-Canvas.bat        # Windows launcher for the web edition
├── scripts/
│   ├── serve_air_canvas.py     # Local web server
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
- [Aurora Air Canvas by shard-c6](https://github.com/shard-c6/aurora-air-canvas) — original MIT-licensed project
- [Cairo](https://github.com/google/fonts/tree/main/ofl/cairo) — bundled Arabic font under the [SIL Open Font License](web/assets/cairo-OFL.txt)

---

<div align="center">
Made with ☕ and computer vision

⭐ Star this repo if it saved you some time!
</div>
