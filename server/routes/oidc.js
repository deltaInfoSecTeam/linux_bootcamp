// Anmeldung per OpenID Connect (Authorization Code Flow mit PKCE), z.B. gegen Keycloak.
// Nach erfolgreichem Login gibt es das normale Bootcamp-Token; der Rest der App merkt keinen Unterschied.
const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcrypt');
const config = require('../config');
const db = require('../db');
const { signToken } = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/rateLimit');

const router = express.Router();
const COOKIE = 'bc_oidc';
const STATE_TTL = 600; // Sekunden für den Weg zum Anbieter und zurück
const CODE_TTL = 60 * 1000; // Einmal-Code für die Übergabe an die Seite
const BCRYPT_ROUNDS = 12;
const HTTP_TIMEOUT = 8000;

const limiter = createRateLimiter({ windowMs: 60 * 1000, max: 20, message: 'Zu viele Anmeldeversuche. Bitte warte eine Minute.' });
const KEY = crypto.createHmac('sha256', config.JWT_SECRET).update('oidc-state').digest();
const SECURE = config.OIDC_REDIRECT_URI.startsWith('https:');
const handoff = new Map(); // Einmal-Code -> { token, exp }

const b64 = (n) => crypto.randomBytes(n).toString('base64url');
const mac = (data) => crypto.createHmac('sha256', KEY).update(data).digest();

function seal(obj) {
    const data = Buffer.from(JSON.stringify(obj)).toString('base64url');
    return `${data}.${mac(data).toString('base64url')}`;
}

function unseal(value) {
    const [data, sig] = String(value || '').split('.');
    if (!data || !sig) return null;
    const got = Buffer.from(sig, 'base64url');
    const want = mac(data);
    if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return null;
    try {
        const obj = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
        return obj.exp > Date.now() ? obj : null;
    } catch {
        return null;
    }
}

function readCookie(req, name) {
    for (const part of String(req.headers.cookie || '').split(';')) {
        const i = part.indexOf('=');
        if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
    }
    return null;
}

function setStateCookie(res, value, maxAge) {
    res.append('Set-Cookie', `${COOKIE}=${value}; Path=/api/oidc; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${SECURE ? '; Secure' : ''}`);
}

let discovery = null;
let discoveredAt = 0;
async function getDiscovery() {
    if (discovery && Date.now() - discoveredAt < 3600 * 1000) return discovery;
    const res = await fetch(`${config.OIDC_ISSUER}/.well-known/openid-configuration`, { signal: AbortSignal.timeout(HTTP_TIMEOUT) });
    if (!res.ok) throw new Error(`Discovery HTTP ${res.status}`);
    const d = await res.json();
    if (d.issuer !== config.OIDC_ISSUER) throw new Error('Issuer der Discovery passt nicht zu OIDC_ISSUER');
    for (const key of ['authorization_endpoint', 'token_endpoint']) {
        if (!/^https:\/\//i.test(d[key] || '') && !/^http:\/\/(localhost|127\.0\.0\.1)[:/]/i.test(d[key] || '')) {
            throw new Error(`${key} fehlt oder ist kein https`);
        }
    }
    discovery = d;
    discoveredAt = Date.now();
    return d;
}

// Das ID-Token kommt direkt vom Token-Endpunkt über TLS, daher genügt die Prüfung der Claims
// (OpenID Connect Core 3.1.3.7, Punkt 6).
function checkIdToken(idToken, d, nonce) {
    const parts = String(idToken || '').split('.');
    if (parts.length !== 3) throw new Error('kein ID-Token');
    const c = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    const aud = Array.isArray(c.aud) ? c.aud : [c.aud];
    if (c.iss !== d.issuer) throw new Error('iss');
    if (!aud.includes(config.OIDC_CLIENT_ID)) throw new Error('aud');
    if (aud.length > 1 && c.azp !== config.OIDC_CLIENT_ID) throw new Error('azp');
    if (!(c.exp * 1000 > Date.now() - 60 * 1000)) throw new Error('exp');
    if (c.nonce !== nonce) throw new Error('nonce');
    if (typeof c.sub !== 'string' || !c.sub) throw new Error('sub');
    return c;
}

async function fetchUserinfo(d, accessToken, sub) {
    if (!d.userinfo_endpoint || !accessToken) return {};
    const res = await fetch(d.userinfo_endpoint, {
        headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(HTTP_TIMEOUT),
    });
    if (!res.ok) return {};
    const info = await res.json();
    return info.sub === sub ? info : {};
}

// Freien Benutzernamen aus dem Namen beim Anbieter ableiten (Regeln wie bei der Registrierung)
function pickUsername(wanted) {
    let base = String(wanted || '').replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 21);
    if (base.length < 3) base = `user${base}`.slice(0, 21);
    if (!db.usernameExists(base)) return base;
    for (let i = 2; i < 100; i++) {
        const name = `${base.slice(0, 21)}-${i}`;
        if (!db.usernameExists(name)) return name;
    }
    return `user-${b64(6)}`.slice(0, 24);
}

const groupsOf = (claims) => (Array.isArray(claims.groups) ? claims.groups : []).map(g => String(g).replace(/^\//, ''));

router.get('/config', (req, res) => {
    res.json({ enabled: config.OIDC_ENABLED, autoLogin: config.OIDC_ENABLED && config.OIDC_AUTO_LOGIN, only: config.OIDC_ENABLED && config.OIDC_ONLY });
});

router.use((req, res, next) => (config.OIDC_ENABLED ? next() : res.status(404).json({ error: 'OIDC ist nicht eingerichtet' })));

router.get('/login', limiter, async (req, res) => {
    try {
        const d = await getDiscovery();
        const state = b64(16);
        const nonce = b64(16);
        const verifier = b64(32);
        setStateCookie(res, seal({ state, nonce, verifier, exp: Date.now() + STATE_TTL * 1000 }), STATE_TTL);
        const url = new URL(d.authorization_endpoint);
        const params = {
            response_type: 'code',
            client_id: config.OIDC_CLIENT_ID,
            redirect_uri: config.OIDC_REDIRECT_URI,
            scope: config.OIDC_SCOPES,
            state,
            nonce,
            code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url'),
            code_challenge_method: 'S256',
        };
        if (req.query.silent === '1') params.prompt = 'none';
        for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
        res.redirect(302, url.href);
    } catch (err) {
        console.error('OIDC-Login:', err.message);
        res.redirect(302, '/#sso_error=unavailable');
    }
});

router.get('/callback', limiter, async (req, res) => {
    const fail = (code) => res.redirect(302, `/#sso_error=${code}`);
    const saved = unseal(readCookie(req, COOKIE));
    setStateCookie(res, '', 0);
    if (!saved || typeof req.query.state !== 'string' || req.query.state !== saved.state) return fail('state');
    if (req.query.error) return fail(String(req.query.error).replace(/[^a-z_]/g, '').slice(0, 40) || 'error');
    if (typeof req.query.code !== 'string' || !req.query.code) return fail('code');

    try {
        const d = await getDiscovery();
        const body = new URLSearchParams({
            grant_type: 'authorization_code',
            code: req.query.code,
            redirect_uri: config.OIDC_REDIRECT_URI,
            code_verifier: saved.verifier,
        });
        const headers = { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' };
        if (config.OIDC_CLIENT_SECRET) {
            const id = encodeURIComponent(config.OIDC_CLIENT_ID);
            const secret = encodeURIComponent(config.OIDC_CLIENT_SECRET);
            headers.Authorization = `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`;
        } else {
            body.set('client_id', config.OIDC_CLIENT_ID);
        }
        const tr = await fetch(d.token_endpoint, { method: 'POST', headers, body, signal: AbortSignal.timeout(HTTP_TIMEOUT) });
        if (!tr.ok) throw new Error(`Token HTTP ${tr.status}`);
        const tokens = await tr.json();

        let claims = checkIdToken(tokens.id_token, d, saved.nonce);
        if (!claims.preferred_username || (config.OIDC_ADMIN_GROUP && !Array.isArray(claims.groups))) {
            claims = { ...(await fetchUserinfo(d, tokens.access_token, claims.sub)), ...claims };
        }

        let userId = db.getUserIdByOidcSub(claims.sub);
        if (!userId) {
            const hash = await bcrypt.hash(b64(32), BCRYPT_ROUNDS); // lokales Passwort, das niemand kennt
            const name = pickUsername(claims.preferred_username || String(claims.email || '').split('@')[0]);
            userId = db.createUser(name, hash).id;
            db.setOidcSub(userId, claims.sub);
        }

        let user = db.getUserById(userId);
        if (user.is_banned) return fail('banned');
        if (config.OIDC_ADMIN_GROUP) {
            const admin = groupsOf(claims).includes(config.OIDC_ADMIN_GROUP);
            if ((user.is_admin === 1) !== admin) {
                db.toggleAdmin(userId, admin);
                user = db.getUserById(userId);
            }
        }

        const code = b64(24);
        handoff.set(code, { token: signToken(user), exp: Date.now() + CODE_TTL });
        res.redirect(302, `/#sso=${code}`);
    } catch (err) {
        console.error('OIDC-Callback:', err.message);
        fail('failed');
    }
});

// Die Seite tauscht den Einmal-Code gegen das Token; so landet das Token nie in URL oder Verlauf
router.post('/exchange', limiter, (req, res) => {
    const now = Date.now();
    for (const [k, v] of handoff) if (v.exp < now) handoff.delete(k);
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    const entry = handoff.get(code);
    handoff.delete(code);
    if (!entry) return res.status(400).json({ error: 'Anmeldung abgelaufen. Bitte erneut anmelden.' });
    res.json({ token: entry.token });
});

module.exports = router;
