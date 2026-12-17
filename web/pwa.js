(() => {
    const status = document.getElementById('pwa-status');
    const notice = document.getElementById('pwa-notice');
    const retry = document.getElementById('pwa-retry');
    const update = document.getElementById('pwa-update');
    const install = document.getElementById('pwa-install');
    const instructions = document.getElementById('pwa-install-help');
    const worker = navigator.serviceWorker;
    const development = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
        && new URLSearchParams(location.search).get('dev') === '1';
    let registration, installPrompt, requestedUpdate;
    let offlineReady = false;
    let installedHere = false;
    let failed = false;
    let updateNotice = '';
    let originReachable = navigator.onLine;
    let probeId = 0;
    const standalone = matchMedia('(display-mode: standalone)');

    function label(element, key) {
        element.dataset.i18n = key;
        element.textContent = localization.t(key);
    }

    function render() {
        const storageState = offlineReady ? (originReachable ? 'ready' : 'offline') : (failed ? 'failed' : 'preparing');
        label(status, 'pwa.' + (development ? 'development' : worker ? storageState : 'unsupported'));
        status.dataset.state = offlineReady ? 'ready' : failed ? 'error' : 'pending';
        notice.hidden = !updateNotice;
        if (updateNotice) label(notice, updateNotice);
        retry.hidden = !worker || development || !(failed || updateNotice === 'pwa.updateFailed');
        update.hidden = !registration?.waiting || Boolean(requestedUpdate);
        install.hidden = development || installedHere || standalone.matches || navigator.standalone === true;
        label(install.querySelector('span'), installPrompt ? 'pwa.install' : 'pwa.installGuide');
    }

    function ask(target, message, deadline = 5000) {
        if (!target) return Promise.resolve(false);
        return new Promise(resolve => {
            const channel = new MessageChannel();
            const finish = response => {
                clearTimeout(timeout);
                channel.port1.close();
                resolve(response);
            };
            const timeout = setTimeout(() => finish(false), deadline);
            channel.port1.onmessage = event => finish(event.data);
            try {
                target.postMessage(message, [channel.port2]);
            } catch {
                finish(false);
            }
        });
    }

    async function checkOffline() {
        const controller = worker.controller;
        if (controller) {
            const ready = await ask(controller, 'CHECK_OFFLINE');
            if (controller !== worker.controller) return;
            offlineReady = ready === true && controller.state === 'activated';
            failed = !offlineReady;
        }
        render();
    }

    async function checkConnection() {
        const probe = ++probeId;
        let available = false;
        if (navigator.onLine) {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 4000);
            try {
                const response = await fetch('./index.html', {
                    method: 'HEAD', cache: 'no-store', signal: controller.signal
                });
                available = response.ok;
            } catch {
                // A connection to the network does not imply the app's host is reachable.
            } finally {
                clearTimeout(timeout);
            }
        }
        if (probe !== probeId) return;
        originReachable = available;
        render();
    }

    function watchInstallation() {
        const installing = registration.installing;
        if (!installing) return;
        if (offlineReady) updateNotice = 'pwa.preparingUpdate';
        function changed() {
            if (installing.state === 'installed') {
                failed = false;
                updateNotice = worker.controller ? 'pwa.available' : '';
            } else if (installing.state === 'redundant' && !registration.waiting) {
                failed = !worker.controller;
                updateNotice = worker.controller ? 'pwa.updateFailed' : '';
            }
            if (installing.state === 'activated' || installing.state === 'redundant') {
                installing.removeEventListener('statechange', changed);
            }
            if (installing.state === 'activated') checkOffline();
            render();
        }
        installing.addEventListener('statechange', changed);
        render();
    }

    async function start(retrying = false) {
        try {
            if (retrying && registration && !registration.active && !registration.installing && !registration.waiting) {
                registration = null;
            }
            if (!registration) {
                registration = await worker.getRegistration()
                    || await worker.register('./service-worker.js', { updateViaCache: 'none' });
                registration.addEventListener('updatefound', watchInstallation);
                watchInstallation();
            }
            if (registration.waiting) updateNotice = 'pwa.available';
            await checkOffline();
            if (!registration.active && !registration.installing && !registration.waiting) failed = true;
            if (retrying || (!registration.installing && !registration.waiting && navigator.onLine)) {
                try {
                    await registration.update();
                } catch {
                    if (retrying) throw Error('Offline update unavailable');
                }
            }
            if (retrying && !offlineReady && !registration.installing && !registration.waiting) {
                failed = !await ask(worker.controller, 'REPAIR_OFFLINE', 60000);
                if (!failed) await checkOffline();
            }
        } catch {
            failed = !offlineReady;
            if (offlineReady) updateNotice = 'pwa.updateFailed';
        }
        render();
    }

    install.addEventListener('click', async () => {
        if (installPrompt) {
            const prompt = installPrompt;
            installPrompt = null;
            try {
                await prompt.prompt();
            } catch {
                instructions.hidden = false;
            }
            render();
        } else {
            instructions.hidden = !instructions.hidden;
        }
        install.setAttribute('aria-expanded', String(!instructions.hidden));
    });
    window.addEventListener('beforeinstallprompt', event => {
        event.preventDefault();
        installPrompt = event;
        render();
    });
    window.addEventListener('appinstalled', () => {
        installPrompt = null;
        installedHere = true;
        instructions.hidden = true;
        install.setAttribute('aria-expanded', 'false');
        render();
    });
    standalone.addEventListener?.('change', render);
    render();
    if (development || !worker) return;

    worker.addEventListener('controllerchange', () => {
        if (requestedUpdate && worker.controller === requestedUpdate) location.reload();
        else checkOffline();
    });
    worker.addEventListener('message', event => {
        if (event.data?.type !== 'OFFLINE_INSTALL_FAILED') return;
        failed = !worker.controller;
        updateNotice = worker.controller ? 'pwa.updateFailed' : '';
        render();
    });
    window.addEventListener('offline', checkConnection);
    window.addEventListener('online', () => {
        checkConnection();
        start();
    });
    retry.addEventListener('click', () => {
        failed = false;
        updateNotice = '';
        render();
        start(true);
    });
    update.addEventListener('click', async () => {
        const next = registration?.waiting;
        if (!next || requestedUpdate || !confirm(localization.t('pwa.confirm'))) return;
        requestedUpdate = next;
        render();
        const result = await ask(next, 'APPLY_UPDATE');
        if (result !== 'accepted') {
            requestedUpdate = null;
            updateNotice = result === 'other-windows' ? 'pwa.closeOthers' : 'pwa.updateFailed';
            render();
        }
    });
    checkConnection();
    start();
})();
