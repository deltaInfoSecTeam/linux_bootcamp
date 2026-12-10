// portal – liefert die Adresse des Portals für den Eintrag "Zurück zum Portal".
// Leer = kein Eintrag, die App bleibt eigenständig. Erlaubt: https://…, http://localhost…, oder ein Pfad /…
const express = require('express');

const url = (process.env.PORTAL_URL || '').trim();
const isSafe = (u) => /^https:\/\/[^\s]+$/i.test(u)
    || /^http:\/\/(localhost|127\.0\.0\.1)([:/][^\s]*)?$/i.test(u)
    || /^\/(?![/\\])[^\s]*$/.test(u);
if (url && !isSafe(url)) throw new Error('PORTAL_URL muss mit https:// oder / beginnen.');

const router = express.Router();
router.get('/', (req, res) => res.json({ url: url || null }));

module.exports = router;
