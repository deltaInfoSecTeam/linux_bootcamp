#!/usr/bin/env node
// check-login – prüft, wohin eine abgelaufene Anmeldung im Browser führt
//
// Lädt public/js/auth.js mit nachgebautem Browser und spielt die Fälle durch: abgelaufenes Token,
// Schleifenschutz, bewusstes Abmelden, Server nicht erreichbar, Anmeldung ohne Single Sign-on.
//
// Aufruf:
//   node tools/check-login.js
//
// Optionen:
//   -h, --help     diese Hilfe
//
// Beispiele:
//   node tools/check-login.js     Exitcode 1, sobald ein Fall anders läuft als erwartet
const fs = require('fs');
const path = require('path');
const vm = require('vm');

if (['-h', '--help'].includes(process.argv[2])) {
    const lines = fs.readFileSync(__filename, 'utf8').split('\n').slice(1);
    console.log(lines.slice(0, lines.findIndex(l => !l.startsWith('//'))).map(l => l.replace(/^\/\/ ?/, '')).join('\n'));
    process.exit(0);
}

const SOURCE = fs.readFileSync(path.join(__dirname, '../public/js/auth.js'), 'utf8');
const SSO = { enabled: true, only: true, autoLogin: true };

function storage(init = {}) {
    const m = new Map(Object.entries(init));
    return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
}

// Ein Seitenaufruf; store und session bleiben wie im Browser über mehrere Aufrufe erhalten
async function open({ store, session, user, sync = 401, sso = SSO, hash = '' }) {
    const elements = {};
    const element = () => {
        const on = {};
        return { style: {}, classList: { add() {}, remove() {} }, addEventListener: (t, f) => { on[t] = f; }, click: () => on.click({ preventDefault() {} }) };
    };
    const ready = [];
    const answer = (status, body) => ({ ok: status < 400, status, json: async () => body });
    const page = { target: null, toasts: [] };
    const context = {
        console: { ...console, warn() {} }, URLSearchParams,
        Event: class { constructor(type) { this.type = type; } },
        localStorage: store, sessionStorage: session,
        location: { origin: '', pathname: '/', search: '', hash, set href(v) { page.target = v; } },
        history: { replaceState() {} },
        showToast: t => page.toasts.push(t),
        alert: t => page.toasts.push(t),
        document: {
            body: element(),
            getElementById: id => (elements[id] ||= element()),
            querySelectorAll: () => [],
            addEventListener: (t, f) => { if (t === 'DOMContentLoaded') ready.push(f); },
            dispatchEvent() {},
        },
        fetch: async url => {
            if (url === '/api/oidc/config') return answer(200, sso);
            if (url === '/api/oidc/exchange') return answer(200, { token: 'neu' });
            if (url === '/api/setup') return answer(200, { needed: false });
            if (url === '/api/sync') return answer(sync, { error: 'x' });
            if (url === '/api/user') {
                if (user === 'offline') throw new TypeError('offline');
                return answer(user, { username: 'johndoe', xp: 0 });
            }
            throw new Error(`unerwarteter Aufruf ${url}`);
        },
    };
    context.window = context;
    vm.runInNewContext(SOURCE, context);
    ready.forEach(f => f());
    await new Promise(r => setTimeout(r, 20));
    return Object.assign(page, { context, elements });
}

let failed = 0;
function check(name, ok) {
    if (!ok) failed++;
    console.log(`[ ${ok ? 'OK' : 'FAIL'} ] ${name}`);
}
const expired = () => ({ store: storage({ bootcamp_token: 'alt' }), session: storage() });
const LOGIN = '/api/oidc/login';

(async () => {
    let s = expired();
    let p = await open({ ...s, user: 401 });
    check('abgelaufene Anmeldung führt direkt zum Anbieter', p.target === LOGIN && s.store.getItem('bootcamp_token') === null);

    p = await open({ ...s, user: 401, hash: '#sso=code' });
    check('auch das neue Token abgelehnt: keine Schleife', p.target === null);

    s = expired();
    await open({ ...s, user: 401 });
    p = await open({ ...s, user: 200, hash: '#sso=code' });
    check('Rückkehr vom Anbieter meldet an', p.target === null && s.store.getItem('bootcamp_token') === 'neu');
    p = await open({ ...s, user: 401 });
    check('nächster Ablauf leitet wieder weiter', p.target === LOGIN);

    s = expired();
    p = await open({ ...s, user: 200 });
    p.elements['btn-logout'].click();
    p = await open({ ...s, user: 401 });
    check('nach bewusstem Abmelden keine Weiterleitung', p.target === null);
    p.elements['btn-open-exams'].click();
    check('Examen ohne Anmeldung führt zum Anbieter', p.target === LOGIN);

    for (const user of ['offline', 502]) {
        s = expired();
        p = await open({ ...s, user });
        check(`Server nicht erreichbar (${user}): Anmeldung bleibt`, p.target === null && s.store.getItem('bootcamp_token') === 'alt');
    }

    s = expired();
    p = await open({ ...s, user: 403 });
    check('abgelehntes Konto (403) wird nicht weitergeleitet', p.target === null);

    s = expired();
    p = await open({ ...s, user: 200 });
    await p.context.syncBackendXp(1, 1, 1, 1, 0, null);
    check('Ablauf mitten im Lernen öffnet den Dialog, ohne die Seite zu verlassen',
        p.target === null && p.elements['login-modal'].style.display === 'flex' && s.store.getItem('bootcamp_token') === null);

    s = expired();
    p = await open({ ...s, user: 401, sso: { enabled: false, only: false, autoLogin: false } });
    check('ohne Single Sign-on keine Weiterleitung', p.target === null);
    p.context.openLogin();
    check('ohne Single Sign-on öffnet sich der Dialog', p.target === null && p.elements['login-modal'].style.display === 'flex');

    process.exit(failed ? 1 : 0);
})();
