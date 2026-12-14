// Globale Fehleranzeige und Service-Worker-Registrierung
// Globaler Fehler-Fänger, damit kein Fehler mehr stumm verschluckt wird!
window.onerror = function(msg, url, line, col, error) {
    alert("[FAIL] KRITISCHER FEHLER:\n" + msg + "\nZeile: " + line + " Spalte: " + col);
    return false;
};
window.addEventListener("unhandledrejection", function(event) {
    alert("[FAIL] HINTERGRUND-FEHLER:\n" + (event.reason ? event.reason.stack || event.reason : event));
});

// Abgelaufene Anmeldung am Login-Proxy: Der Proxy beantwortet dann jede Anfrage mit einer
// Weiterleitung zur Anmeldeseite. Für fetch() endet das als Netzwerkfehler (fremde Origin),
// die App bliebe leer. Scheitert ein /api/-Aufruf so, prüft eine Probe ohne Weiterleitung,
// ob der Proxy umleitet, und lädt die Seite dann einmal neu: Das führt zur Anmeldung.
(() => {
    const origFetch = window.fetch.bind(window);
    const KEY = 'bootcamp_proxy_reload';
    let checking = false;
    function isApi(input) {
        try {
            const u = new URL(typeof input === 'string' ? input : input.url, location.href);
            return u.origin === location.origin && u.pathname.startsWith('/api/');
        } catch { return false; }
    }
    async function checkSession() {
        if (checking || !navigator.onLine) return;
        checking = true;
        try {
            const probe = await origFetch('/api/portal', { redirect: 'manual', cache: 'no-store' });
            if (probe.type !== 'opaqueredirect') return;
            let last = 0;
            try { last = Number(sessionStorage.getItem(KEY)) || 0; } catch {}
            if (Date.now() - last < 30000) return; // höchstens ein Neuladen je 30 s, keine Schleife
            try { sessionStorage.setItem(KEY, String(Date.now())); } catch {}
            location.reload();
        } catch { /* Server nicht erreichbar: kein Anmeldeproblem */ }
        finally { checking = false; }
    }
    window.fetch = function (input, init) {
        const p = origFetch(input, init);
        if (!isApi(input)) return p;
        return p.then(res => {
            if (res.type === 'opaqueredirect' || res.status === 401 || (res.redirected && new URL(res.url).origin !== location.origin)) checkSession();
            return res;
        }, err => { checkSession(); throw err; });
    };
    // Auch beim Laden prüfen: Liefert der Cache die App, obwohl die Anmeldung abgelaufen ist,
    // führt das Neuladen zur Anmeldeseite statt zu einer halb geladenen App.
    checkSession();
})();

// Service Worker Registrierung für PWA / Offline
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then(reg => { console.log('Service Worker registriert', reg.scope); reg.update().catch(() => {}); })
            .catch(err => console.error('Service Worker Fehler', err));
    });

    // Nach einem Update auf dem Server zeigt der erste Aufruf noch die alte Version aus dem Cache;
    // der neue Service Worker übernimmt erst im Hintergrund. Sobald er das tut: kurz nach dem Laden
    // automatisch neu laden, später (mitten im Lernen) nur einen Hinweis zeigen.
    const loadedAt = Date.now();
    const hadController = !!navigator.serviceWorker.controller;
    let swReloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || swReloading) return;   // Erstinstallation: nichts tun
        if (Date.now() - loadedAt < 15000) { swReloading = true; location.reload(); return; }
        if (typeof showToast === 'function') showToast('Neue Version installiert. Seite neu laden, um sie zu nutzen.', 'info');
    });
}

// Ersatz für frühere Inline-Handler (CSP: script-src 'self')
document.addEventListener('DOMContentLoaded', () => {
    const btnCloseLogin = document.getElementById('btn-close-login-modal');
    if (btnCloseLogin) {
        btnCloseLogin.addEventListener('click', () => {
            document.getElementById('login-modal').style.display = 'none';
        });
    }
});
