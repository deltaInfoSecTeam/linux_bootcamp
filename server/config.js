// Zentrale Konfiguration. Alles kommt aus Umgebungsvariablen (.env / docker-compose).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT_DIR = path.join(__dirname, '..');
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT_DIR, 'data'));
fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });

/**
 * Liest ein Secret aus der Umgebung oder aus einer Datei im Datenverzeichnis.
 * Gibt es beides nicht, wird ein zufälliges Secret erzeugt und mit 0600 gespeichert.
 * Es gibt bewusst KEIN fest eingebautes Fallback-Secret.
 */
function loadSecret(envName, fileName) {
    const fromEnv = process.env[envName];
    if (fromEnv) {
        if (fromEnv.length < 32) {
            throw new Error(`${envName} muss mindestens 32 Zeichen lang sein.`);
        }
        return fromEnv;
    }
    const file = path.join(DATA_DIR, fileName);
    if (fs.existsSync(file)) {
        const value = fs.readFileSync(file, 'utf8').trim();
        if (value.length >= 32) return value;
    }
    const generated = crypto.randomBytes(48).toString('hex');
    fs.writeFileSync(file, generated, { mode: 0o600 });
    return generated;
}

function parseOrigin(url) {
    if (!url) return null;
    try {
        return new URL(url).origin;
    } catch {
        throw new Error(`Ungültige URL in Konfiguration: ${url}`);
    }
}

const config = {
    ROOT_DIR,
    DATA_DIR,
    PUBLIC_DIR: path.join(ROOT_DIR, 'public'),
    DB_PATH: path.join(DATA_DIR, 'bootcamp.db'),

    HOST: process.env.HOST || '0.0.0.0',
    PORT: Number(process.env.PORT) || 8000,
    NODE_ENV: process.env.NODE_ENV || 'development',

    JWT_SECRET: loadSecret('JWT_SECRET', '.jwt_secret'),
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
    // Schlüssel zum Verschlüsseln der gespeicherten LLM-API-Keys
    ENCRYPTION_SECRET: loadSecret('ENCRYPTION_SECRET', '.encryption_secret'),

    // Hinter Reverse Proxy (nginx/Traefik/Caddy) auf z.B. "1" setzen, damit req.ip stimmt
    TRUST_PROXY: process.env.TRUST_PROXY || false,

    // Optional: Anmeldung per OpenID Connect (z.B. Keycloak). Aktiv, wenn Issuer, Client-ID und Redirect-URI gesetzt sind.
    OIDC_ISSUER: (process.env.OIDC_ISSUER || '').replace(/\/+$/, ''),
    OIDC_CLIENT_ID: process.env.OIDC_CLIENT_ID || '',
    // Leer = öffentlicher Client (nur PKCE)
    OIDC_CLIENT_SECRET: process.env.OIDC_CLIENT_SECRET || '',
    OIDC_REDIRECT_URI: process.env.OIDC_REDIRECT_URI || '',
    OIDC_SCOPES: process.env.OIDC_SCOPES || 'openid profile email',
    // Mitglieder dieser Gruppe (Claim "groups") werden Admin; leer = Admin-Rechte nicht über OIDC steuern
    OIDC_ADMIN_GROUP: process.env.OIDC_ADMIN_GROUP || '',
    // 1 = beim Öffnen still anmelden, wenn beim Anbieter schon eine Sitzung besteht
    OIDC_AUTO_LOGIN: process.env.OIDC_AUTO_LOGIN === '1',
    // 1 = lokale Anmeldung und Registrierung abschalten
    OIDC_ONLY: process.env.OIDC_ONLY === '1',

    // Vom App-Launcher gesetzt: Updates laufen dann nur über den Launcher, der eigene Update-Agent bleibt aus
    LAUNCHER_MANAGED: process.env.LAUNCHER_MANAGED === '1',
    LAUNCHER_URL: /^https:\/\/[a-z0-9.-]+\/?$/i.test(process.env.LAUNCHER_URL || '') ? process.env.LAUNCHER_URL : '',

    // Optional: Adresse von eolstat. Räume verlinken dann dorthin, sonst zeigen sie einen festen Auszug
    EOLSTAT_URL: /^https:\/\/[a-z0-9.-]+(:\d+)?\/?$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/?$/i.test(process.env.EOLSTAT_URL || '') ? process.env.EOLSTAT_URL.replace(/\/+$/, '') : '',

    // Kommagetrennte Liste fremder Origins, die die API nutzen dürfen (Standard: keine)
    ALLOWED_ORIGINS: (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean),

    // Ollama-Server, den der Proxy erreichen darf, z.B. http://host.docker.internal:11434
    OLLAMA_ORIGIN: parseOrigin(process.env.OLLAMA_URL),

    // Optional: HTTPS direkt in Node. Entweder Zertifikat + Schlüssel als PEM
    // (so richtet es "scripts/install.sh --tls" ein) oder eine PFX-Datei.
    TLS_CERT_PATH: process.env.TLS_CERT_PATH || '',
    TLS_KEY_PATH: process.env.TLS_KEY_PATH || '',
    // Öffentliches CA-Zertifikat, wird unter /ca.crt zum Import auf Clients angeboten
    TLS_CA_PATH: process.env.TLS_CA_PATH || '',
    TLS_PFX_PATH: process.env.TLS_PFX_PATH || '',
    TLS_PFX_PASSPHRASE: process.env.TLS_PFX_PASSPHRASE || '',
};

config.OIDC_ENABLED = !!(config.OIDC_ISSUER && config.OIDC_CLIENT_ID && config.OIDC_REDIRECT_URI);
for (const [name, url] of [['OIDC_ISSUER', config.OIDC_ISSUER], ['OIDC_REDIRECT_URI', config.OIDC_REDIRECT_URI]]) {
    if (url && !/^https:\/\//i.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1)[:/]/i.test(url)) {
        throw new Error(`${name} muss mit https:// beginnen.`);
    }
}

module.exports = config;
