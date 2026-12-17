/**
 * Aurora Air Canvas - Core Application Engine
 * High-performance hand tracking, gesture state machine, and canvas drawing
 */

const { t, message, display, number, measure } = localization;
const toastMessages = new Map();

class CameraUiError extends Error {}

function cameraErrorMessage(error, fallback) {
    return message(error instanceof CameraUiError ? error.message : fallback);
}

// Camera and tracking settings. Keep the package and its model assets on the same release.
const tracking = {
    assets: './vendor/mediapipe/',
    maxFps: 30,
    maxNumHands: 1,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5,
    strokeSmoothing: 0.38,
    pinchEnter: 0.24,
    pinchExit: 0.36,
    clearHoldMs: 2000,
    eraseHoldMs: 150,
    maxGestureGapMs: 400,
    dwellTolerance: 5,
    selectGraceMs: 110,
    debugInterval: 150,
    metricsInterval: 1000,
    modelTimeoutMs: 20000,
    frameTimeoutMs: 5000,
    maxFrameErrors: 3,
    maxRestarts: 2,
    retryDelayMs: 900
};

// Ratios are relative to palm size, using the thumb-facing axis of the palm.
const thumbThresholds = {
    extended: { side: 0.38, outward: 0.30, spread: 0.50, mcp: 145, ip: 147 },
    folded: { side: 0.17, outward: 0.20, spread: 0.45, bent: 135, crossedSide: -0.06, crossedOutward: -0.09 },
    select: { side: 0.32, outward: 0.29 }
};

const performanceModes = {
    performance: { label: 'profile.performance', width: 640, height: 480, modelComplexity: 0 },
    balanced: { label: 'profile.balanced', width: 640, height: 480, modelComplexity: 1 },
    high: { label: 'profile.high', width: 1280, height: 720, modelComplexity: 1 }
};
const fingerJoints = { thumb: 1, index: 5, middle: 9, ring: 13, pinky: 17 };

const handConnections = [
    [0,1],[1,2],[2,3],[3,4], [0,5],[5,6],[6,7],[7,8],
    [5,9],[9,10],[10,11],[11,12], [9,13],[13,14],[14,15],[15,16],
    [13,17],[0,17],[17,18],[18,19],[19,20]
];
let cameraSession = null;
let restartTimer = null;
let cameraWanted = false;
let restarts = 0;
let modeChange = null;
let videoMapping = null;
let canvasRect = null;
let controlRects = null;
let dwellGeometry = null;
let dwell = null;
let lastConfirmedSelectAt = null;
let lastGestureAt = null;
let measurementTimer = null;
let nextDebugUpdate = 0;
let lastFps = 0;
let cameraAction = 'camera.start';
let openMenu = null;

const diagnostics = {
    camera: 'camera.inactive', model: 'notLoaded', track: 'none', hands: 0,
    index: null, errors: 0, lastError: message('debug.none'),
    rawGesture: 'IDLE', hand: null, indexScreen: null,
    hover: null, dwellElapsed: 0, dwellStatus: 'idle', dwellReset: '—',
    gestureReason: '—', clearElapsed: 0, clearReset: '—'
};

// Global Application State
const state = {
    // Canvas options
    canvasType: 'camera', // 'camera' or 'whiteboard'
    brushColor: 'Cyan',
    brushSize: 8,
    eraserSize: 84,
    
    // Gestures
    currentGesture: 'IDLE',
    fingers: { thumb: false, index: false, middle: false, ring: false, pinky: false },
    pinchActive: false,
    eraseSince: null,
    palmSince: null,
    palmCleared: false,
    dwellMs: 850,
    performanceMode: 'performance',
    
    // Drawing history
    operations: [],
    undoStack: [],
    redoStack: [],
    pointerEraser: false,
    drawingTool: 'pen',
    shapeDraft: null,
    shapeBlocked: false,
    currentStroke: null,
    lastSmoothedPoint: null,
    
    showLandmarks: true,
    manualDrawing: false
};

// Palette colors (same values as the swatches)
const colorMap = {
    'Cyan': 'rgb(0, 240, 255)',
    'Purple': 'rgb(255, 85, 210)',
    'Green': 'rgb(125, 255, 90)',
    'White': 'rgb(245, 245, 255)',
    'Red': 'rgb(255, 80, 80)',
    'Black': '#000000',
    'Blue': '#2563EB',
    'Yellow': '#FFD600',
    'Orange': '#FF8C00',
    'Violet': '#9333EA'
};

// All committed operations share one coordinate system and one uniform display scale.
let artworkBounds = null;
let drawingView = { scale: 1, x: 0, y: 0 };

// UI Elements
let videoEl, drawingCanvas, handsCanvas, previewCanvas, drawCtx, handsCtx, previewCtx;
let debugPanel, debugValues, fingerIndicators;
let fpsValEl, brushSizeValEl, gestureBadgeEl, gestureTextEl;
let cameraStatusEl, startCameraBtnEl;
let selectCursor, clearWarning, clearProgress;

// Stroke class definition
class Stroke {
    constructor(color, size, isEraser = false) {
        this.points = [];
        this.color = color;
        this.size = size;
        this.isEraser = isEraser;
    }
}

/**
 * Initialize application elements and bindings
 */
window.addEventListener('DOMContentLoaded', () => {
    // Cache UI Elements
    videoEl = document.getElementById('webcam');
    drawingCanvas = document.getElementById('drawing-canvas');
    handsCanvas = document.getElementById('hands-overlay');
    
    drawCtx = drawingCanvas.getContext('2d');
    handsCtx = handsCanvas.getContext('2d');
    previewCanvas = document.getElementById('shape-preview');
    previewCtx = previewCanvas.getContext('2d');
    debugPanel = document.getElementById('tracking-debug');
    debugValues = document.getElementById('tracking-debug-values');
    fingerIndicators = Object.fromEntries(Object.keys(fingerJoints)
        .map(name => [name, document.getElementById('finger-' + name)]));
    
    fpsValEl = document.getElementById('fps-val');
    brushSizeValEl = document.getElementById('brush-size-val');
    gestureBadgeEl = document.getElementById('gesture-badge');
    gestureTextEl = document.getElementById('gesture-text');
    
    cameraStatusEl = document.getElementById('camera-status');
    startCameraBtnEl = document.getElementById('btn-start-camera');
    
    selectCursor = document.getElementById('select-cursor');
    clearWarning = document.getElementById('clear-warning');
    clearProgress = document.getElementById('clear-progress');
    
    // Initialize Canvas Dimensions
    resizeCanvases();
    if (typeof ResizeObserver === 'function') {
        new ResizeObserver(resizeCanvases).observe(document.getElementById('canvas-wrapper'));
        const controlObserver = new ResizeObserver(invalidateControlGeometry);
        for (const region of document.querySelectorAll('.top-controls, .tool-group, .color-palette')) {
            controlObserver.observe(region);
        }
    } else {
        window.addEventListener('resize', resizeCanvases);
    }
    
    // Bind Event Listeners
    setupEventBindings();
    
    renderLanguage();
    renderIcons();
    showToast('toast.ready');
});

/**
 * Handles exact matching resize of overlay layers
 */
function resizeCanvases() {
    videoMapping = null;
    invalidateControlGeometry();
    const wrapper = document.getElementById('canvas-wrapper');
    const { clientWidth: width, clientHeight: height } = wrapper;
    if (!width || !height) return;
    if (artworkBounds && [drawingCanvas, handsCanvas, previewCanvas]
        .every(canvas => canvas.width === width && canvas.height === height)) return;

    cancelShape();
    commitCurrentStroke();
    artworkBounds ??= { left: 0, top: 0, right: width, bottom: height };
    const boardWidth = artworkBounds.right - artworkBounds.left;
    const boardHeight = artworkBounds.bottom - artworkBounds.top;
    const scale = Math.min(width / boardWidth, height / boardHeight);
    drawingView = {
        scale,
        x: (width - boardWidth * scale) / 2 - artworkBounds.left * scale,
        y: (height - boardHeight * scale) / 2 - artworkBounds.top * scale
    };
    for (const canvas of [drawingCanvas, handsCanvas, previewCanvas]) {
        canvas.width = width;
        canvas.height = height;
    }
    resetHandTracking();
    redrawWorkspace();
}

function artworkPoint({ x, y }) {
    return { x: (x - drawingView.x) / drawingView.scale, y: (y - drawingView.y) / drawingView.scale };
}

function displayPoint({ x, y }) {
    return { x: x * drawingView.scale + drawingView.x, y: y * drawingView.scale + drawingView.y };
}

function invalidateControlGeometry() {
    canvasRect = null;
    controlRects = null;
    dwellGeometry = null;
}

/**
 * Custom UI Event bindings
 */
function renderIcons() {
    try {
        window.lucide?.createIcons();
    } catch (error) {
        console.warn('Could not render interface icons.', error);
    }
}

function setupEventBindings() {
    startCameraBtnEl.addEventListener('click', () => {
        if (cameraWanted) {
            stopCamera();
        } else {
            cameraWanted = true;
            restarts = 0;
            diagnostics.errors = 0;
            diagnostics.lastError = message('debug.none');
            initializeWebcam();
        }
    });

    document.querySelectorAll('[data-profile]').forEach(button => {
        button.addEventListener('click', () => {
            document.querySelectorAll('[data-profile]').forEach(option =>
                option.setAttribute('aria-pressed', String(option === button)));
            changePerformanceMode(button.dataset.profile);
        });
    });
    bindHeaderMenus();
    bindPanels();
    document.getElementById('btn-stop-camera').addEventListener('click', () => {
        stopCamera();
        startCameraBtnEl.focus();
    });
    document.getElementById('language-select').addEventListener('change', event => {
        localization.setLanguage(event.target.value);
        renderLanguage();
    });
    document.querySelectorAll('[data-dwell-step]').forEach(button => {
        button.addEventListener('click', () => {
            state.dwellMs = Math.min(2450, Math.max(350, state.dwellMs + Number(button.dataset.dwellStep)));
            document.getElementById('dwell-duration').textContent = measure(state.dwellMs, 'ms');
        });
    });
    for (const [size, key, min, max, output] of [
        ['brush', 'brushSize', 3, 42, brushSizeValEl],
        ['eraser', 'eraserSize', 12, 120, document.getElementById('eraser-size-val')]
    ]) {
        const buttons = document.querySelectorAll('[data-size="' + size + '"]');
        for (const button of buttons) {
            button.addEventListener('click', () => {
                state[key] = Math.max(min, Math.min(max, state[key] + Number(button.dataset.step)));
                output.textContent = measure(state[key], 'px');
                for (const step of buttons) {
                    step.disabled = Number(step.dataset.step) < 0 ? state[key] === min : state[key] === max;
                }
                cancelShape();
                commitCurrentStroke();
            });
        }
    }
    bindDrawingTools();
    videoEl.addEventListener('resize', () => {
        videoMapping = null;
        resetHandTracking();
    });

    const landmarksButton = document.getElementById('btn-landmarks');
    landmarksButton.addEventListener('click', () => {
        state.showLandmarks = !state.showLandmarks;
        landmarksButton.setAttribute('aria-pressed', String(state.showLandmarks));
        renderHandOverlay();
    });

    const debugButton = document.getElementById('btn-debug');
    debugButton.addEventListener('click', () => {
        debugPanel.hidden = !debugPanel.hidden;
        invalidateControlGeometry();
        debugButton.setAttribute('aria-expanded', String(!debugPanel.hidden));
        updateDiagnostics();
    });

    window.addEventListener('pagehide', stopCamera);
    document.addEventListener('visibilitychange', () => {
        const session = cameraSession;
        if (session) {
            session.lastResultAt = performance.now();
            if (session.mutedAt !== null) session.mutedAt = session.lastResultAt;
        }
        if (document.hidden) resetHandTracking();
    });
    
    // Color bubbles click
    document.querySelectorAll('.color-bubble').forEach(bubble => {
        bubble.addEventListener('click', (e) => {
            cancelShape();
            commitCurrentStroke();
            document.querySelectorAll('.color-bubble').forEach(b => {
                b.classList.remove('active');
                b.setAttribute('aria-pressed', String(b === bubble));
            });
            bubble.classList.add('active');
            
            const colorName = bubble.getAttribute('data-color');
            state.brushColor = colorName;
            
            // Sync CSS active variables
            const activeColorValue = colorMap[colorName];
            document.documentElement.style.setProperty('--active-accent', activeColorValue);
            document.documentElement.style.setProperty('--active-accent-glow', 'color-mix(in srgb, ' + activeColorValue + ' 35%, transparent)');
            
            showToast(message('toast.color', { color: message('color.' + colorName) }));
        });
    });

    document.getElementById('btn-whiteboard').addEventListener('click', toggleWhiteboard);

    // Action Buttons
    document.getElementById('btn-undo').addEventListener('click', handleUndo);
    document.getElementById('btn-redo').addEventListener('click', handleRedo);
    document.getElementById('btn-clear').addEventListener('click', handleClear);
    document.getElementById('btn-export').addEventListener('click', handleExport);
    
    // Keyboard shortcuts mapping
    window.addEventListener('keydown', (e) => {
        const key = e.key.toLowerCase();
        
        // Don't trigger when input is active (if any)
        if (['INPUT', 'SELECT', 'BUTTON', 'TEXTAREA'].includes(document.activeElement?.tagName)
            && (key === ' ' || document.activeElement.tagName !== 'BUTTON')) return;
        
        if (key === 'z') {
            handleUndo();
        } else if (key === 'y') {
            handleRedo();
        } else if (key === 'c') {
            handleClear();
        } else if (key === 's') {
            handleExport();
        } else if (key === 'w') {
            toggleWhiteboard();
        }
    });

    bindPointerDrawing();
}

function toggleWhiteboard() {
    const whiteboard = state.canvasType !== 'whiteboard';
    state.canvasType = whiteboard ? 'whiteboard' : 'camera';
    document.getElementById('canvas-wrapper').classList.toggle('whiteboard-mode', whiteboard);
    // The video stays live behind the drawing; the toggle changes only the display.
    document.getElementById('btn-whiteboard').setAttribute('aria-pressed', String(whiteboard));
}

function bindHeaderMenus() {
    function closeMenu(restoreFocus = false) {
        if (!openMenu) return;
        const toggle = document.getElementById(openMenu.getAttribute('aria-labelledby'));
        toggle.setAttribute('aria-expanded', 'false');
        openMenu.hidden = true;
        openMenu = null;
        invalidateControlGeometry();
        if (restoreFocus) toggle.focus();
    }

    for (const toggle of document.querySelectorAll('.menu-toggle')) {
        const menu = document.getElementById(toggle.getAttribute('aria-controls'));
        toggle.addEventListener('click', () => {
            const shouldOpen = menu.hidden;
            closeMenu();
            if (!shouldOpen) return;
            menu.hidden = false;
            openMenu = menu;
            toggle.setAttribute('aria-expanded', 'true');
            menu.style.removeProperty('--menu-shift');
            const rect = menu.getBoundingClientRect();
            const shift = Math.max(0, 6 - rect.left)
                - Math.max(0, rect.right - document.documentElement.clientWidth + 6);
            menu.style.setProperty('--menu-shift', shift + 'px');
            invalidateControlGeometry();
        });
        menu.addEventListener('click', event => {
            if (event.target.closest('button')) closeMenu(true);
        });
    }
    document.addEventListener('pointerdown', event => {
        if (!event.target.closest('.header-menu')) closeMenu();
    });
    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || !openMenu) return;
        closeMenu(true);
        event.preventDefault();
    }, true);
    window.addEventListener('resize', () => closeMenu());
}

function bindPanels() {
    const panels = [
        ['btn-guide', 'guide-panel'], ['btn-settings', 'settings-panel'],
        ['btn-about', 'about-panel']
    ];
    for (const [buttonId, panelId] of panels) {
        const button = document.getElementById(buttonId);
        button.addEventListener('click', () => {
            const toOpen = document.getElementById(panelId).hidden;
            for (const [id, content] of panels) {
                const open = content === panelId && toOpen;
                document.getElementById(content).hidden = !open;
                document.getElementById(id).setAttribute('aria-expanded', String(open));
            }
            invalidateControlGeometry();
        });
    }
    function closeOpenPanel() {
        const current = panels.find(([, id]) => !document.getElementById(id).hidden);
        if (!current) return;
        const button = document.getElementById(current[0]);
        button.click();
        const menu = button.closest('.menu-list');
        (menu?.hidden ? document.getElementById(menu.getAttribute('aria-labelledby')) : button).focus();
    }
    for (const close of document.querySelectorAll('[data-close-panel]')) {
        close.addEventListener('click', closeOpenPanel);
    }
    window.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !event.defaultPrevented) closeOpenPanel();
    });

    const fullscreen = document.getElementById('btn-fullscreen');
    fullscreen.addEventListener('click', async () => {
        try {
            if (document.fullscreenElement) await document.exitFullscreen();
            else await document.getElementById('app-container').requestFullscreen();
        } catch {
            showToast('toast.fullscreen');
        }
    });
    document.addEventListener('fullscreenchange', () => {
        renderFullscreenLabel();
        resizeCanvases();
    });
}

function bindDrawingTools() {
    const eraser = document.getElementById('tool-eraser');
    const choices = document.querySelectorAll('[data-tool]');

    function selectTool(tool, pointerEraser = false) {
        cancelShape();
        commitCurrentStroke();
        state.shapeBlocked = state.manualDrawing || state.pinchActive;
        state.drawingTool = tool;
        state.pointerEraser = pointerEraser;
        eraser.setAttribute('aria-pressed', String(pointerEraser));
        for (const button of choices) {
            button.setAttribute('aria-pressed', String(!pointerEraser && button.dataset.tool === tool));
        }
        invalidateControlGeometry();
    }

    eraser.addEventListener('click', () => selectTool(state.drawingTool, true));
    for (const button of choices) button.addEventListener('click', () => selectTool(button.dataset.tool));
}

function bindPointerDrawing() {
    let activePointer = null;

    function paint(event) {
        const rect = canvasRect ??= drawingCanvas.getBoundingClientRect();
        const point = {
            x: (event.clientX - rect.left) * drawingCanvas.width / rect.width,
            y: (event.clientY - rect.top) * drawingCanvas.height / rect.height
        };
        paintAt(point, state.pointerEraser);
    }

    drawingCanvas.addEventListener('pointerdown', event => {
        if (activePointer !== null || event.button !== 0) return;
        cancelShape();
        commitCurrentStroke();
        state.shapeBlocked = false;
        activePointer = event.pointerId;
        state.manualDrawing = true;
        drawingCanvas.setPointerCapture?.(event.pointerId);
        paint(event);
    });
    drawingCanvas.addEventListener('pointermove', event => {
        if (event.pointerId === activePointer) paint(event);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        drawingCanvas.addEventListener(type, event => {
            if (event.pointerId !== activePointer) return;
            if (type === 'pointerup') {
                if (state.shapeDraft) paint(event);
                finishShape();
            } else {
                cancelShape();
            }
            commitCurrentStroke();
            activePointer = null;
            state.manualDrawing = false;
            state.shapeBlocked = state.pinchActive;
        });
    }
}

function renderLanguage() {
    localization.apply();
    document.getElementById('language-select').value = localization.language;
    renderCameraLabel();
    renderFullscreenLabel();
    fpsValEl.textContent = measure(lastFps, 'fps', 1);
    gestureTextEl.textContent = t('gesture.' + state.currentGesture);
    brushSizeValEl.textContent = measure(state.brushSize, 'px');
    document.getElementById('eraser-size-val').textContent = measure(state.eraserSize, 'px');
    document.getElementById('dwell-duration').textContent = measure(state.dwellMs, 'ms');
    for (const [label, text] of toastMessages) label.textContent = display(text);
    invalidateControlGeometry();
    updateDiagnostics();
}

function renderFullscreenLabel() {
    const button = document.getElementById('btn-fullscreen');
    const active = Boolean(document.fullscreenElement);
    const label = t(active ? 'ui.exitFullscreen' : 'ui.fullscreen');
    button.setAttribute('aria-pressed', String(active));
    button.setAttribute('aria-label', label);
    button.title = label;
    button.querySelector('span').textContent = label;
}

function renderCameraLabel() {
    cameraStatusEl.querySelector('.badge-text').textContent = t(diagnostics.camera);
    const live = cameraAction === 'camera.stop';
    const pending = cameraAction === 'camera.cancel' || cameraAction === 'camera.cancelRestart';
    const label = t(pending ? diagnostics.camera : cameraAction);
    document.getElementById('camera-launch').hidden = live;
    document.getElementById('btn-stop-camera').hidden = !live;
    startCameraBtnEl.disabled = pending;
    startCameraBtnEl.setAttribute('aria-busy', String(pending));
    startCameraBtnEl.querySelector('span').textContent = label;
    startCameraBtnEl.setAttribute('aria-label', label);
    startCameraBtnEl.title = label;
}

function setCameraStatus(label, active = false, button = 'camera.start') {
    invalidateControlGeometry();
    diagnostics.camera = label;
    cameraAction = button;
    cameraStatusEl.className = active ? 'badge badge-success' : 'badge badge-error';
    renderCameraLabel();
    document.getElementById('canvas-wrapper').classList.toggle('streaming', active);
    updateDiagnostics();
}

function updateDiagnostics() {
    if (debugPanel.hidden) return;
    const session = cameraSession;
    const track = session?.stream?.getVideoTracks()[0];
    const profile = session?.profile ?? performanceModes[state.performanceMode];
    const metrics = session?.measurements.summary;
    const observed = session?.measurements.sourceEstimated ? ' (' + t('debug.observed') + ')' : '';
    const coordinate = point => point ? '⁦' + number(point.x, 1) + ', ' + number(point.y, 1) + '⁩' : '—';
    const reading = (key, unit) => metrics?.[key] == null ? '—' : measure(Number(metrics[key]), unit, 1);
    const elapsed = (value, limit) => number(Math.round(value)) + ' / ' + measure(limit, 'ms');
    const lines = [];
    const add = (key, value) => lines.push(t('debug.' + key) + ' · ' + value);

    add('camera', t(diagnostics.camera));
    add('model', t('model.' + diagnostics.model));
    add('track', track ? t('track.' + track.readyState) + ' / ' + t(track.muted ? 'track.muted' : 'track.unmuted')
        : t('track.' + diagnostics.track));
    add('mode', t(profile.label));
    add('complexity', number(profile.modelComplexity));
    add('resolution', videoEl.srcObject && videoEl.videoWidth
        ? '⁦' + number(videoEl.videoWidth) + ' × ' + number(videoEl.videoHeight) + '⁩' : '—');
    add('cameraFps', reading('camera', 'fps') + observed);
    add('aiFps', reading('ai', 'fps'));
    add('renderFps', reading('render', 'fps'));
    add('inference', reading('inference', 'ms'));
    add('processing', reading('processing', 'ms'));
    add('skipped', number(session?.measurements.skipped ?? 0) + observed);
    add('hands', number(diagnostics.hands));
    add('raw', t('gesture.' + diagnostics.rawGesture));
    add('active', t('gesture.' + state.currentGesture));
    add('indexCanvas', coordinate(diagnostics.index));
    add('indexViewport', coordinate(diagnostics.indexScreen));
    add('hover', diagnostics.hover ? t(diagnostics.hover) : t('debug.none'));
    add('dwell', t('dwell.' + diagnostics.dwellStatus));
    add('dwellElapsed', elapsed(diagnostics.dwellElapsed, state.dwellMs));
    add('dwellReset', display(diagnostics.dwellReset));
    add('gestureReason', display(diagnostics.gestureReason));
    const clearStatus = state.palmCleared ? 'complete' : state.palmSince === null ? 'idle' : 'holding';
    add('clear', t('clear.' + clearStatus) + ' | ' + elapsed(diagnostics.clearElapsed, tracking.clearHoldMs));
    add('clearReset', display(diagnostics.clearReset));
    add('frameErrors', number(diagnostics.errors));
    add('last', display(diagnostics.lastError));

    const hand = diagnostics.hand;
    if (hand) {
        const angle = value => number(value) + t('unit.degree');
        const ratio = value => number(value, 2);
        const thumb = hand.fingers.thumb;
        add('thumb', t('thumb.' + thumb.status) + ' | ' + t('debug.mcp') + ' ' + angle(thumb.angle)
            + ' | ' + t('debug.ip') + ' ' + angle(thumb.distalAngle));
        add('thumbGeometry', t('debug.side') + ' ' + ratio(thumb.side) + ' | ' + t('debug.outward') + ' '
            + ratio(thumb.outward) + ' | ' + t('debug.indexDistance') + ' ' + ratio(thumb.spread));
        add('palm', measure(hand.palm, 'px', 1));
        add('pinch', measure(hand.pinchPx, 'px', 1) + ' / ' + ratio(hand.pinch) + ' ' + t('debug.palms'));
        for (const [name, finger] of Object.entries(hand.fingers)) {
            const pose = finger.open ? 'up' : finger.closed ? 'down' : 'uncertain';
            lines.push(t('finger.' + name) + ' · ' + t('finger.' + pose)
                + ' | ' + angle(finger.angle) + ' / ' + angle(finger.distalAngle)
                + ' | ' + t('debug.reach') + ' ' + ratio(finger.reach)
                + ' | ' + t('debug.wrist') + ' ' + ratio(finger.wrist));
        }
    }
    debugValues.textContent = lines.join('\n');
}

function sampleMeasurements(session) {
    const stats = session.measurements;
    const now = performance.now();
    const seconds = (now - stats.since) / 1000;
    if (seconds < 0.25) return;
    const blend = (name, value) => {
        const previous = stats.averages[name];
        const average = previous === undefined ? value : previous * 0.55 + value * 0.45;
        stats.averages[name] = average;
        stats.summary[name] = average.toFixed(1);
    };
    const quality = videoEl.getVideoPlaybackQuality?.();
    if (quality && quality.totalVideoFrames > 0) {
        stats.sourceEstimated = false;
        blend('camera', Math.max(0, quality.totalVideoFrames - stats.lastVideoCount) / seconds);
        if (quality.totalVideoFrames >= stats.lastVideoCount) {
            const total = quality.totalVideoFrames - stats.startVideoCount;
            stats.skipped = Math.max(0, total - stats.received - (session.pending ? 1 : 0));
        }
        stats.lastVideoCount = quality.totalVideoFrames;
    } else {
        stats.sourceEstimated = !stats.usesPresentedFrames;
        blend('camera', stats.cameraFrames / seconds);
        stats.skipped = Math.max(0, stats.observedFrames - stats.received);
    }
    blend('ai', stats.results / seconds);
    blend('render', stats.renders / seconds);
    if (stats.inferenceSamples) blend('inference', stats.inferenceMs / stats.inferenceSamples);
    if (stats.completed) blend('processing', stats.processingMs / stats.completed);
    lastFps = Number(stats.summary.ai);
    fpsValEl.textContent = measure(lastFps, 'fps', 1);
    Object.assign(stats, {
        since: now, cameraFrames: 0, results: 0, renders: 0, inferenceMs: 0,
        inferenceSamples: 0, processingMs: 0, completed: 0
    });
    updateDiagnostics();
}

async function changePerformanceMode(mode) {
    if (!Object.hasOwn(performanceModes, mode) || mode === state.performanceMode) return;
    state.performanceMode = mode;
    if (!cameraWanted) {
        updateDiagnostics();
        return;
    }
    clearTimeout(restartTimer);
    restartTimer = null;
    if (modeChange) return;
    const cleanup = cameraSession ? releaseCamera(cameraSession) : Promise.resolve();
    const change = {};
    modeChange = change;
    setCameraStatus('camera.switching', false, 'camera.cancel');
    try {
        await withTimeout(cleanup, tracking.frameTimeoutMs, 'error.modelClosing');
    } catch (error) {
        if (modeChange !== change) return;
        stopCamera();
        const detail = cameraErrorMessage(error, 'error.modelClosing');
        diagnostics.lastError = detail;
        setCameraStatus('camera.error', false, 'camera.retry');
        showToast(detail, 'error');
        return;
    }
    if (modeChange !== change) return;
    modeChange = null;
    restarts = 0;
    initializeWebcam();
}

function withTimeout(promise, milliseconds, messageKey) {
    let timer;
    return Promise.race([
        promise,
        new Promise((_, reject) => {
            timer = setTimeout(() => reject(new CameraUiError(messageKey)), milliseconds);
        })
    ]).finally(() => clearTimeout(timer));
}

async function initializeWebcam() {
    if (!cameraWanted || cameraSession) return;
    const session = {
        events: new AbortController(), stream: null, detector: null, pending: null,
        profile: performanceModes[state.performanceMode],
        measurements: {
            since: performance.now(), cameraFrames: 0, observedFrames: 0, results: 0, renders: 0, received: 0,
            inferenceMs: 0, inferenceSamples: 0, processingMs: 0, completed: 0,
            skipped: 0, lastVideoCount: 0, startVideoCount: 0, sourceEstimated: true,
            usesPresentedFrames: false, averages: {}, summary: {}
        },
        lastPresented: null, lastObservedTime: -1, inferenceStarted: 0,
        frameId: null, watchdog: null, lastFrameAt: -Infinity, lastVideoTime: -1,
        lastResultAt: performance.now(), mutedAt: null, errors: 0, callbackError: null
    };
    cameraSession = session;
    diagnostics.track = 'opening';
    diagnostics.model = 'loading';
    setCameraStatus('camera.starting', false, 'camera.cancel');

    try {
        if (typeof window.Hands !== 'function') {
            throw new CameraUiError('error.modelMissing');
        }
        if (!navigator.mediaDevices?.getUserMedia) {
            diagnostics.model = 'notLoaded';
            throw new CameraUiError('error.secureContext');
        }
        session.detector = new window.Hands({ locateFile: file => tracking.assets + file });
        session.detector.setOptions({
            maxNumHands: tracking.maxNumHands,
            modelComplexity: session.profile.modelComplexity,
            selfieMode: false,
            minDetectionConfidence: tracking.minDetectionConfidence,
            minTrackingConfidence: tracking.minTrackingConfidence
        });
        session.detector.onResults(results => {
            if (cameraSession !== session || document.hidden || session.mutedAt !== null) return;
            try {
                const receivedAt = performance.now();
                session.measurements.inferenceMs += receivedAt - session.inferenceStarted;
                session.measurements.inferenceSamples++;
                onHandTrackingResults(results, receivedAt);
                session.measurements.results++;
                session.lastResultAt = performance.now();
            } catch (error) {
                session.callbackError = error;
            }
        });
        session.pending = session.detector.initialize();
        await withTimeout(session.pending, tracking.modelTimeoutMs, 'error.modelTimeout');
        session.pending = null;
        if (cameraSession !== session) return;
        diagnostics.model = 'ready';
        setCameraStatus('camera.waiting', false, 'camera.cancel');

        const stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: {
                width: { ideal: session.profile.width },
                height: { ideal: session.profile.height },
                frameRate: { ideal: tracking.maxFps },
                facingMode: { ideal: 'user' }
            }
        });
        if (cameraSession !== session) {
            stream.getTracks().forEach(track => track.stop());
            return;
        }
        session.stream = stream;
        const track = stream.getVideoTracks()[0];
        if (!track || track.readyState !== 'live') throw new CameraUiError('error.trackUnavailable');
        const options = { signal: session.events.signal };
        track.addEventListener('ended', () => recoverCamera(session, message('error.trackEnded')), options);
        stream.addEventListener('inactive', () => recoverCamera(session, message('error.trackInactive')), options);
        videoEl.addEventListener('error', () => recoverCamera(session, message('error.trackPlay')), options);
        track.addEventListener('mute', () => {
            session.mutedAt = performance.now();
            resetHandTracking();
            updateDiagnostics();
        }, options);
        track.addEventListener('unmute', () => {
            session.mutedAt = null;
            session.lastResultAt = performance.now();
            updateDiagnostics();
        }, options);
        videoEl.srcObject = stream;
        await withTimeout(videoEl.play(), tracking.frameTimeoutMs, 'error.videoTimeout');
        if (cameraSession !== session) return;
        diagnostics.track = 'live';
        session.lastResultAt = performance.now();
        session.mutedAt = track.muted ? session.lastResultAt : null;
        const videoCount = videoEl.getVideoPlaybackQuality?.().totalVideoFrames ?? 0;
        session.measurements.startVideoCount = videoCount;
        session.measurements.lastVideoCount = videoCount;
        session.measurements.since = session.lastResultAt;
        measurementTimer = setInterval(() => {
            if (!document.hidden && cameraSession === session) sampleMeasurements(session);
        }, tracking.metricsInterval);
        setCameraStatus('camera.streaming', true, 'camera.stop');
        session.watchdog = setInterval(() => {
            if (document.hidden) return;
            const now = performance.now();
            if (session.mutedAt !== null && now - session.mutedAt > tracking.frameTimeoutMs) {
                recoverCamera(session, message('error.trackMuted'));
            } else if (now - session.lastResultAt > tracking.frameTimeoutMs) {
                recoverCamera(session, message('error.noFrames'));
            }
        }, 1000);
        scheduleFrame(session);
    } catch (error) {
        if (cameraSession !== session) return;
        if (diagnostics.model === 'loading') {
            diagnostics.model = 'failed';
            failCamera(session, message('error.modelInit', { detail: cameraErrorMessage(error, 'error.modelInitUnknown') }));
        } else if (error.name === 'NotReadableError' || error.name === 'AbortError') {
            recoverCamera(session, message('error.cameraBusy'));
        } else {
            const errorKey = { NotAllowedError: 'error.denied', NotFoundError: 'error.cameraNotFound',
                OverconstrainedError: 'error.cameraConstraints' }[error.name] ?? 'error.cameraStart';
            failCamera(session, cameraErrorMessage(error, errorKey));
        }
    }
}

function scheduleFrame(session) {
    if (cameraSession !== session) return;
    if (typeof videoEl.requestVideoFrameCallback === 'function') {
        session.frameId = videoEl.requestVideoFrameCallback((now, frame) => processFrame(session, now, frame.mediaTime, frame.presentedFrames));
    } else {
        session.frameId = requestAnimationFrame(now => processFrame(session, now, videoEl.currentTime));
    }
}

async function processFrame(session, now, mediaTime, presentedFrames) {
    if (cameraSession !== session) return;
    session.frameId = null;
    const ready = !document.hidden && session.mutedAt === null && videoEl.readyState >= 2;
    const stats = session.measurements;
    if (ready && mediaTime !== session.lastObservedTime) {
        const observed = session.lastPresented !== null && Number.isFinite(presentedFrames)
            ? Math.max(1, presentedFrames - session.lastPresented) : 1;
        stats.usesPresentedFrames = Number.isFinite(presentedFrames);
        stats.cameraFrames += observed;
        stats.observedFrames += observed;
        session.lastPresented = Number.isFinite(presentedFrames) ? presentedFrames : null;
        session.lastObservedTime = mediaTime;
    }
    if (ready && mediaTime !== session.lastVideoTime && now - session.lastFrameAt >= 1000 / tracking.maxFps - 1) {
        session.lastVideoTime = mediaTime;
        session.lastFrameAt = now;
        session.callbackError = null;
        stats.received++;
        session.inferenceStarted = performance.now();
        try {
            session.pending = session.detector.send({ image: videoEl });
            await withTimeout(session.pending, tracking.frameTimeoutMs, 'error.frameTimeout');
            session.pending = null;
            if (cameraSession !== session) return;
            if (session.callbackError) throw session.callbackError;
            stats.processingMs += performance.now() - session.inferenceStarted;
            stats.completed++;
            session.errors = 0;
        } catch (error) {
            if (cameraSession !== session) return;
            diagnostics.errors++;
            const detail = cameraErrorMessage(error, 'error.frame');
            diagnostics.lastError = detail;
            resetHandTracking();
            // A timed-out send may still be running. Retire this detector instead of sending again.
            if (session.pending && error instanceof CameraUiError && error.message === 'error.frameTimeout') {
                recoverCamera(session, detail);
                return;
            }
            session.pending = null;
            if (++session.errors >= tracking.maxFrameErrors) {
                recoverCamera(session, detail);
                return;
            }
        }
    }
    scheduleFrame(session);
}

function releaseCamera(session) {
    cameraSession = null;
    session.events.abort();
    clearInterval(session.watchdog);
    clearInterval(measurementTimer);
    if (session.frameId !== null) {
        if (typeof videoEl.cancelVideoFrameCallback === 'function') {
            videoEl.cancelVideoFrameCallback(session.frameId);
        } else {
            cancelAnimationFrame(session.frameId);
        }
    }
    session.stream?.getTracks().forEach(track => track.stop());
    videoEl.pause();
    videoEl.srcObject = null;
    const cleanup = Promise.resolve(session.pending).catch(() => {})
        .then(() => session.detector?.close())
        .catch(error => console.warn('Could not close MediaPipe.', error));
    cancelShape();
    resetHandTracking();
    videoMapping = null;
    invalidateControlGeometry();
    lastFps = 0;
    fpsValEl.textContent = measure(lastFps, 'fps', 1);
    diagnostics.track = session.stream ? 'ended' : 'none';
    return cleanup;
}

function stopCamera() {
    modeChange = null;
    cameraWanted = false;
    clearTimeout(restartTimer);
    restartTimer = null;
    if (cameraSession) releaseCamera(cameraSession);
    diagnostics.model = 'notLoaded';
    setCameraStatus('camera.inactive');
}

function failCamera(session, detail) {
    diagnostics.lastError = detail;
    cameraWanted = false;
    releaseCamera(session);
    if (diagnostics.model !== 'failed') diagnostics.model = 'stopped';
    setCameraStatus('camera.error', false, 'camera.retry');
    showToast(detail, 'error');
}

function recoverCamera(session, detail) {
    if (cameraSession !== session) return;
    if (restarts >= tracking.maxRestarts) {
        failCamera(session, message('error.retry', { detail }));
        return;
    }
    diagnostics.lastError = detail;
    restarts++;
    releaseCamera(session);
    diagnostics.model = 'restarting';
    setCameraStatus('camera.reconnecting', false, 'camera.cancelRestart');
    showToast(message('error.reconnect', { detail }));
    restartTimer = setTimeout(() => {
        restartTimer = null;
        initializeWebcam();
    }, tracking.retryDelayMs * restarts);
}

function resetClearHold(reason) {
    if (state.palmSince !== null || state.palmCleared) diagnostics.clearReset = reason;
    state.palmSince = null;
    diagnostics.clearElapsed = 0;
    if (!clearWarning.hidden) clearWarning.hidden = true;
}

function resetHandTracking(reason = message('reason.reset')) {
    if (!state.manualDrawing) {
        cancelShape();
        commitCurrentStroke();
    }
    state.pinchActive = false;
    state.eraseSince = null;
    resetClearHold(reason);
    state.palmCleared = false;
    lastGestureAt = null;
    lastConfirmedSelectAt = null;
    cancelDwell(reason);
    diagnostics.hands = 0;
    diagnostics.index = null;
    diagnostics.indexScreen = null;
    diagnostics.gestureReason = reason;
    diagnostics.hand = null;
    diagnostics.rawGesture = 'IDLE';
    for (const name in state.fingers) {
        if (state.fingers[name]) fingerIndicators[name].classList.remove('active');
        state.fingers[name] = false;
    }
    updateGestureState('IDLE');
    if (lastHandOverlay) renderHandOverlay(null);
}

function classifyGesture({ thumb, index, middle, ring, pinky }, pinching) {
    if (index.open && middle.open && ring.open && pinky.open) {
        if (thumb.status === 'EXTENDED') return 'CLEAR';
        if (thumb.status === 'FOLDED') return 'ERASE';
        return 'IDLE';
    }
    if (pinching) return 'DRAW';
    if (index.open && thumb.selectTucked && middle.resting && ring.resting && pinky.resting) return 'SELECT';
    return 'IDLE';
}

function canHoldSelect({ thumb, index, middle, ring, pinky }, raw, now) {
    return raw === 'IDLE' && lastConfirmedSelectAt !== null
        && now - lastConfirmedSelectAt <= tracking.selectGraceMs
        && !thumb.open && !index.closed && !middle.open && !ring.open && !pinky.open;
}

function onHandTrackingResults(results, now = performance.now()) {
    const landmarks = results.multiHandLandmarks?.[0];
    const mapping = landmarks?.length === 21 ? getVideoMapping() : null;
    if (!mapping) {
        resetHandTracking(message(landmarks ? 'reason.mapping' : 'reason.lost'));
        return;
    }
    if (lastGestureAt !== null && now - lastGestureAt > tracking.maxGestureGapMs) {
        resetHandTracking(message('reason.gap'));
    }
    lastGestureAt = now;
    const hand = detectFingerStates(landmarks, mapping.sourceWidth, mapping.sourceHeight);
    state.pinchActive = hand.pinch < (state.pinchActive ? tracking.pinchExit : tracking.pinchEnter);
    diagnostics.hand = hand;
    diagnostics.hands = results.multiHandLandmarks.length;
    updateFingersUI(hand.fingers);

    const index = getAbsoluteCoords(landmarks[8], mapping);
    diagnostics.index = index;
    const screen = screenPoint(index);
    diagnostics.indexScreen = screen;
    const raw = classifyGesture(hand.fingers, state.pinchActive);
    diagnostics.rawGesture = raw;
    const thumbStatus = hand.fingers.thumb.status;
    const fourOpen = hand.fingers.index.open && hand.fingers.middle.open
        && hand.fingers.ring.open && hand.fingers.pinky.open;
    diagnostics.gestureReason = fourOpen ? message('reason.four', { thumb: message('thumb.' + thumbStatus) })
        : message(raw === 'SELECT' ? 'reason.index' : raw === 'DRAW' ? 'reason.pinch' : 'reason.unknown');
    const palm = raw === 'CLEAR' ? getAbsoluteCoords(landmarks[9], mapping) : null;
    let mode = raw;
    let tip = index;

    const selectGrace = !state.manualDrawing && canHoldSelect(hand.fingers, raw, now);
    if (raw === 'SELECT' && !state.manualDrawing) lastConfirmedSelectAt = now;
    else if (selectGrace) mode = 'SELECT';
    else {
        lastConfirmedSelectAt = null;
        cancelDwell(state.manualDrawing ? message('reason.manual')
            : message('reason.changed', { gesture: message('gesture.' + raw) }));
    }
    if (raw !== 'ERASE') state.eraseSince = null;
    if (raw !== 'CLEAR') {
        resetClearHold(fourOpen ? message('reason.thumb', { thumb: message('thumb.' + thumbStatus) })
            : message('reason.released', { gesture: message('gesture.' + raw) }));
        // A brief ambiguous thumb cancels a pending hold but cannot re-arm a completed clear.
        if (!fourOpen || thumbStatus === 'FOLDED') state.palmCleared = false;
    }

    if (raw === 'DRAW') {
        const thumb = getAbsoluteCoords(landmarks[4], mapping);
        tip = { x: (thumb.x + index.x) / 2, y: (thumb.y + index.y) / 2 };
    } else if (raw === 'ERASE') {
        tip = getAbsoluteCoords(landmarks[11], mapping);
        if (pointOverControls(index) || !canPaintAt(tip, true)) state.eraseSince = null;
        else state.eraseSince ??= now;
        if (state.eraseSince === null || now - state.eraseSince < tracking.eraseHoldMs) mode = 'IDLE';
    } else if (raw === 'CLEAR') {
        if (state.manualDrawing || pointOverControls(index) || pointOverControls(palm)) {
            resetClearHold(message(state.manualDrawing ? 'reason.manual' : 'reason.controls'));
        } else if (!state.palmCleared) {
            state.palmSince ??= now;
            diagnostics.clearElapsed = Math.min(tracking.clearHoldMs, now - state.palmSince);
            const progress = diagnostics.clearElapsed / tracking.clearHoldMs;
            clearWarning.hidden = progress === 1;
            clearProgress.value = progress;
            if (progress === 1) {
                state.palmCleared = true;
                handleClear();
            }
        }
    }

    if (!state.manualDrawing) {
        if (mode === 'DRAW' || mode === 'ERASE') {
            const erasing = mode === 'ERASE';
            if (raw !== 'DRAW') {
                cancelShape();
                if (!state.pinchActive) state.shapeBlocked = false;
            }
            if (state.currentStroke && state.currentStroke.isEraser !== erasing) commitCurrentStroke();
            tip = paintAt(tip, erasing, index);
        } else {
            if (!state.pinchActive && (raw === 'IDLE' || raw === 'SELECT')) finishShape();
            else cancelShape();
            if (!state.pinchActive) state.shapeBlocked = false;
            commitCurrentStroke();
        }
    }
    updateGestureState(mode);
    renderHandOverlay({ landmarks, mapping, tip, mode });
    if (mode === 'SELECT' && !state.manualDrawing) updateDwell(screen, now, raw === 'SELECT');
    if (!debugPanel.hidden && now >= nextDebugUpdate) {
        nextDebugUpdate = now + tracking.debugInterval;
        updateDiagnostics();
    }
}

function getVideoMapping() {
    const sourceWidth = videoEl.videoWidth;
    const sourceHeight = videoEl.videoHeight;
    if (videoMapping?.sourceWidth === sourceWidth && videoMapping.sourceHeight === sourceHeight) return videoMapping;
    const width = videoEl.clientWidth;
    const height = videoEl.clientHeight;
    if (!sourceWidth || !sourceHeight || !width || !height) return null;

    const scale = Math.max(width / sourceWidth, height / sourceHeight);
    videoMapping = {
        sourceWidth, sourceHeight, width, height,
        videoWidth: sourceWidth * scale, videoHeight: sourceHeight * scale
    };
    return videoMapping;
}

function getAbsoluteCoords(landmark, mapping) {
    // The centered, cover-scaled video is mirrored once in CSS.
    const x = (1 - landmark.x) * mapping.videoWidth + (mapping.width - mapping.videoWidth) / 2;
    const y = landmark.y * mapping.videoHeight + (mapping.height - mapping.videoHeight) / 2;
    return {
        x: Math.round(x * drawingCanvas.width / mapping.width),
        y: Math.round(y * drawingCanvas.height / mapping.height)
    };
}

function detectFingerStates(landmarks, width, height) {
    const points = landmarks.map(({ x, y, z = 0 }) => [x * width, y * height, z * width]);
    const distance = (a, b) => Math.hypot(
        points[a][0] - points[b][0], points[a][1] - points[b][1], points[a][2] - points[b][2]
    );
    const angle = (a, b, c) => {
        const sides = distance(a, b) * distance(b, c);
        if (!sides) return 0;
        const dot = points[b].reduce((sum, center, axis) =>
            sum + (points[a][axis] - center) * (points[c][axis] - center), 0);
        return Math.acos(Math.max(-1, Math.min(1, dot / sides))) * 180 / Math.PI;
    };
    const palm = Math.max(1, (distance(0, 9) + distance(5, 17)) / 2);
    const pinchPx = Math.hypot(points[4][0] - points[8][0], points[4][1] - points[8][1]);
    const fingers = {};

    for (const [name, base] of Object.entries(fingerJoints)) {
        if (name === 'thumb') continue;
        const tip = base + 3;
        const jointAngle = angle(base, base + 1, base + 2);
        const distalAngle = angle(base + 1, base + 2, tip);
        const length = distance(base, base + 1) + distance(base + 1, base + 2) + distance(base + 2, tip);
        const reach = length ? distance(base, tip) / length : 0;
        const wrist = (distance(0, tip) - distance(0, base + 1)) / palm;
        const wasOpen = state.fingers[name];
        const open = jointAngle > (wasOpen ? 129 : 142) && distalAngle > (wasOpen ? 117 : 129)
            && reach > (wasOpen ? 0.75 : 0.82) && wrist > (wasOpen ? 0.025 : 0.06);
        const closed = !open && (jointAngle < 128 || distalAngle < 115 || reach < 0.76 || wrist < 0.025);
        // A relaxed, clearly bent finger can count as tucked for SELECT only.
        const resting = !open && (closed || (jointAngle < 140 && reach < 0.86) || distalAngle < 125);
        fingers[name] = { open, closed, resting, angle: jointAngle, distalAngle, reach, wrist, spread: null };
    }
    fingers.thumb = detectThumb(points, distance, angle, palm);
    return { fingers, palm, pinchPx, pinch: pinchPx / palm };
}

function detectThumb(points, distance, angle, palm) {
    const width = distance(17, 5);
    // Pinky base -> index base points toward the thumb for either hand, even when mirrored.
    const projection = (tip, base) => width ? points[5].reduce((sum, value, axis) =>
        sum + (value - points[17][axis]) * (points[tip][axis] - points[base][axis]), 0)
        / (width * palm) : 0;
    const side = projection(4, 5);
    const outward = projection(4, 2);
    const spread = distance(4, 5) / palm;
    const mcp = angle(1, 2, 3);
    const ip = angle(2, 3, 4);
    const { extended, folded, select } = thumbThresholds;
    const valid = width > 0 && mcp > 0 && ip > 0;
    const open = valid && side >= extended.side && outward >= extended.outward
        && spread >= extended.spread && mcp >= extended.mcp && ip >= extended.ip;
    const crossedPalm = side <= folded.crossedSide && outward <= folded.crossedOutward;
    const nearPalm = side <= folded.side && outward <= folded.outward
        && (spread <= folded.spread || mcp < folded.bent || ip < folded.bent);
    const closed = valid && (crossedPalm || nearPalm);
    const selectTucked = valid && !open && (closed || (side < select.side && outward < select.outward));
    const length = distance(1, 2) + distance(2, 3) + distance(3, 4);
    return {
        status: open ? 'EXTENDED' : closed ? 'FOLDED' : 'UNCERTAIN',
        open, closed, selectTucked, side, outward, spread, angle: mcp, distalAngle: ip,
        reach: length ? distance(1, 4) / length : 0, wrist: (distance(0, 4) - distance(0, 2)) / palm
    };
}

function paintAt(point, erasing, index = point) {
    const shape = !erasing && state.drawingTool !== 'pen';
    if (pointOverControls(index) || !canPaintAt(point, erasing)) {
        cancelShape();
        if (shape) state.shapeBlocked = true;
        commitCurrentStroke();
        return point;
    }
    if (shape) {
        if (!state.shapeBlocked) updateShape(point);
        return point;
    }
    return handleDrawOrEraseStep(point, erasing);
}

function handleDrawOrEraseStep(point, isEraser) {
    let stroke = state.currentStroke;
    if (!stroke) {
        const color = colorMap[state.brushColor];
        const size = (isEraser ? state.eraserSize : state.brushSize) / drawingView.scale;
        stroke = new Stroke(color, size, isEraser);
        const start = artworkPoint(point);
        const dot = { x: start.x + 0.01, y: start.y };
        stroke.points.push(start, dot);
        state.currentStroke = stroke;
        state.lastSmoothedPoint = point;
        drawSegment(start, dot, stroke);
        return point;
    }

    const previous = state.lastSmoothedPoint;
    const distance = Math.hypot(point.x - previous.x, point.y - previous.y);
    const weight = Math.min(0.80, tracking.strokeSmoothing + distance / 110);
    const smoothed = {
        x: Math.round(lerp(previous.x, point.x, weight)),
        y: Math.round(lerp(previous.y, point.y, weight))
    };
    if (previous.x !== smoothed.x || previous.y !== smoothed.y) {
        const end = artworkPoint(smoothed);
        drawSegment(stroke.points.at(-1), end, stroke);
        stroke.points.push(end);
        state.lastSmoothedPoint = smoothed;
    }
    return smoothed;
}

function commitCurrentStroke() {
    const stroke = state.currentStroke;
    if (stroke) recordOperation(stroke, stroke.points);
    state.currentStroke = null;
    state.lastSmoothedPoint = null;
}

function recordOperation(operation, points) {
    state.operations.push(operation);
    state.undoStack.push(operation);
    state.redoStack.length = 0;
    if (operation.isEraser) return;
    // Include marks made in newly exposed margins when fitting the artwork on future resizes.
    const radius = operation.size / 2;
    for (const { x, y } of points) {
        artworkBounds.left = Math.min(artworkBounds.left, x - radius);
        artworkBounds.top = Math.min(artworkBounds.top, y - radius);
        artworkBounds.right = Math.max(artworkBounds.right, x + radius);
        artworkBounds.bottom = Math.max(artworkBounds.bottom, y + radius);
    }
}

function setLineStyle(context, operation) {
    context.globalCompositeOperation = operation.isEraser ? 'destination-out' : 'source-over';
    context.strokeStyle = operation.color;
    context.lineWidth = operation.size;
    context.lineCap = 'round';
    context.lineJoin = 'round';
}

function drawSegment(start, end, stroke) {
    setLineStyle(drawCtx, stroke);
    drawCtx.beginPath();
    drawCtx.moveTo(start.x, start.y);
    drawCtx.lineTo(end.x, end.y);
    drawCtx.stroke();
}

function shapeEnd(start, end, type) {
    if (type !== 'square' && type !== 'circle') return end;
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const side = Math.max(Math.abs(dx), Math.abs(dy));
    return { x: start.x + (dx < 0 ? -side : side), y: start.y + (dy < 0 ? -side : side) };
}

function drawShape(context, operation) {
    const { shape, start, end } = operation;
    const left = Math.min(start.x, end.x);
    const top = Math.min(start.y, end.y);
    const width = Math.abs(end.x - start.x);
    const height = Math.abs(end.y - start.y);
    setLineStyle(context, operation);
    context.beginPath();
    switch (shape) {
        case 'line':
            context.moveTo(start.x, start.y);
            context.lineTo(end.x, end.y);
            break;
        case 'rectangle':
        case 'square':
            context.rect(left, top, width, height);
            break;
        case 'circle':
            context.arc(left + width / 2, top + height / 2, width / 2, 0, Math.PI * 2);
            break;
        case 'triangle':
            context.moveTo(left + width / 2, start.y);
            context.lineTo(end.x, end.y);
            context.lineTo(start.x, end.y);
            context.closePath();
            break;
    }
    context.stroke();
}

function canPreviewShape(draft) {
    const a = displayPoint(draft.start);
    const b = displayPoint(draft.end);
    const dx = Math.abs(a.x - b.x);
    const dy = Math.abs(a.y - b.y);
    const hasSize = draft.shape === 'line' ? Math.hypot(dx, dy) >= 2 : Math.min(dx, dy) >= 2;
    return hasSize && b.x >= 0 && b.x <= previewCanvas.width && b.y >= 0 && b.y <= previewCanvas.height
        && !intersectsControls(a, b, draft.size * drawingView.scale / 2);
}

function updateShape(point) {
    const end = artworkPoint(point);
    if (!state.shapeDraft) {
        state.shapeDraft = {
            shape: state.drawingTool, start: end, end, color: colorMap[state.brushColor],
            size: state.brushSize / drawingView.scale, visible: false
        };
        return;
    }
    const draft = state.shapeDraft;
    const next = shapeEnd(draft.start, end, draft.shape);
    if (next.x === draft.end.x && next.y === draft.end.y) return;
    draft.end = next;
    if (draft.visible) clearCanvas(previewCtx, previewCanvas);
    draft.visible = canPreviewShape(draft);
    if (draft.visible) drawShape(previewCtx, draft);
}

function finishShape() {
    const draft = state.shapeDraft;
    if (!draft) return;
    state.shapeDraft = null;
    if (!draft.visible) return;
    clearCanvas(previewCtx, previewCanvas);
    if (!canPreviewShape(draft)) return;
    const { shape, start, end, color, size } = draft;
    const operation = { shape, start, end, color, size };
    drawShape(drawCtx, operation);
    recordOperation(operation, [start, end]);
}

function cancelShape() {
    const draft = state.shapeDraft;
    if (!draft) return;
    if (draft.visible) clearCanvas(previewCtx, previewCanvas);
    state.shapeDraft = null;
    state.shapeBlocked = true;
}

function clearCanvas(context, canvas) {
    const { scale, x, y } = drawingView;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(scale, 0, 0, scale, x, y);
}

function redrawWorkspace() {
    clearCanvas(drawCtx, drawingCanvas);
    clearCanvas(previewCtx, previewCanvas);
    for (const operation of state.operations) {
        if (operation.shape) {
            drawShape(drawCtx, operation);
        } else {
            for (let i = 1; i < operation.points.length; i++) {
                drawSegment(operation.points[i - 1], operation.points[i], operation);
            }
        }
    }
}

function screenPoint(point) {
    const rect = canvasRect ??= drawingCanvas.getBoundingClientRect();
    return {
        x: rect.left + point.x * rect.width / drawingCanvas.width,
        y: rect.top + point.y * rect.height / drawingCanvas.height
    };
}

function controls() {
    return controlRects ??= Array.from(document.querySelectorAll('[data-control-region]'))
        .filter(node => node.getClientRects().length)
        .map(node => node.getBoundingClientRect());
}

function pointOverControls(point) {
    const { x, y } = screenPoint(point);
    return controls().some(rect => x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom);
}

function canPaintAt(point, erasing) {
    if (point.x < 0 || point.x >= drawingCanvas.width || point.y < 0 || point.y >= drawingCanvas.height) return false;
    const radius = (erasing ? state.eraserSize : state.brushSize) / 2;
    return !intersectsControls(state.lastSmoothedPoint ?? point, point, radius);
}

function intersectsControls(start, end, radius) {
    const a = screenPoint(start);
    const b = screenPoint(end);
    return controls().some(rect =>
        Math.min(a.x, b.x) - radius <= rect.right && Math.max(a.x, b.x) + radius >= rect.left
        && Math.min(a.y, b.y) - radius <= rect.bottom && Math.max(a.y, b.y) + radius >= rect.top);
}

function cancelDwell(reason, hidePointer = true) {
    if (dwell) {
        dwell.target.classList.remove('dwell-hover');
        dwell.target.style.removeProperty('--dwell-progress');
        diagnostics.dwellReset = reason;
    }
    dwell = null;
    diagnostics.hover = null;
    diagnostics.dwellElapsed = 0;
    diagnostics.dwellStatus = 'idle';
    if (hidePointer && !selectCursor.hidden) selectCursor.hidden = true;
}

function dwellTargets() {
    if (dwellGeometry) return dwellGeometry;
    const targets = Array.from(document.querySelectorAll('button[data-dwell-target]'))
        .map(target => {
            const box = target.getBoundingClientRect();
            return { target, box, circular: target.classList.contains('color-bubble') };
        })
        .filter(({ target, box }) => box.width > 0 && box.height > 0
            && getComputedStyle(target).visibility === 'visible');

    for (const item of targets) {
        let gap = Infinity;
        for (const other of targets) {
            if (other === item) continue;
            const a = item.box;
            const b = other.box;
            gap = Math.min(gap, Math.hypot(Math.max(0, a.left - b.right, b.left - a.right),
                Math.max(0, a.top - b.bottom, b.top - a.bottom)));
        }
        item.margin = Math.max(0, Math.min(tracking.dwellTolerance, gap / 2 - 1));
    }
    return dwellGeometry = targets;
}

function updateDwell({ x, y }, now, confirmed) {
    if (openMenu?.contains(document.elementFromPoint(x, y))) {
        cancelDwell(message('reason.controls'));
        return;
    }
    const targets = dwellTargets();
    const inside = ({ box, circular }, margin = 0) => {
        if (!circular) return x >= box.left - margin && x <= box.right + margin
            && y >= box.top - margin && y <= box.bottom + margin;
        const rx = box.width / 2;
        const ry = box.height / 2;
        return ((x - box.left - rx) / (rx + margin)) ** 2
            + ((y - box.top - ry) / (ry + margin)) ** 2 <= 1;
    };
    const direct = targets.find(item => inside(item));
    const retained = dwell && targets.find(item => item.target === dwell.target);
    const hit = direct ?? (retained && inside(retained, retained.margin) ? retained : null);
    if (hit?.target !== dwell?.target) {
        cancelDwell(message(hit ? 'reason.movedTarget' : 'reason.leftTarget'), false);
        if (hit && confirmed && !hit.target.disabled) {
            dwell = { target: hit.target, elapsed: 0, lastAt: now, confirmed: true, triggered: false };
            dwell.target.classList.add('dwell-hover');
        }
    }

    selectCursor.hidden = false;
    selectCursor.style.transform = 'translate(' + x + 'px, ' + y + 'px)';
    diagnostics.hover = hit && !hit.target.disabled ? hit.target.dataset.dwellTarget : null;
    if (!dwell) return;
    if (dwell.target.disabled && !dwell.triggered) {
        cancelDwell(message('reason.leftTarget'), false);
        return;
    }
    if (confirmed && dwell.confirmed && !dwell.triggered) dwell.elapsed += now - dwell.lastAt;
    dwell.lastAt = now;
    dwell.confirmed = confirmed;
    const progress = Math.min(1, dwell.elapsed / state.dwellMs);
    diagnostics.dwellElapsed = Math.min(dwell.elapsed, state.dwellMs);
    diagnostics.dwellStatus = dwell.triggered ? 'selected' : confirmed ? 'holding' : 'paused';
    if (!dwell.triggered) dwell.target.style.setProperty('--dwell-progress', progress + 'turn');
    if (confirmed && progress === 1 && !dwell.triggered) {
        dwell.triggered = true;
        diagnostics.dwellStatus = 'selected';
        dwell.target.click();
    }
}

let lastHandOverlay = null;

function renderHandOverlay(hand = lastHandOverlay) {
    lastHandOverlay = hand;
    handsCtx.clearRect(0, 0, handsCanvas.width, handsCanvas.height);
    if (!hand) return;

    const { landmarks, mapping, tip, mode } = hand;
    handsCtx.save();
    if (state.showLandmarks) {
        const points = landmarks.map(point => getAbsoluteCoords(point, mapping));
        const index = points[8];
        handsCtx.beginPath();
        for (const [a, b] of handConnections) {
            handsCtx.moveTo(points[a].x, points[a].y);
            handsCtx.lineTo(points[b].x, points[b].y);
        }
        handsCtx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
        handsCtx.lineWidth = 5;
        handsCtx.stroke();
        handsCtx.strokeStyle = '#72ff4d';
        handsCtx.lineWidth = 2.5;
        handsCtx.stroke();

        handsCtx.beginPath();
        for (const point of points) {
            if (point === index) continue;
            handsCtx.moveTo(point.x + 4, point.y);
            handsCtx.arc(point.x, point.y, 4, 0, Math.PI * 2);
        }
        handsCtx.fillStyle = '#72ff4d';
        handsCtx.fill();
        handsCtx.strokeStyle = '#082508';
        handsCtx.lineWidth = 1.5;
        handsCtx.stroke();

        handsCtx.beginPath();
        handsCtx.arc(index.x, index.y, 4, 0, Math.PI * 2);
        handsCtx.fillStyle = '#05c8f2';
        handsCtx.fill();
        handsCtx.strokeStyle = '#072938';
        handsCtx.stroke();
    }
    if (mode === 'DRAW' || mode === 'ERASE') {
        const erasing = mode === 'ERASE';
        handsCtx.beginPath();
        // Center the diameter on the same point and radius as the erase stroke.
        handsCtx.arc(tip.x, tip.y, erasing ? state.eraserSize / 2 : 4, 0, Math.PI * 2);
        if (erasing) {
            handsCtx.fillStyle = 'rgba(255, 116, 161, .08)';
            handsCtx.fill();
        } else {
            handsCtx.fillStyle = colorMap[state.brushColor];
            handsCtx.fill();
        }
        handsCtx.strokeStyle = '#14151c';
        handsCtx.lineWidth = 3;
        handsCtx.stroke();
        handsCtx.strokeStyle = erasing ? '#ffbed4' : '#fff';
        handsCtx.lineWidth = 1;
        if (erasing) handsCtx.setLineDash([4, 3]);
        handsCtx.stroke();
        if (erasing) {
            handsCtx.setLineDash([]);
            handsCtx.beginPath();
            handsCtx.moveTo(tip.x - 3, tip.y);
            handsCtx.lineTo(tip.x + 3, tip.y);
            handsCtx.moveTo(tip.x, tip.y - 3);
            handsCtx.lineTo(tip.x, tip.y + 3);
            handsCtx.strokeStyle = '#14151c';
            handsCtx.lineWidth = 3;
            handsCtx.stroke();
            handsCtx.strokeStyle = '#fff';
            handsCtx.lineWidth = 1;
            handsCtx.stroke();
        }
    }
    handsCtx.restore();
    if (cameraSession) cameraSession.measurements.renders++;
}

/**
 * Triggered operations logic (Undo, Redo, Clear, Export)
 */
function handleUndo() {
    cancelShape();
    commitCurrentStroke();
    const action = state.undoStack.pop();
    if (!action) {
        showToast('toast.undoEmpty', 'info');
        return;
    }
    if (action.before) state.operations = action.before.slice();
    else state.operations.pop();
    state.redoStack.push(action);
    redrawWorkspace();
    showToast(action.before ? 'toast.restored' : action.shape ? 'toast.shapeUndone' : 'toast.strokeUndone', 'info');
}

function handleRedo() {
    cancelShape();
    commitCurrentStroke();
    const action = state.redoStack.pop();
    if (!action) {
        showToast('toast.redoEmpty', 'info');
        return;
    }
    if (action.before) state.operations = [];
    else state.operations.push(action);
    state.undoStack.push(action);
    redrawWorkspace();
    showToast(action.before ? 'toast.clearedAgain' : action.shape ? 'toast.shapeRedone' : 'toast.strokeRedone', 'info');
}

function handleClear() {
    cancelShape();
    commitCurrentStroke();
    if (!state.operations.length) return;
    state.undoStack.push({ before: state.operations });
    state.operations = [];
    state.redoStack.length = 0;
    redrawWorkspace();
    showToast('toast.cleared', 'info');
}

function handleExport() {
    if (!state.operations.length && !state.currentStroke) {
        showToast('toast.empty', 'error');
        return;
    }
    const link = document.createElement('a');
    link.download = 'aurora_air_canvas_' + Date.now() + '.png';
    link.href = drawingCanvas.toDataURL('image/png');
    link.click();
    showToast('toast.saved', 'success');
}

/**
 * UI Gesture status update bindings
 */
function updateGestureState(mode) {
    if (state.currentGesture === mode) return;
    
    state.currentGesture = mode;
    gestureTextEl.textContent = t('gesture.' + mode);
    
    // Remove previous modes
    gestureBadgeEl.className = 'mode-badge';
    
    let lucideName = 'hand';
    
    if (mode === 'IDLE') {
        gestureBadgeEl.classList.add('mode-idle');
        lucideName = 'hand';
    } else if (mode === 'DRAW') {
        gestureBadgeEl.classList.add('mode-draw');
        lucideName = 'pen-tool';
    } else if (mode === 'SELECT') {
        gestureBadgeEl.classList.add('mode-select');
        lucideName = 'pointer';
    } else if (mode === 'ERASE') {
        gestureBadgeEl.classList.add('mode-erase');
        lucideName = 'eraser';
    } else if (mode === 'CLEAR') {
        gestureBadgeEl.classList.add('mode-clear');
        lucideName = 'refresh-cw';
    }
    
    // Redraw icon
    const icon = document.createElement('i');
    icon.setAttribute('data-lucide', lucideName);
    gestureBadgeEl.querySelector('.gesture-icon')?.replaceChildren(icon);
    renderIcons();
}

/**
 * UI Finger status markers updates
 */
function updateFingersUI(fingers) {
    for (const name in fingers) {
        const { open } = fingers[name];
        if (open === state.fingers[name]) continue;
        state.fingers[name] = open;
        fingerIndicators[name].classList.toggle('active', open);
    }
}

/**
 * Lerp helper function for stroke path smoothing interpolation
 */
function lerp(start, end, amt) {
    return (1 - amt) * start + amt * end;
}

/**
 * Toast notifications floating layer
 */
function showToast(text, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconName = 'info';
    if (type === 'success') iconName = 'check-circle';
    else if (type === 'error') iconName = 'alert-triangle';
    
    const icon = document.createElement('i');
    icon.setAttribute('data-lucide', iconName);
    icon.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    const content = typeof text === 'string' ? message(text) : text;
    toastMessages.set(label, content);
    label.textContent = display(content);
    toast.appendChild(icon);
    toast.appendChild(label);
    container.appendChild(toast);
    renderIcons();
    
    // Fade out and remove after 3s
    setTimeout(() => {
        toast.style.animation = 'toast-in 0.4s reverse cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards';
        toast.addEventListener('animationend', () => {
            toastMessages.delete(label);
            toast.remove();
        });
    }, 3200);
}
