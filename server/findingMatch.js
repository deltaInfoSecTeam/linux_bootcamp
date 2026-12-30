// Freitext-Befunde prüfen: jede Gruppe in keywords braucht einen Treffer, kein Eintrag aus reject darf vorkommen.
// Eigene Datei, damit tools/check-rooms.js ohne Datenbank dieselbe Prüfung nutzt.
const normText = (s) => String(s).toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .replace(/\s+/g, ' ');

function findingMatch(step, answer) {
    const text = normText(answer);
    const has = (k) => text.includes(normText(k));
    return step.keywords.every(group => group.some(has)) && !(step.reject || []).some(has);
}

module.exports = { findingMatch };
