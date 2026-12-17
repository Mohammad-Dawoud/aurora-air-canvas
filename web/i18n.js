// Each entry holds Arabic first and English second.
const localization = (() => {
    const strings = {
        "offlineText": ["النموذج والأيقونات مرفقة مع المشروع للتشغيل دون اتصال.", "The model and icons are bundled with the app for offline use."],
        "about.offline": ["التشغيل دون إنترنت", "Offline operation"],
        "privacyText": ["تُعالَج إطارات الكاميرا داخل المتصفح، ولا تُرسَل إلى خادم خارجي.", "Camera frames are processed in the browser and never sent to an external server."],
        "about.use.design": ["التصميم الرقمي", "Digital design"],
        "about.use.games": ["الألعاب والواقع الممتد", "Gaming and extended reality"],
        "about.use.education": ["اللوحات التعليمية", "Interactive teaching boards"],
        "about.use.touchless": ["التحكم دون لمس", "Touchless control"],
        "about.concept.geometry": ["الإحداثيات والهندسة", "Coordinates and geometry"],
        "about.concept.motion": ["تتبّع الحركة", "Motion tracking"],
        "about.concept.vision": ["الرؤية الحاسوبية", "Computer vision"],
        "about.concept.ai": ["الذكاء الاصطناعي", "Artificial intelligence"],
        "idea": ["تتحوّل حركة يدك أمام الكاميرا إلى خطوط وأشكال على اللوحة، دون لمس الشاشة.", "Move your hand in front of the camera to draw lines and shapes without touching the screen."],
        "about.stat.colors": ["ألوان", "Colors"],
        "about.number.colors": ["١٠", "10"],
        "about.stat.gestures": ["إيماءات", "Gestures"],
        "about.number.gestures": ["٥", "5"],
        "about.stat.landmarks": ["نقطة لتتبع اليد", "Hand landmarks"],
        "about.number.landmarks": ["٢١", "21"],
        "camera.hint": ["ابدأ الرسم والتحكم باستخدام إيماءات يدك", "Start drawing and controlling the canvas with hand gestures."],
        "menu.eraser": ["الممحاة اليدوية", "Manual eraser"],
        "menu.export": ["حفظ PNG", "Save PNG"],
        "menu.help": ["مساعدة", "Help"],
        "menu.view": ["عرض", "View"],
        "menu.edit": ["تحرير", "Edit"],
        "menu.file": ["ملف", "File"],
        "ui.information": ["المعلومات والإعدادات", "Information and settings"],
        "ui.cameraDisplay": ["الكاميرا والعرض", "Camera and display"],
        "product.name": ["الرسم في الهواء", "Air Canvas"],
        "product.description": ["ارسم بإيماءات يدك باستخدام الذكاء الاصطناعي", "Draw in the air using AI-powered hand tracking"],
        "ui.canvas": ["مساحة الرسم", "Drawing surface"],
        "ui.tracking": ["حالة التتبع", "Tracking status"],
        "ui.guide": ["دليل الإيماءات", "Gesture guide"],
        "ui.guideShort": ["الإيماءات", "Guide"],
        "ui.settings": ["الإعدادات", "Settings"],
        "ui.whiteboard": ["اللوحة البيضاء", "Whiteboard"],
        "ui.toggleWhiteboard": ["التبديل بين الكاميرا واللوحة البيضاء", "Toggle camera and whiteboard"],
        "ui.fullscreen": ["ملء الشاشة", "Fullscreen"],
        "ui.exitFullscreen": ["الخروج من ملء الشاشة", "Exit fullscreen"],
        "ui.about": ["حول المشروع", "About the project"],
        "ui.aboutShort": ["حول المشروع", "About"],
        "ui.close": ["إغلاق", "Close"],
        "ui.palette": ["ألوان القلم", "Brush colors"],
        "ui.clearProgress": ["تقدم مسح اللوحة", "Clear hold progress"],
        "ui.performance": ["وضع الأداء", "Performance mode"],
        "ui.dwellDuration": ["مدة تثبيت المؤشر لاختيار أداة أو لون", "Tool and color selection dwell duration"],
        "ui.dwellMore": ["إطالة مدة التثبيت", "Longer dwell"],
        "ui.dwellLess": ["تقليل مدة التثبيت", "Shorter dwell"],
        "ui.dwellLabel": ["مدة الاختيار بالتثبيت", "Dwell selection time"],
        "ui.language": ["اللغة", "Language"],
        "ui.debug": ["التشخيص", "Diagnostics"],
        "ui.fingers": ["حالة الأصابع", "Finger status"],
        "ui.shapeChoice": ["القلم والأشكال الهندسية", "Pen and geometric shapes"],
        "ui.tools": ["أدوات الرسم", "Drawing tools"],
        "ui.eraser": ["الممحاة", "Eraser"],
        "ui.pointerEraser": ["ممحاة الفأرة واللمس", "Pointer eraser"],
        "ui.penSmaller": ["تقليل سماكة القلم", "Decrease pen size"],
        "ui.penBigger": ["زيادة سماكة القلم", "Increase pen size"],
        "ui.penSize": ["سماكة القلم", "Pen size"],
        "ui.eraserSmaller": ["تقليل حجم الممحاة", "Decrease eraser size"],
        "ui.eraserBigger": ["زيادة حجم الممحاة", "Increase eraser size"],
        "ui.eraserSize": ["حجم الممحاة", "Eraser size"],
        "ui.actions": ["إجراءات اللوحة", "Canvas actions"],
        "ui.undo": ["تراجع", "Undo"],
        "ui.redo": ["إعادة", "Redo"],
        "ui.clear": ["مسح اللوحة", "Clear canvas"],
        "ui.save": ["حفظ الرسم", "Save drawing"],
        "ui.landmarks": ["نقاط تتبع اليد", "Hand landmarks"],
        "tool.pen": ["القلم الحر", "Freehand Pen"],
        "tool.line": ["خط مستقيم", "Straight Line"],
        "tool.rectangle": ["مستطيل", "Rectangle"],
        "tool.square": ["مربع", "Square"],
        "tool.circle": ["دائرة", "Circle"],
        "tool.triangle": ["مثلث", "Triangle"],
        "profile.performance": ["أداء سريع", "Performance"],
        "profile.balanced": ["متوازن", "Balanced"],
        "profile.high": ["جودة عالية", "High Quality"],
        "gesture.DRAW": ["الرسم", "Draw"],
        "gesture.ERASE": ["الممحاة", "Erase"],
        "gesture.SELECT": ["الاختيار", "Select"],
        "gesture.CLEAR": ["مسح اللوحة", "Clear"],
        "gesture.IDLE": ["التوقف", "Idle"],
        "color.Cyan": ["سماوي", "Cyan"],
        "color.Purple": ["أرجواني", "Purple"],
        "color.Green": ["أخضر", "Green"],
        "color.White": ["أبيض", "White"],
        "color.Red": ["أحمر", "Red"],
        "color.Black": ["أسود", "Black"],
        "color.Blue": ["أزرق", "Blue"],
        "color.Yellow": ["أصفر", "Yellow"],
        "color.Orange": ["برتقالي", "Orange"],
        "color.Violet": ["بنفسجي", "Violet"],
        "finger.thumb": ["الإبهام", "Thumb"],
        "finger.index": ["السبابة", "Index"],
        "finger.middle": ["الوسطى", "Middle"],
        "finger.ring": ["البنصر", "Ring"],
        "finger.pinky": ["الخنصر", "Pinky"],
        "finger.up": ["مرفوع", "Up"],
        "finger.down": ["مطوي", "Down"],
        "finger.uncertain": ["غير مؤكد", "Uncertain"],
        "thumb.EXTENDED": ["ممتد", "Extended"],
        "thumb.FOLDED": ["مطوي", "Folded"],
        "thumb.UNCERTAIN": ["غير مؤكد", "Uncertain"],
        "model.notLoaded": ["لم يُحمَّل", "Not loaded"],
        "model.loading": ["جارٍ التحميل", "Loading"],
        "model.ready": ["جاهز", "Ready"],
        "model.failed": ["تعذّر التحميل", "Failed"],
        "model.stopped": ["متوقف", "Stopped"],
        "model.restarting": ["جارٍ إعادة التهيئة", "Restarting"],
        "track.none": ["لا يوجد", "None"],
        "track.opening": ["جارٍ الفتح", "Opening"],
        "track.live": ["نشط", "Live"],
        "track.ended": ["منتهٍ", "Ended"],
        "track.muted": ["متوقف مؤقتًا", "Muted"],
        "track.unmuted": ["يعمل", "Unmuted"],
        "camera.inactive": ["الكاميرا متوقفة", "Webcam inactive"],
        "camera.starting": ["جارٍ تهيئة الكاميرا", "Starting camera"],
        "camera.waiting": ["في انتظار إذن الكاميرا", "Waiting for camera access"],
        "camera.streaming": ["الكاميرا تعمل", "Camera streaming"],
        "camera.switching": ["جارٍ تغيير وضع الأداء", "Switching performance mode"],
        "camera.error": ["تعذّر تشغيل الكاميرا", "Camera error"],
        "camera.reconnecting": ["جارٍ إعادة الاتصال بالكاميرا", "Reconnecting camera"],
        "camera.start": ["تشغيل الكاميرا", "Start Camera"],
        "camera.stop": ["إيقاف الكاميرا", "Stop Camera"],
        "camera.cancel": ["إلغاء تشغيل الكاميرا", "Cancel Camera Start"],
        "camera.cancelRestart": ["إلغاء إعادة تشغيل الكاميرا", "Cancel Camera Restart"],
        "camera.retry": ["إعادة المحاولة", "Retry Camera"],
        "error.modelMissing": ["تعذّر تحميل MediaPipe. تأكّد من نسخ مجلد المشروع كاملًا، ثم أعد تحميل الصفحة.", "MediaPipe could not load. Make sure the whole project folder was copied, then reload the page."],
        "error.secureContext": ["تحتاج الكاميرا إلى متصفح متوافق وعنوان محلي أو اتصال آمن.", "Camera access requires localhost or HTTPS and a compatible browser."],
        "error.modelTimeout": ["انتهت مهلة تحميل نموذج تتبع اليد.", "The hand tracking model took too long to load."],
        "error.modelInit": ["تعذّر بدء نموذج تتبّع اليد. {detail}", "The hand tracking model could not start. {detail}"],
        "error.modelInitUnknown": ["تحقّق من توفر ملفات النموذج المحلية ومن دعم المتصفح لتقنيتَي WebGL وWebAssembly، ثم حاول مجددًا.", "Check that the local model files are present and that your browser supports WebGL and WebAssembly, then try again."],
        "error.modelClosing": ["جلسة تتبّع اليد السابقة لا تزال تُغلَق.", "The previous hand tracking session is still closing."],
        "error.trackUnavailable": ["تعذّر العثور على بث كاميرا نشط.", "No live camera video track was available."],
        "error.trackEnded": ["انتهى بث الكاميرا.", "The camera video track ended."],
        "error.trackInactive": ["توقّف بث الكاميرا.", "The camera stream became inactive."],
        "error.trackPlay": ["تعذّر تشغيل فيديو الكاميرا في المتصفح.", "The browser could not play the camera video."],
        "error.videoTimeout": ["انتهت مهلة بدء فيديو الكاميرا.", "The camera took too long to start playing."],
        "error.trackMuted": ["استمر توقف بث الفيديو مؤقتًا.", "The camera video track stayed muted."],
        "error.noFrames": ["توقف وصول إطارات الكاميرا أو نتائج التتبع.", "Camera or hand tracking stopped producing frames."],
        "error.cameraBusy": ["الكاميرا غير متاحة مؤقتًا. تحقق من التطبيقات الأخرى التي تستخدمها.", "The camera is temporarily unavailable. Check other apps using it."],
        "error.denied": ["لم يُمنح التطبيق إذن الكاميرا. اسمح بالوصول إليها من المتصفح وحاول مجددًا.", "Camera access was denied. Allow camera access in your browser and try again."],
        "error.cameraNotFound": ["لم يعثر المتصفح على كاميرا. تحقّق من توصيلها.", "No camera was found. Check that it is connected."],
        "error.cameraConstraints": ["الكاميرا لا تدعم إعدادات الفيديو المطلوبة.", "The camera does not support the requested video settings."],
        "error.cameraStart": ["تعذّر تشغيل الكاميرا. تحقّق من توصيلها وإذن المتصفح.", "The camera could not start. Check its connection and browser permission."],
        "error.frameTimeout": ["انتهت مهلة معالجة إطار الفيديو.", "MediaPipe frame processing timed out."],
        "error.frame": ["تعذّرت معالجة إطار الفيديو.", "Could not process a video frame."],
        "error.retry": ["{detail} اضغط إعادة المحاولة للمتابعة.", "{detail} Use Retry Camera to try again."],
        "error.reconnect": ["{detail} جارٍ إعادة الاتصال…", "{detail} Reconnecting…"],
        "toast.ready": ["التطبيق جاهز. شغّل الكاميرا لترسم بيدك.", "Air Canvas is ready. Start the camera to draw with your hand."],
        "toast.color": ["اللون المختار هو {color}", "Selected color: {color}"],
        "toast.fullscreen": ["جرّب النقر أو اللمس مباشرةً، أو استخدم لوحة المفاتيح للدخول إلى ملء الشاشة.", "Use a mouse click, touch, or keyboard to enter fullscreen."],
        "toast.undoEmpty": ["لا توجد عملية للتراجع عنها.", "Nothing to undo."],
        "toast.redoEmpty": ["لا توجد عملية لإعادتها.", "Nothing to redo."],
        "toast.restored": ["استُعيد الرسم.", "Canvas restored."],
        "toast.shapeUndone": ["أُزيل الشكل.", "Shape undone."],
        "toast.strokeUndone": ["تم التراجع عن الضربة.", "Stroke undone."],
        "toast.clearedAgain": ["مُسحت اللوحة مجددًا.", "Canvas cleared again."],
        "toast.shapeRedone": ["أُعيد الشكل.", "Shape redone."],
        "toast.strokeRedone": ["أُعيدت الضربة.", "Stroke redone."],
        "toast.cleared": ["مُسحت اللوحة. استخدم زر التراجع لاستعادة الرسم.", "Canvas cleared. Undo to restore it."],
        "toast.empty": ["ارسم شيئًا أولًا لحفظه.", "Draw something before saving."],
        "toast.saved": ["حُفظ الرسم بصيغة PNG بخلفية شفافة.", "Drawing exported as a transparent PNG."],
        "clear.warning": ["أبقِ كفّك مفتوحة لمسح اللوحة. يمكنك استعادة الرسم بزر التراجع.", "Keep your palm open to clear the canvas. Undo can restore it."],
        "guide.draw": ["قرّب الإبهام والسبابة وحرّك يدك لرسم الخطوط أو الأشكال.", "Pinch your thumb and index finger, then move your hand to draw lines or shapes."],
        "guide.select": ["ارفع السبابة وحدها وثبّت المؤشر فوق لون أو أداة رسم أو زر لتغيير الحجم.", "Raise just your index finger and hold the pointer over a color, drawing tool, or size button."],
        "guide.erase": ["ارفع أربعة أصابع واطوِ الإبهام. حرّك الإصبع الأوسط لتوجيه مؤشر الممحاة.", "Raise four fingers with your thumb folded. Move your middle finger to guide the eraser."],
        "guide.clear": ["افتح الأصابع الخمسة لثانيتين متواصلتين. يمكنك استعادة الرسم بزر التراجع.", "Hold all five fingers open for two seconds. Undo restores the drawing."],
        "guide.idle": ["أغلق قبضة يدك للتوقف.", "Close your fist to stop."],
        "guide.tools": ["اختر القلم والأشكال والألوان وثبّت المؤشر فوق + أو − لتغيير سماكة القلم أو حجم الممحاة. استخدم الفأرة أو اللمس لبقية أزرار الواجهة.", "Use dwell to choose the pen, shapes, and colors or hold over + or − to adjust pen or eraser size. Use a mouse or touch for the remaining controls."],
        "guide.shapes": ["لرسم شكل، اختره، ثم قرّب الإبهام والسبابة، وحرّك يدك، وباعد بين الإصبعين لتثبيته.", "To draw a shape, choose it, pinch, move your hand, then release the pinch to place it."],
        "guide.background": ["تبديل الخلفية", "Toggle background"],
        "about.ideaTitle": ["فكرة المشروع", "The idea"],
        "about.idea": ["يسمح التطبيق بالرسم والكتابة وإنشاء الأشكال بإيماءات اليد، دون لمس الشاشة أو استخدام قلم إلكتروني. تحلّل الرؤية الحاسوبية والذكاء الاصطناعي صور الكاميرا لتحويل حركة اليد إلى أوامر رقمية.", "Draw, write, and create shapes with hand gestures without touching the screen or using a stylus. Computer vision and AI turn hand movement in the camera image into digital commands."],
        "about.how": ["كيف يعمل المشروع؟", "How it works"],
        "about.step.capture": ["التقاط الصورة", "Capture the image"],
        "about.step.landmarks": ["اكتشاف نقاط اليد", "Detect hand landmarks"],
        "about.step.analyze": ["تحليل الإيماءة", "Recognize the gesture"],
        "about.step.action": ["تنفيذ أمر الرسم", "Apply the drawing command"],
        "about.concepts": ["المفاهيم العلمية", "Scientific concepts"],
        "about.uses": ["التطبيقات العملية", "Practical applications"],
        "about.privacy": ["خصوصية الكاميرا", "Camera privacy"],
        "about.privacyText": ["يعالج نموذج تتبع اليد إطارات الكاميرا داخل المتصفح. لا يرسل التطبيق إطارات الفيديو إلى خادم خارجي للتتبع. يحمّل التطبيق النموذج والأيقونات من ملفاته المحلية، ويمكن تشغيله دون اتصال بالإنترنت.", "The hand tracking model processes camera frames inside the browser. The app does not send video frames to an external server for tracking. The app loads the model and icons from local files and can run without an internet connection."],
        "about.tech": ["التقنيات المستخدمة", "Technologies"],
        "about.repository": ["مستودع المشروع على GitHub", "Project repository on GitHub"],
        "unit.px": ["بكسل", "px"],
        "unit.ms": ["ملّي ثانية", "ms"],
        "unit.fps": ["إطار/ث", "FPS"],
        "unit.degree": ["°", "°"],
        "debug.camera": ["الكاميرا", "Camera"],
        "debug.model": ["نموذج MediaPipe", "MediaPipe model"],
        "debug.track": ["مسار الفيديو", "Video track"],
        "debug.mode": ["وضع الأداء", "Performance mode"],
        "debug.complexity": ["تعقيد النموذج", "Model complexity"],
        "debug.resolution": ["الدقة الفعلية", "Actual resolution"],
        "debug.cameraFps": ["معدل إطارات الكاميرا", "Camera frame rate"],
        "debug.aiFps": ["معدل تحليل الإطارات", "AI processing frame rate"],
        "debug.renderFps": ["معدل رسم المؤشر", "Rendering frame rate"],
        "debug.inference": ["متوسط زمن الاستدلال", "Average inference time"],
        "debug.processing": ["متوسط زمن معالجة الإطار", "Average frame processing time"],
        "debug.skipped": ["الإطارات المتجاوَزة", "Skipped frames"],
        "debug.observed": ["مرصود", "observed"],
        "debug.hands": ["عدد الأيدي", "Hands"],
        "debug.raw": ["الإيماءة المكتشفة", "Detected gesture"],
        "debug.active": ["الإيماءة النشطة", "Active gesture"],
        "debug.indexCanvas": ["السبابة داخل اللوحة (بكسل)", "Index in canvas (px)"],
        "debug.indexViewport": ["السبابة داخل النافذة (بكسل)", "Index in viewport (px)"],
        "debug.hover": ["العنصر تحت المؤشر", "Target under pointer"],
        "debug.dwell": ["حالة التثبيت", "Dwell status"],
        "debug.dwellElapsed": ["زمن التثبيت", "Elapsed dwell"],
        "debug.dwellReset": ["آخر سبب لإلغاء التثبيت", "Last dwell reset"],
        "debug.gestureReason": ["سبب اختيار الإيماءة", "Gesture reason"],
        "debug.clear": ["حالة المسح", "Clear status"],
        "debug.clearReset": ["آخر سبب لإلغاء المسح", "Last clear reset"],
        "debug.frameErrors": ["أخطاء معالجة الإطارات", "Frame processing errors"],
        "debug.last": ["آخر خطأ", "Last error"],
        "debug.palm": ["حجم الكف", "Palm size"],
        "debug.pinch": ["مسافة القرص", "Pinch distance"],
        "debug.palms": ["من حجم الكف", "palm widths"],
        "debug.thumb": ["وضع الإبهام", "Thumb pose"],
        "debug.mcp": ["مفصل القاعدة", "Base joint (MCP)"],
        "debug.ip": ["المفصل الطرفي", "Tip joint (IP)"],
        "debug.thumbGeometry": ["الإبهام نسبةً إلى الكف", "Thumb relative to palm"],
        "debug.side": ["الموضع الجانبي", "Side"],
        "debug.outward": ["الاتجاه للخارج", "Outward"],
        "debug.indexDistance": ["المسافة إلى قاعدة السبابة", "Distance to index base"],
        "debug.reach": ["الامتداد", "Reach"],
        "debug.wrist": ["نسبة البعد عن المعصم", "Wrist ratio"],
        "debug.spread": ["التباعد", "Spread"],
        "debug.none": ["لا يوجد", "None"],
        "dwell.idle": ["في الانتظار", "Idle"],
        "dwell.holding": ["جارٍ التثبيت", "Holding"],
        "dwell.selected": ["تم الاختيار", "Selected"],
        "dwell.paused": ["متوقف مؤقتًا لعدم وضوح إشارة الاختيار", "Paused: uncertain select"],
        "clear.idle": ["في الانتظار", "Idle"],
        "clear.holding": ["جارٍ العد", "Holding"],
        "clear.complete": ["اكتمل المسح", "Completed"],
        "reason.reset": ["أُعيد ضبط التتبع", "Tracking reset"],
        "reason.lost": ["اختفت اليد", "Hand lost"],
        "reason.mapping": ["تعذّر تحديد موضع الفيديو", "Video mapping unavailable"],
        "reason.gap": ["انقطع تسلسل الإطارات", "Frame gap"],
        "reason.four": ["أربعة أصابع مرفوعة والإبهام {thumb}", "Four fingers up; thumb {thumb}"],
        "reason.index": ["السبابة مرفوعة وبقية الأصابع مطوية", "Index up; other fingers tucked"],
        "reason.pinch": ["تقارب الإبهام والسبابة", "Thumb/index pinch"],
        "reason.unknown": ["الإشارة غير معروفة", "No recognized pose"],
        "reason.manual": ["الرسم بالفأرة أو اللمس", "Manual drawing"],
        "reason.changed": ["تغيّرت الإيماءة إلى {gesture}", "Gesture changed to {gesture}"],
        "reason.thumb": ["الإبهام {thumb}", "Thumb {thumb}"],
        "reason.released": ["تغيّر وضع الكف إلى {gesture}", "Open palm released ({gesture})"],
        "reason.controls": ["المؤشر فوق أدوات الواجهة", "Over controls"],
        "reason.movedTarget": ["انتقل المؤشر إلى عنصر آخر", "Moved to another target"],
        "reason.leftTarget": ["غادر المؤشر العنصر", "Left the target"]
    };
    const preferenceKey = 'air-canvas-language';
    const formatters = new Map();
    let language = 'ar';

    try {
        if (localStorage.getItem(preferenceKey) === 'en') language = 'en';
    } catch {
        // The default still works when storage is blocked.
    }

    const message = (key, values = {}) => ({ key, values });
    function t(key, values = {}) {
        const template = strings[key]?.[language === 'ar' ? 0 : 1] ?? key;
        return template.replace(/\{(\w+)\}/g, (_, name) => display(values[name] ?? ''));
    }

    function display(value) {
        return typeof value === 'object' && value !== null ? t(value.key, value.values) : String(value);
    }

    function number(value, decimals = 0) {
        const key = language + ':' + decimals;
        if (!formatters.has(key)) {
            formatters.set(key, new Intl.NumberFormat(language === 'ar' ? 'ar-u-nu-arab' : 'en', {
                minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: false
            }));
        }
        return formatters.get(key).format(value);
    }

    function measure(value, unit, decimals = 0) {
        return number(value, decimals) + '\u00a0' + t('unit.' + unit);
    }

    function apply() {
        document.documentElement.lang = language;
        document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
        document.title = t('product.name');
        for (const node of document.querySelectorAll('[data-i18n]')) node.textContent = t(node.dataset.i18n);
        for (const attribute of ['aria-label', 'title', 'content']) {
            const source = 'data-i18n-' + attribute;
            for (const node of document.querySelectorAll('[' + source + ']')) {
                node.setAttribute(attribute, t(node.getAttribute(source)));
            }
        }
    }

    function setLanguage(next) {
        language = next === 'en' ? 'en' : 'ar';
        try {
            localStorage.setItem(preferenceKey, language);
        } catch {
            // The language still changes for the current visit.
        }
    }

    return { t, message, display, number, measure, apply, setLanguage, get language() { return language; } };
})();

