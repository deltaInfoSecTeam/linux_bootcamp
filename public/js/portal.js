// portal – Eintrag "Zurück zum Portal" als erster Punkt der Seitenleiste (CD-Regelwerk: Management bleibt letzter Abschnitt).
//
// Einbindung, oben in der .app-sidebar:
//   <div data-slot="portal" hidden></div>
//   <script src="js/portal.js" defer></script>
// Die Adresse kommt vom Server (/api/portal, aus PORTAL_URL). Ohne Adresse bleibt der Slot leer.
// Aussehen kommt aus dem CD: .dis-back (ab v1.11.0, RULES.md 1.12), kein eigenes CSS oder SVG.
(() => {
    'use strict';
    const api = window.location.origin;

    async function init() {
        const slots = document.querySelectorAll('[data-slot="portal"]');
        if (!slots.length) return;
        let url = null;
        try {
            const res = await fetch(api + '/api/portal');
            if (res.ok) url = (await res.json()).url;
        } catch { return; } // offline: kein Eintrag
        if (!url) return;
        slots.forEach(slot => {
            if (!slot.closest('.app-sidebar, .dis-sidebar')) {
                console.warn('portal: Slot gehört in die .app-sidebar');
                return;
            }
            const a = document.createElement('a');
            a.className = 'dis-back';
            a.href = url;
            a.textContent = 'Zurück zum Portal';
            slot.textContent = '';
            slot.appendChild(a);
            slot.hidden = false;
        });
    }
    init();
})();
