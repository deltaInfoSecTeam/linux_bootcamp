// Geführte Räume: Schritte streng der Reihe nach, Prüfung und XP nur auf dem Server.
// Gesuchte Kommandos, richtige Auswahl und Stichwörter verlassen den Server nie.
// Stufen: leicht = Befunde per Auswahl, mittel = Befunde eintippen, schwer = eintippen ohne Tipps.
const fs = require('fs');
const path = require('path');
const express = require('express');
const db = require('../db');
const { EOLSTAT_URL } = require('../config');
const { findingMatch } = require('../findingMatch');
const { authenticateToken } = require('../middleware/auth');

// Räume liegen als server/rooms/<id>.js und werden beim Start alphabetisch geladen
const ROOM_DIR = path.join(__dirname, '..', 'rooms');
const ROOMS = fs.existsSync(ROOM_DIR)
    ? fs.readdirSync(ROOM_DIR).filter(f => f.endsWith('.js')).sort().map(f => require(path.join(ROOM_DIR, f)))
    : [];
const byId = new Map(ROOMS.map(r => [r.id, r]));
const LEVELS = ['leicht', 'mittel', 'schwer'];

const router = express.Router();
router.use(authenticateToken);

// Bremse gegen Durchprobieren: 30 Versuche pro Minute und Nutzer
const attempts = new Map();
function tooManyAttempts(userId) {
    const now = Date.now();
    const list = (attempts.get(userId) || []).filter(t => now - t < 60000);
    list.push(now);
    attempts.set(userId, list);
    return list.length > 30;
}

// Kommando: Leerraum vereinheitlichen, führendes sudo (auch mehrfach) ist optional
const normCmd = (s) => String(s).trim().replace(/\s+/g, ' ').replace(/^(sudo )+/i, '');

const allSteps = (room) => room.tasks.flatMap(t => t.steps);

function roomState(room, userId) {
    const prog = new Map(db.getRoomProgress(userId, room.id).map(r => [r.question_id, r]));
    const steps = allSteps(room);
    const solvedCount = steps.filter(s => prog.get(s.id)?.solved_at).length;
    const nextId = (steps.find(s => !prog.get(s.id)?.solved_at) || {}).id || null;
    return { prog, steps, solvedCount, nextId };
}

// Bonus für einen vollständig gelösten Raum, nach gewählter Stufe
const BONUS_XP = { leicht: 100, mittel: 200, schwer: 300 };

// Wertung 0-100: Anteil der Schritt-XP (Tipps und Musterlösungen kosten) mal Faktor der Stufe.
// Gold gibt es damit nur auf Stufe schwer.
const LEVEL_FACTOR = { leicht: 0.7, mittel: 0.85, schwer: 1 };
const TIERS = [['gold', 90], ['silber', 65], ['bronze', 0]];
const tierOf = (points) => TIERS.find(([, min]) => points >= min)[0];
function score(room, level, earned) {
    const max = allSteps(room).reduce((sum, st) => sum + st.xp, 0);
    const points = Math.round(100 * (max ? earned / max : 0) * LEVEL_FACTOR[level]);
    return { points, tier: tierOf(points), totalXp: earned + BONUS_XP[level] };
}

// Wertet einen vollständig gelösten Raum: erster Abschluss mit Bonus, Wiederholung mit Verbesserung
function completion(room, userId, level, s) {
    if (!level || s.solvedCount < s.steps.length) return { done: null, bonus: 0 };
    const run = score(room, level, db.getRoomEarned(userId, room.id));
    const bonus = db.completeRoom(userId, room.id, level, BONUS_XP[level], run.points, run.tier, run.totalXp);
    const c = db.getRoomCompletion(userId, room.id);
    return {
        done: { badge: room.finale.badge, tier: c.tier, points: c.points, level: c.level, bonusXp: c.bonus_xp, bestXp: c.best_xp, completedAt: c.completed_at,
            run: { points: run.points, tier: run.tier, level } },
        bonus,
    };
}

// Eingaben im Dialog: anders als normCmd bleibt ein führendes sudo stehen
const clean = (s) => s.trim().replace(/\s+/g, ' ');

// Terminalinhalt eines gelösten Schritts. Beim Dialog entsteht er aus den Runden, Verlauf und Lösung sind so immer gleich.
function terminal(step) {
    if (step.type !== 'dialog') return { command: step.display, output: step.output, note: step.note };
    const [start, ...rest] = step.rounds;
    return { command: start.show, output: [start.out, ...rest.map(r => `${r.ask} ${r.show}\n${r.out}`)].join('\n'), note: step.note };
}

function publicStep(step, p, unlocked, level) {
    const stage = p?.hint_used || 0;
    const out = { id: step.id, type: step.type, prompt: step.prompt, xp: step.xp, ref: step.ref || null, unlocked, solved: !!p?.solved_at, stage };
    if (!p?.solved_at) out.hints = [step.hint, step.hint2].slice(0, Math.min(stage, 2));
    if (p?.solved_at && stage >= 3) out.deepDive = step.deepDive;
    if (step.type === 'finding' && unlocked && level === 'leicht') out.choices = step.choices;
    // Nachschlagen in eolstat: Link, wenn eolstat konfiguriert ist, sonst der feste Auszug
    if (step.eolstat && unlocked) out.eolstat = EOLSTAT_URL
        ? { url: EOLSTAT_URL + '/' + step.eolstat.path, label: step.eolstat.label }
        : { label: step.eolstat.label, output: step.eolstat.excerpt };
    if (step.demo && unlocked) out.demo = step.demo; // Demo-Daten: 'flotte' oder 'pruefserver'
    if (step.run && unlocked) out.run = step.run; // Kommandos zum Kopieren für den eigenen Rechner
    if (p?.solved_at) {
        if (step.type !== 'finding') Object.assign(out, terminal(step));
        else Object.assign(out, { finding: step.finding, solution: step.choices[step.correct] });
    }
    return out;
}

// Abschlüsse von vor den Badge-Stufen einmalig aus dem gespeicherten Fortschritt nachberechnen
for (const c of db.listUnscoredCompletions()) {
    const room = byId.get(c.room_id);
    if (!room || !LEVEL_FACTOR[c.level]) continue;
    const earned = db.getRoomEarned(c.user_id, c.room_id);
    const { points, tier } = score(room, c.level, earned);
    db.setCompletionScore(c.user_id, c.room_id, points, tier, earned + c.bonus_xp);
}

router.get('/', (req, res) => {
    res.json(ROOMS.map(r => {
        const s = roomState(r, req.user.id);
        const done = db.getRoomCompletion(req.user.id, r.id);
        return { badge: done ? r.finale.badge : null, tier: done?.tier || null, replay: !!done, id: r.id, title: r.title, summary: r.summary, banner: r.banner, briefing: r.briefing, host: r.host, user: r.user, group: r.group || 'sonstige', team: r.team || null, nav: r.nav || null, mission: r.mission || null, difficulty: r.difficulty, timeLimitMin: r.timeLimitMin, total: s.steps.length, solved: s.solvedCount, level: db.getRoomLevel(req.user.id, r.id) };
    }));
});

router.get('/:id', (req, res) => {
    const room = byId.get(req.params.id);
    if (!room) return res.status(404).json({ error: 'Raum nicht gefunden' });
    const level = db.getRoomLevel(req.user.id, room.id);
    const s = roomState(room, req.user.id);
    let open = !!level; // ohne Stufe ist noch nichts freigeschaltet
    const tasks = room.tasks.map(t => {
        const taskUnlocked = open;
        const steps = t.steps.map(step => {
            const unlocked = open;
            if (step.id === s.nextId) open = false;
            return publicStep(step, s.prog.get(step.id), unlocked, level);
        });
        // gesperrte Aufgaben zeigen nur ihren Titel
        return taskUnlocked ? { id: t.id, title: t.title, intro: t.intro, unlocked: true, steps } : { id: t.id, title: t.title, unlocked: false };
    });
    const { done } = completion(room, req.user.id, level, s);
    const replay = !!db.getRoomCompletion(req.user.id, room.id);
    res.json({ completion: done, replay, finale: done ? room.finale : null, id: room.id, title: room.title, summary: room.summary, banner: room.banner, briefing: room.briefing, host: room.host, user: room.user, timeLimitMin: room.timeLimitMin, level, total: s.steps.length, solved: s.solvedCount, tasks });
});

router.post('/:id/level', (req, res) => {
    const room = byId.get(req.params.id);
    if (!room) return res.status(404).json({ error: 'Raum nicht gefunden' });
    const level = req.body?.level;
    if (!LEVELS.includes(level)) return res.status(400).json({ error: 'Unbekannte Stufe' });
    if (!db.setRoomLevel(req.user.id, room.id, level)) return res.status(409).json({ error: 'Stufe ist bereits gewählt' });
    res.json({ level });
});

// Raum zurücksetzen und neu spielen, begonnen oder abgeschlossen (Stufe neu wählbar)
router.post('/:id/reset', (req, res) => {
    const room = byId.get(req.params.id);
    if (!room) return res.status(404).json({ error: 'Raum nicht gefunden' });
    if (!db.getRoomLevel(req.user.id, room.id)) return res.status(409).json({ error: 'Der Raum ist noch nicht begonnen' });
    db.resetRoom(req.user.id, room.id);
    const user = db.getUserById(req.user.id);
    user.rank = db.getUserRank(user.id);
    delete user.token_version;
    res.json({ reset: true, user });
});

function findOpenStep(req, res) {
    const room = byId.get(req.params.id);
    if (!room) { res.status(404).json({ error: 'Raum nicht gefunden' }); return null; }
    const level = db.getRoomLevel(req.user.id, room.id);
    if (!level) { res.status(409).json({ error: 'Erst eine Stufe wählen' }); return null; }
    const s = roomState(room, req.user.id);
    const step = s.steps.find(x => x.id === req.body?.stepId);
    if (!step) { res.status(400).json({ error: 'Unbekannter Schritt' }); return null; }
    if (s.prog.get(step.id)?.solved_at) { res.status(409).json({ error: 'Schritt bereits gelöst' }); return null; }
    if (step.id !== s.nextId) { res.status(403).json({ error: 'Erst den vorherigen Schritt lösen' }); return null; }
    return { room, step, level, stage: s.prog.get(step.id)?.hint_used || 0 };
}

function solve(req, room, step) {
    // Wiederholung eines abgeschlossenen Raums: Schritt-XP nur für die Wertung, Statistik bleibt
    const replay = !!db.getRoomCompletion(req.user.id, room.id);
    const xp = db.solveRoomQuestion(req.user.id, room.id, step.id, step.xp, !replay);
    const { done, bonus } = completion(room, req.user.id, db.getRoomLevel(req.user.id, room.id), roomState(room, req.user.id));
    const user = db.getUserById(req.user.id);
    user.rank = db.getUserRank(user.id);
    delete user.token_version;
    return { correct: true, xp, bonus, replay, finished: done ? { ...done.run, bestTier: done.tier, bestPoints: done.points } : null, user };
}

router.post('/:id/answer', (req, res) => {
    if (tooManyAttempts(req.user.id)) return res.status(429).json({ error: 'Zu viele Versuche. Kurz warten.' });
    const found = findOpenStep(req, res);
    if (!found) return;
    const { room, step, level } = found;
    const answer = req.body?.answer;

    if (step.type === 'cmd') {
        if (typeof answer !== 'string' || !answer.trim() || answer.length > 200) return res.status(400).json({ error: 'Ungültige Eingabe' });
        const cmd = normCmd(answer);
        if (!step.commands.some(re => re.test(cmd))) {
            const near = (step.near || []).find(n => n.match.test(cmd));
            return res.json(near ? { correct: false, output: near.output, note: near.note } : { correct: false });
        }
        // Kommando stimmt, braucht aber root-Rechte: hat normCmd kein Präfix entfernt, kommt nur die echte Fehlermeldung
        if (step.root && cmd === answer.trim().replace(/\s+/g, ' ')) return res.json({ correct: false, output: step.root, denied: true, partial: !!step.rootPartial });
        return res.json({ ...solve(req, room, step), ...terminal(step) });
    }

    // Dialog: answer enthält alle Eingaben bis zur aktuellen Runde. Der Server merkt sich nichts und prüft jedes Mal alle.
    if (step.type === 'dialog') {
        if (!Array.isArray(answer) || !answer.length || answer.length > step.rounds.length
            || answer.some(a => typeof a !== 'string' || a.length > 200) || !answer[0].trim()) return res.status(400).json({ error: 'Ungültige Eingabe' });
        const wrong = answer.findIndex((a, i) => !step.rounds[i].accept.some(re => re.test(clean(a))));
        if (wrong !== -1) {
            const near = (step.rounds[wrong].near || []).find(n => n.match.test(clean(answer[wrong])));
            return res.json(near ? { correct: false, output: near.output, note: near.note } : { correct: false });
        }
        if (answer.length < step.rounds.length) return res.json({ correct: false, output: step.rounds[answer.length - 1].out, next: step.rounds[answer.length].ask });
        return res.json({ ...solve(req, room, step), ...terminal(step) });
    }

    // Live-Raum: Der Lernende arbeitet im eigenen Container und trägt ein, was er dort findet
    if (step.type === 'code') {
        if (typeof answer !== 'string' || !answer.trim() || answer.length > 200) return res.status(400).json({ error: 'Ungültige Eingabe' });
        const text = clean(answer).toLowerCase();
        if (step.answers.includes(text)) return res.json({ ...solve(req, room, step), ...terminal(step) });
        const near = (step.near || []).find(n => n.match.test(text));
        return res.json(near ? { correct: false, output: near.output, note: near.note } : { correct: false });
    }

    let ok;
    if (level === 'leicht') {
        const idx = Number(answer);
        if (!Number.isInteger(idx) || idx < 0 || idx >= step.choices.length) return res.status(400).json({ error: 'Ungültige Auswahl' });
        ok = idx === step.correct;
    } else {
        if (typeof answer !== 'string' || !answer.trim() || answer.length > 300) return res.status(400).json({ error: 'Ungültige Eingabe' });
        ok = findingMatch(step, answer);
    }
    if (!ok) return res.json({ correct: false });
    res.json({ ...solve(req, room, step), finding: step.finding, solution: step.choices[step.correct] });
});

// Tipp 1, dann Tipp 2; auf Stufe schwer gibt es keine Tipps
router.post('/:id/hint', (req, res) => {
    const found = findOpenStep(req, res);
    if (!found) return;
    const { room, step, level, stage } = found;
    if (level === 'schwer') return res.status(403).json({ error: 'Auf Stufe schwer gibt es keine Tipps' });
    if (stage >= 2) return res.status(409).json({ error: 'Alle Tipps sind schon aufgedeckt' });
    db.markRoomHint(req.user.id, room.id, step.id, stage + 1);
    res.json({ hint: stage === 0 ? step.hint : step.hint2 });
});

// Musterlösung: löst den Schritt für 0 XP und zeigt den Deep Dive.
// Auf leicht und mittel erst nach beiden Tipps, auf schwer jederzeit.
router.post('/:id/solution', (req, res) => {
    const found = findOpenStep(req, res);
    if (!found) return;
    const { room, step, level, stage } = found;
    if (level !== 'schwer' && stage < 2) return res.status(403).json({ error: 'Erst beide Tipps ansehen' });
    db.markRoomHint(req.user.id, room.id, step.id, 3);
    const extra = step.type !== 'finding'
        ? terminal(step)
        : { finding: step.finding, solution: step.choices[step.correct] };
    res.json({ ...solve(req, room, step), ...extra, revealed: true, deepDive: step.deepDive });
});

module.exports = router;
