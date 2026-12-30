#!/usr/bin/env node
// check-rooms – prüft in allen Räumen, ob Freitext-Befunde richtig gewertet werden
//
// Die richtige Auswahl muss auch als Freitext gelten, jede falsche Auswahl muss abgelehnt werden.
//
// Aufruf:
//   node tools/check-rooms.js
//
// Optionen:
//   -h, --help     diese Hilfe
//
// Beispiele:
//   node tools/check-rooms.js     Exitcode 1, sobald ein Befund falsch gewertet wird
const fs = require('fs');
const path = require('path');
const { findingMatch } = require('../server/findingMatch');

if (['-h', '--help'].includes(process.argv[2])) {
    const lines = fs.readFileSync(__filename, 'utf8').split('\n').slice(1);
    console.log(lines.slice(0, lines.findIndex(l => !l.startsWith('//'))).map(l => l.replace(/^\/\/ ?/, '')).join('\n'));
    process.exit(0);
}

const dir = path.join(__dirname, '..', 'server', 'rooms');
let checked = 0;
let failed = 0;
for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) {
    const room = require(path.join(dir, file));
    for (const step of room.tasks.flatMap(t => t.steps).filter(s => s.type === 'finding')) {
        step.choices.forEach((choice, i) => {
            checked++;
            const expected = i === step.correct;
            if (findingMatch(step, choice) === expected) return;
            failed++;
            console.log(`FAIL ${room.id}/${step.id}: ${expected ? 'richtige Antwort abgelehnt' : 'falsche Antwort angenommen'}: ${choice}`);
        });
    }
}
console.log(`${checked} Antworten geprüft, ${failed} Fehler`);
process.exit(failed ? 1 : 0);
