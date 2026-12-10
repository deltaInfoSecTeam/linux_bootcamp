// portal – Eintrag "Zurück zum Portal" als erster Punkt der Seitenleiste (CD-Regelwerk: Management bleibt letzter Abschnitt).
//
// Einbindung, oben in der .app-sidebar:
//   <div data-slot="portal" hidden></div>
//   <script src="js/portal.js" defer></script>
// Die Adresse kommt vom Server (/api/portal, aus PORTAL_URL). Ohne Adresse bleibt der Slot leer.
(() => {
    'use strict';
    const api = window.location.origin;

    const ARROW = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';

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
            a.className = 'portal-link';
            a.href = url;
            a.innerHTML = ARROW + '<span>Zurück zum Portal</span>';
            slot.textContent = '';
            slot.appendChild(a);
            slot.hidden = false;
        });
    }
    init();
})();
