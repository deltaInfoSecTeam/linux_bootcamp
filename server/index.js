const fs = require('fs');
const http = require('http');
const https = require('https');
const express = require('express');
const cors = require('cors');
const config = require('./config');
const { securityHeaders } = require('./middleware/security');
const { router: authRouter } = require('./routes/auth');
const adminRouter = require('./routes/admin');
const proxyRouter = require('./routes/proxy');
const userRouter = require('./routes/user');
const setupRouter = require('./routes/setup');
const content = require('./routes/content');
const oidcRouter = require('./routes/oidc');
const portalRouter = require('./routes/portal');
const roomsRouter = require('./routes/rooms');
const setup = require('./setup');

const app = express();
app.disable('x-powered-by');
if (config.TRUST_PROXY) {
    const n = Number(config.TRUST_PROXY);
    app.set('trust proxy', Number.isInteger(n) ? n : config.TRUST_PROXY);
}

app.use(securityHeaders());

// CORS nur, wenn ausdrücklich fremde Origins freigegeben wurden (Standard: gleiche Origin)
if (config.ALLOWED_ORIGINS.length > 0) {
    app.use('/api', cors({ origin: config.ALLOWED_ORIGINS }));
}

// Import vieler Fragen auf einmal: nur für die Admin-Content-Routen ein größeres Limit
app.use('/api/admin/content', express.json({ limit: '5mb' }));
app.use(express.json({ limit: '300kb' }));

// --- API ---
if (config.OIDC_ENABLED && config.OIDC_ONLY) { // nur Single Sign-on: lokale Anmeldung und Einrichtung abschalten
    const off = (req, res) => res.status(403).json({ error: 'Anmeldung nur per Single Sign-on' });
    app.post(['/api/register', '/api/login', '/api/reset_password', '/api/setup'], off);
}
app.use('/api/oidc', oidcRouter);
app.use('/api/setup', setupRouter); // Erst-Einrichtung, vor allen Routen mit Login-Pflicht
app.use('/api', authRouter);
app.use('/api/portal', portalRouter); // Adresse für "Zurück zum Portal", öffentlich
app.use('/api/content', content.publicRouter); // öffentlich lesbar, vor den Routen mit Login-Pflicht
app.use('/api/admin/content', content.adminRouter);
app.use('/api/admin', adminRouter);
app.use('/api', proxyRouter);
app.use('/api/rooms', roomsRouter); // geführte Räume, eigene Login-Pflicht
app.use('/api', userRouter); // enthält authenticateToken für alle übrigen /api-Routen

app.use('/api', (req, res) => res.status(404).json({ error: 'Unbekannter API-Endpunkt' }));

// --- Öffentliches CA-Zertifikat für Clients (scripts/trust-ca.sh) ---
// Nur das Zertifikat der lokalen CA, nie ein Schlüssel. Der Pfad kommt
// ausschließlich aus der Konfiguration, nicht aus der Anfrage.
app.get('/ca.crt', (req, res) => {
    if (!config.TLS_CA_PATH) return res.status(404).end();
    let pem;
    try {
        pem = fs.readFileSync(config.TLS_CA_PATH, 'utf8');
    } catch {
        return res.status(404).end();
    }
    if (!/^-----BEGIN CERTIFICATE-----/.test(pem) || /PRIVATE KEY/.test(pem)) {
        return res.status(404).end();
    }
    res.setHeader('Content-Type', 'application/x-x509-ca-cert');
    res.setHeader('Content-Disposition', 'attachment; filename="linux-bootcamp-ca.crt"');
    res.setHeader('Cache-Control', 'no-cache');
    res.send(pem);
});

// Alte Adresse des Fragen-Generators (jetzt Management → Content → Generator)
app.get('/generator.html', (req, res) => res.redirect(301, './'));

// --- Demo-Daten für den eolstat-Raum: fiktive Flotte, nur lesend, ohne Login ---
// CORS offen, weil eolstat auf einer anderen Origin (oder als Datei) läuft und
// ohne Credentials abruft; die Daten sind Beispiele ohne Bezug zu echten Systemen.
const demoFleet = require('./demo/eol-flotte');
const demoCors = (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store');
    next();
};
app.get('/demo/eolstat-flotte.txt', demoCors, (req, res) => {
    res.setHeader('Content-Disposition', 'attachment; filename="eolstat-flotte.txt"');
    res.type('text/plain').send(demoFleet.toScan());
});
app.get('/demo-pruefserver/api/targets', demoCors, (req, res) => res.json(demoFleet.targets()));
app.get('/demo-pruefserver/api/results/:host', demoCors, (req, res) => {
    const r = demoFleet.toResults(req.params.host);
    if (!r) return res.status(404).json({ error: 'Unbekanntes Ziel' });
    res.json(r);
});

// --- Frontend: ausschließlich der public/-Ordner wird ausgeliefert ---
app.use(express.static(config.PUBLIC_DIR, {
    dotfiles: 'deny',
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('sw.js') || filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
        }
    },
}));

// Fehlerbehandlung: keine Stacktraces an den Client
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Ungültiges JSON' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Anfrage zu groß' });
    console.error('Unbehandelter Fehler:', err);
    res.status(err.status || 500).json({ error: 'Interner Server Fehler' });
});

function tlsOptions() {
    if (config.TLS_CERT_PATH || config.TLS_KEY_PATH) {
        if (!config.TLS_CERT_PATH || !config.TLS_KEY_PATH) {
            throw new Error('TLS_CERT_PATH und TLS_KEY_PATH müssen beide gesetzt sein.');
        }
        return { cert: fs.readFileSync(config.TLS_CERT_PATH), key: fs.readFileSync(config.TLS_KEY_PATH) };
    }
    if (config.TLS_PFX_PATH) {
        return { pfx: fs.readFileSync(config.TLS_PFX_PATH), passphrase: config.TLS_PFX_PASSPHRASE };
    }
    return null;
}

function start() {
    const tls = tlsOptions();
    setup.init();
    const server = tls ? https.createServer(tls, app) : http.createServer(app);
    server.listen(config.PORT, config.HOST, () => {
        const proto = tls ? 'https' : 'http';
        console.log(`Linux Bootcamp läuft auf ${proto}://${config.HOST}:${config.PORT}`);
        console.log(`Datenverzeichnis: ${config.DATA_DIR}`);
    });
    return server;
}

if (require.main === module) start();

module.exports = { app, start };
