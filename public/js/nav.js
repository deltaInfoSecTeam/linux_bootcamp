// Seitenleiste "$ path": Modus und Lektion (Modul oder Kapitel) bzw. Raum wählen,
// letzte Position in localStorage merken und beim Neuladen wiederherstellen.
// Die eigentlichen Moduswechsel laufen weiter über die (versteckten) Buttons #mode-*.
(function () {
    const LAST_KEY = 'bootcamp_last';
    const MODES = [
        { mode: 'quiz', label: '> quiz --lesson', btn: 'mode-quiz' },
        { mode: 'flashcard', label: '> learn --cards', btn: 'mode-flashcard' },
        { mode: 'exam', label: '> exam --final', btn: 'mode-exam' }
    ];
    let current = { mode: 'quiz', lesson: 'all' };
    let nav;
    let solved = new Set(); // IDs der richtig beantworteten Fragen (vom Server)
    const COUNT_MODES = ['quiz', 'flashcard']; // im Examen keine Zähler

    const $ = (id) => document.getElementById(id);
    function readLast() { try { return JSON.parse(localStorage.getItem(LAST_KEY)) || null; } catch (e) { return null; } }
    function saveLast(v) { try { localStorage.setItem(LAST_KEY, JSON.stringify(v)); } catch (e) { /* egal */ } }

    function chapterName(cat) {
        if (/^\d/.test(cat)) return cat;
        return cat.includes('::') ? cat.split('::').pop().trim() : 'Allgemeines Kapitel';
    }
    // Teil eines Moduls ("Git::Grundlagen::1. …" -> "Git::Grundlagen"), sonst null
    function partOf(cat) {
        const parts = cat.split('::');
        return parts.length > 2 ? parts.slice(0, -1).join('::') : null;
    }

    // Lektionsbaum aus den geladenen Fragen: Modul -> Kapitel
    function lessonTree() {
        const groups = new Map();
        [...new Set(QUESTIONS.map(q => q.category))].sort().forEach(cat => {
            const g = groupNameOf(cat);
            if (!groups.has(g)) groups.set(g, []);
            groups.get(g).push(cat);
        });
        return [...groups.entries()].sort((a, b) => (a[0] === 'linux.basic()' ? -1 : b[0] === 'linux.basic()' ? 1 : a[0].localeCompare(b[0])));
    }

    function categoriesOf(lesson) {
        if (lesson.startsWith('g:')) return [...new Set(QUESTIONS.map(q => q.category))].filter(c => groupNameOf(c) === lesson.slice(2));
        if (lesson.startsWith('p:')) return [...new Set(QUESTIONS.map(q => q.category))].filter(c => partOf(c) === lesson.slice(2));
        if (lesson.startsWith('c:')) return QUESTIONS.some(q => q.category === lesson.slice(2)) ? [lesson.slice(2)] : [];
        return [];
    }
    function validLesson(lesson) { return typeof lesson === 'string' && (lesson === 'all' || categoriesOf(lesson).length > 0) ? lesson : 'all'; }

    // Zähler "gelöst/gesamt" und dünner Balken für Modus, Modul, Teil und Kapitel
    function counts(lesson) {
        const cats = lesson === 'all' ? null : new Set(categoriesOf(lesson));
        let total = 0, done = 0;
        QUESTIONS.forEach(q => {
            if (cats && !cats.has(q.category)) return;
            total++;
            if (solved.has(q.id)) done++;
        });
        return { done, total };
    }
    function tagText(done, total) { return total && done >= total ? 'fertig' : done + '/' + total; }
    function bar(done, total, cls) {
        const b = document.createElement('span');
        b.className = 'train-bar' + (cls ? ' ' + cls : '');
        const i = document.createElement('i');
        i.style.width = (total ? Math.round(100 * done / total) : 0) + '%';
        b.appendChild(i);
        return b;
    }
    function tag(text, done) {
        const t = document.createElement('span');
        t.className = 'train-tag' + (done ? ' train-done' : '');
        t.textContent = text;
        return t;
    }
    // Überschrift einer Ebene: Name, Zähler rechts, Balken darunter
    function head(summary, label, done, total, cls, lesson) {
        summary.textContent = '';
        const row = document.createElement('span');
        row.className = 'train-row';
        const l = document.createElement('span');
        l.className = 'train-label' + (cls ? ' ' + cls : '');
        l.textContent = label;
        row.appendChild(l);
        if (total !== null) row.appendChild(tag(done + '/' + total, total && done >= total));
        summary.appendChild(row);
        if (total !== null) summary.appendChild(bar(done, total, cls));
        if (lesson !== undefined) summary.dataset.count = lesson;
    }
    // alle Zähler der Lektionsbäume neu berechnen (nach dem Laden oder einer richtigen Antwort)
    function updateCounts() {
        if (!nav) return;
        nav.querySelectorAll('[data-count]').forEach(n => {
            const { done, total } = counts(n.dataset.count);
            if (n.tagName === 'SUMMARY') {
                const t = n.querySelector('.train-tag'); t.textContent = done + '/' + total; t.classList.toggle('train-done', !!total && done >= total);
                n.querySelector('.train-bar > i').style.width = (total ? Math.round(100 * done / total) : 0) + '%';
            } else {
                const t = n.querySelector('.train-tag'); t.textContent = tagText(done, total); t.classList.toggle('train-done', !!total && done >= total);
            }
        });
    }
    async function loadProgress() {
        solved = new Set();
        if (currentToken) {
            try {
                const res = await fetch(`${API_URL}/api/progress`, { headers: { 'Authorization': `Bearer ${currentToken}` } });
                if (res.ok) solved = new Set((await res.json()).questions || []);
            } catch (e) { /* ohne Fortschritt weiter */ }
        }
        updateCounts();
    }
    // Aufruf aus handleRating: Frage voll richtig beantwortet
    window.reportSolved = function reportSolved(id) {
        if (!currentToken || !Number.isSafeInteger(id) || solved.has(id)) return;
        solved.add(id);
        updateCounts();
        fetch(`${API_URL}/api/progress`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${currentToken}` },
            body: JSON.stringify({ questionId: id })
        }).catch(() => { /* nächster Abruf gleicht ab */ });
    };

    function item(text, attrs, extra) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'train-item' + (extra ? ' ' + extra : '');
        b.textContent = text;
        Object.entries(attrs).forEach(([k, v]) => { b.dataset[k] = v; });
        return b;
    }
    // Kapitel mit Zähler rechts (nur Quiz und Lernkarten)
    function lessonItem(text, mode, lesson) {
        const b = item('', { mode, lesson }, 'train-sub');
        const n = document.createElement('span');
        n.className = 'train-name';
        n.textContent = text;
        b.title = text;
        b.appendChild(n);
        if (COUNT_MODES.includes(mode)) { b.appendChild(tag('')); b.dataset.count = lesson; }
        return b;
    }

    function modeBlock(def, tree) {
        const d = document.createElement('details');
        d.className = 'train-mode';
        d.setAttribute('name', 'train');
        d.dataset.mode = def.mode;
        const counted = COUNT_MODES.includes(def.mode);
        const s = document.createElement('summary');
        if (counted) head(s, def.label, 0, 0, '', 'all'); else head(s, def.label, 0, null);
        d.appendChild(s);
        const list = document.createElement('div');
        list.className = 'train-list';
        list.appendChild(item(def.mode === 'exam' ? '--all (24 Fragen)' : '--all', { mode: def.mode, lesson: 'all' }));
        tree.forEach(([group, cats]) => {
            const g = document.createElement('details');
            g.className = 'train-group';
            const gs = document.createElement('summary');
            if (counted) head(gs, group, 0, 0, '', 'g:' + group); else head(gs, group, 0, null);
            g.appendChild(gs);
            g.appendChild(item('* ganzes Modul', { mode: def.mode, lesson: 'g:' + group }, 'train-sub'));
            // Kapitel direkt im Modul, Teile (Modul::Teil::Kapitel) als eigene Unterordner
            const parts = new Map();
            cats.forEach(c => {
                const p = partOf(c);
                if (!p) { g.appendChild(lessonItem(chapterName(c), def.mode, 'c:' + c)); return; }
                if (!parts.has(p)) parts.set(p, []);
                parts.get(p).push(c);
            });
            parts.forEach((pcats, p) => {
                const pg = document.createElement('details');
                pg.className = 'train-group train-part';
                const ps = document.createElement('summary');
                const pl = p.split('::').pop().trim().toLowerCase();
                if (counted) head(ps, pl, 0, 0, '', 'p:' + p); else head(ps, pl, 0, null);
                pg.appendChild(ps);
                pg.appendChild(item('* ganzer Teil', { mode: def.mode, lesson: 'p:' + p }, 'train-sub'));
                pcats.forEach(c => pg.appendChild(lessonItem(chapterName(c), def.mode, 'c:' + c)));
                g.appendChild(pg);
            });
            list.appendChild(g);
        });
        d.appendChild(list);
        return d;
    }

    function roomsBlock() {
        const d = document.createElement('details');
        d.className = 'train-mode';
        d.setAttribute('name', 'train');
        d.dataset.mode = 'rooms';
        const s = document.createElement('summary');
        s.id = 'train-rooms-head';
        head(s, '> audit-rooms', 0, null);
        d.appendChild(s);
        const list = document.createElement('div');
        list.className = 'train-list';
        list.id = 'train-rooms';
        d.appendChild(list);
        // Aufklappen zeigt die Raumübersicht; wer schon in einem Raum ist, bleibt dort
        d.addEventListener('toggle', () => {
            if (!d.open) return;
            loadRooms();
            if (currentToken && current.mode !== 'rooms') pickRoom('');
        });
        document.addEventListener('bootcamp:rooms-changed', () => loadRooms());
        return d;
    }

    // Red Team = Angriff, Blue Team = Verteidigung: je eine eigene Gruppe mit eigener Farbe
    const TEAMS = [
        { key: 'red', label: 'red-team', title: 'Red Team: Angriff' },
        { key: 'blue', label: 'blue-team', title: 'Blue Team: Verteidigung' },
        { key: null, label: 'sonstige', title: '' }
    ];
    // abgeschlossener Raum zählt voll, sonst die gelösten Schritte
    function roomDone(r) { return r.badge ? r.total : (r.level ? r.solved : 0); }

    // Raumeintrag ohne Wiederholung: "debian facettenauge" statt "Debian-Audit: Mission Facettenauge"
    function roomItem(r) {
        const b = item('', { room: r.id }, 'train-sub');
        b.title = r.title;
        const name = document.createElement('span');
        name.className = 'train-name';
        name.textContent = r.nav + ' ';
        if (r.mission) { const m = document.createElement('span'); m.className = 'train-mission'; m.textContent = r.mission; name.appendChild(m); }
        b.appendChild(name);
        return b;
    }

    let roomsSeq = 0; // nur der jüngste Ladevorgang füllt die Liste
    async function loadRooms() {
        const seq = ++roomsSeq;
        const list = $('train-rooms');
        list.innerHTML = '';
        head($('train-rooms-head'), '> audit-rooms', 0, null);
        if (!currentToken || !window.bootcampRooms) {
            const hint = document.createElement(currentToken ? 'div' : 'button');
            hint.className = 'train-hint';
            hint.textContent = currentToken ? 'Räume nicht geladen, bitte Seite neu laden' : 'Anmeldung nötig: jetzt anmelden';
            if (!currentToken) { hint.type = 'button'; hint.addEventListener('click', () => window.openLogin()); }
            list.appendChild(hint);
            markActive();
            return;
        }
        try {
            const rooms = await window.bootcampRooms.list();
            if (seq !== roomsSeq) return;
            let allDone = 0, allTotal = 0;
            TEAMS.forEach(team => {
                const members = rooms.filter(r => (team.key ? r.team === team.key : !TEAMS.some(t => t.key && t.key === r.team)));
                if (!members.length) return;
                const done = members.reduce((a, r) => a + roomDone(r), 0);
                const total = members.reduce((a, r) => a + r.total, 0);
                allDone += done; allTotal += total;
                const g = document.createElement('details');
                g.className = 'train-group train-team' + (team.key ? ' team-' + team.key : '');
                const gs = document.createElement('summary');
                head(gs, team.label, done, total, team.key ? 'team-' + team.key : '');
                if (team.title) gs.title = team.title;
                g.appendChild(gs);
                members.forEach(r => {
                    const b = r.nav ? roomItem(r) : item(r.title, { room: r.id }, 'train-sub');
                    if (r.badge) { const t = tag('fertig', true); t.title = 'Abzeichen: ' + (r.tier || 'gold'); b.appendChild(t); }
                    else if (r.level) b.appendChild(tag(r.solved + '/' + r.total));
                    g.appendChild(b);
                });
                list.appendChild(g);
            });
            head($('train-rooms-head'), '> audit-rooms', allDone, allTotal);
        } catch (e) {
            const hint = document.createElement('div');
            hint.className = 'train-hint';
            hint.textContent = e.message;
            list.appendChild(hint);
        }
        markActive();
    }

    function markActive() {
        nav.querySelectorAll('.train-item.active').forEach(b => b.classList.remove('active'));
        let sel;
        if (current.mode === 'rooms') sel = `#train-rooms .train-item[data-room="${CSS.escape(current.room || '')}"]`;
        else sel = `.train-mode[data-mode="${current.mode}"] .train-item[data-lesson="${CSS.escape(current.lesson)}"]`;
        const b = nav.querySelector(sel);
        if (!b) return;
        b.classList.add('active');
        for (let g = b.closest('.train-group'); g; g = g.parentElement.closest('.train-group')) g.open = true;
    }

    function showQuizView() {
        ['admin-main', 'admin-content-main', 'leaderboard-main'].forEach(id => { const v = $(id); if (v) v.style.display = 'none'; });
        $('quiz-main').style.display = 'flex';
    }

    function applyLesson(lesson) {
        state.selectedCategories = lesson === 'all' ? new Set(['all']) : new Set(categoriesOf(lesson));
        el.catAll.checked = lesson === 'all';
    }

    function pick(mode, lesson) {
        current = { mode, lesson };
        applyLesson(lesson);
        showQuizView();
        if (mode === 'quiz') { $('mode-quiz').click(); updateFilteredQuestions(); }
        else if (mode === 'flashcard') $('mode-flashcard').click(); // filtert selbst neu
        else if (mode === 'exam') $('mode-exam').click();
        markActive();
    }

    async function pickRoom(room) {
        if (!window.bootcampRooms) return;
        current = { mode: 'rooms', room: room || '', lesson: current.lesson };
        if (room) await window.bootcampRooms.openRoom(room);
        else await window.bootcampRooms.openList();
        // Raum ohne gewählte Stufe fällt auf die Liste zurück: Markierung nach dem tatsächlichen Stand
        const last = readLast();
        if (last && last.mode === 'rooms') current.room = last.room || '';
        markActive();
    }

    function openMode(mode) {
        const d = nav.querySelector(`.train-mode[data-mode="${mode}"]`);
        if (d) d.open = true;
    }

    window.initNav = function initNav() {
        nav = $('train-nav');
        if (!nav) return;
        nav.innerHTML = '';
        const tree = lessonTree();
        MODES.forEach(m => nav.appendChild(modeBlock(m, tree)));
        nav.appendChild(roomsBlock());
        loadProgress();
        loadRooms();
        // nach Anmelden oder Abmelden Zähler neu holen
        document.addEventListener('bootcamp:user', () => { loadProgress(); loadRooms(); });

        nav.addEventListener('click', (e) => {
            const b = e.target.closest('.train-item');
            if (!b) return;
            if (b.dataset.room !== undefined) pickRoom(b.dataset.room);
            else pick(b.dataset.mode, b.dataset.lesson);
        });

        // Quiz und Lernkarten merken, auch wenn sie von woanders gestartet werden (z. B. Raum schließen).
        // Das Examen wird bewusst nicht gemerkt, sonst startet es beim Neuladen von vorn.
        ['quiz', 'flashcard'].forEach(mode => $('mode-' + mode).addEventListener('click', () => {
            if (current.mode !== mode) current = { mode, lesson: current.lesson || 'all' };
            saveLast({ mode, lesson: current.lesson });
            markActive();
        }));

        // Klick ins Spielfeld blendet die Seitenleiste aus (nur am breiten Bildschirm, nicht gespeichert:
        // nach dem Neuladen ist sie wieder da, der Knopf oben links holt sie zurück).
        const layout = document.querySelector('.app-layout');
        const wide = window.matchMedia('(min-width: 901px)');
        // Erst beim fertigen Klick: schon beim Drücken würde das Layout springen und der Klick den Knopf verfehlen.
        document.addEventListener('click', (e) => {
            if (!wide.matches || !layout || layout.classList.contains('sidebar-hidden')) return;
            if (e.target.closest('.app-main')) layout.classList.add('sidebar-hidden');
        }, true);

        // Letzte Position wiederherstellen
        const last = readLast();
        if (last && last.mode === 'rooms' && currentToken && window.bootcampRooms) {
            openMode('rooms');
            pickRoom(last.room || '');
            return;
        }
        const mode = last && (last.mode === 'flashcard' || last.mode === 'quiz') ? last.mode : 'quiz';
        const lesson = validLesson(last && last.lesson);
        openMode(mode);
        if (mode === 'quiz' && lesson === 'all') { current = { mode, lesson }; markActive(); }
        else pick(mode, lesson);
    };
})();
