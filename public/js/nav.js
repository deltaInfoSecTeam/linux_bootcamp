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

    function item(text, attrs, extra) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'train-item' + (extra ? ' ' + extra : '');
        b.textContent = text;
        Object.entries(attrs).forEach(([k, v]) => { b.dataset[k] = v; });
        return b;
    }

    function modeBlock(def, tree) {
        const d = document.createElement('details');
        d.className = 'train-mode';
        d.setAttribute('name', 'train');
        d.dataset.mode = def.mode;
        const s = document.createElement('summary');
        s.textContent = def.label;
        d.appendChild(s);
        const list = document.createElement('div');
        list.className = 'train-list';
        list.appendChild(item(def.mode === 'exam' ? '--all (24 Fragen)' : '--all', { mode: def.mode, lesson: 'all' }));
        tree.forEach(([group, cats]) => {
            const g = document.createElement('details');
            g.className = 'train-group';
            const gs = document.createElement('summary');
            gs.textContent = group;
            g.appendChild(gs);
            g.appendChild(item('* ganzes Modul', { mode: def.mode, lesson: 'g:' + group }, 'train-sub'));
            // Kapitel direkt im Modul, Teile (Modul::Teil::Kapitel) als eigene Unterordner
            const parts = new Map();
            cats.forEach(c => {
                const p = partOf(c);
                if (!p) { g.appendChild(item(chapterName(c), { mode: def.mode, lesson: 'c:' + c }, 'train-sub')); return; }
                if (!parts.has(p)) parts.set(p, []);
                parts.get(p).push(c);
            });
            parts.forEach((pcats, p) => {
                const pg = document.createElement('details');
                pg.className = 'train-group train-part';
                const ps = document.createElement('summary');
                ps.textContent = p.split('::').pop().trim().toLowerCase();
                pg.appendChild(ps);
                pg.appendChild(item('* ganzer Teil', { mode: def.mode, lesson: 'p:' + p }, 'train-sub'));
                pcats.forEach(c => pg.appendChild(item(chapterName(c), { mode: def.mode, lesson: 'c:' + c }, 'train-sub')));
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
        s.textContent = '> audit-rooms';
        d.appendChild(s);
        const list = document.createElement('div');
        list.className = 'train-list';
        list.id = 'train-rooms';
        d.appendChild(list);
        d.addEventListener('toggle', () => { if (d.open) loadRooms(); });
        document.addEventListener('bootcamp:rooms-changed', () => { if (d.open) loadRooms(); });
        return d;
    }

    // Team-Kennzeichen: Fadenkreuz = Red Team (Angriff), Schild = Blue Team (Verteidigung).
    // Pfade aus Tabler Icons (MIT), eingebettet, weil JetBrains Mono diese Zeichen nicht hat.
    const TEAM_ICON = {
        red: { label: 'Red Team', path: 'M4 8v-2a2 2 0 0 1 2 -2h2M4 16v2a2 2 0 0 0 2 2h2M16 4h2a2 2 0 0 1 2 2v2M16 20h2a2 2 0 0 0 2 -2v-2M9 12h6M12 9v6' },
        blue: { label: 'Blue Team', path: 'M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3' }
    };

    // Raumeintrag ohne Wiederholung: "debian facettenauge" statt "Debian-Audit: Mission Facettenauge"
    function roomItem(r) {
        const b = item('', { room: r.id }, 'train-sub');
        const team = TEAM_ICON[r.team];
        b.title = r.title + (team ? ' (' + team.label + ')' : '');
        if (team) {
            b.insertAdjacentHTML('beforeend', `<svg class="team-mark team-${r.team}" viewBox="0 0 24 24" aria-hidden="true"><path d="${team.path}"/></svg>`);
        }
        const name = document.createElement('span');
        name.className = 'train-name';
        name.textContent = r.nav + ' ';
        if (r.mission) { const m = document.createElement('span'); m.className = 'train-mission'; m.textContent = r.mission; name.appendChild(m); }
        b.appendChild(name);
        return b;
    }

    async function loadRooms() {
        const list = $('train-rooms');
        list.innerHTML = '';
        const ls = item('ls (Übersicht)', { room: '' });
        list.appendChild(ls);
        if (!currentToken || !window.bootcampRooms) {
            const hint = document.createElement('div');
            hint.className = 'train-hint';
            hint.textContent = 'Anmeldung nötig';
            list.appendChild(hint);
            markActive();
            return;
        }
        try {
            const rooms = await window.bootcampRooms.list();
            // Räume als Baum je Gruppe (container/, os/ …) wie die Kapitelauswahl
            const groups = new Map();
            rooms.forEach(r => {
                const g = r.group || 'sonstige';
                if (!groups.has(g)) groups.set(g, []);
                groups.get(g).push(r);
            });
            const order = ['container', 'os'];
            const rank = g => (order.includes(g) ? order.indexOf(g) : order.length);
            [...groups.entries()].sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].localeCompare(b[0])).forEach(([group, members]) => {
                const g = document.createElement('details');
                g.className = 'train-group';
                const gs = document.createElement('summary');
                gs.textContent = group; // Schrägstrich setzt das CSS beim Aufklappen (wie ls -F)
                g.appendChild(gs);
                members.forEach(r => {
                    let tag = '';
                    if (r.badge) tag = (r.tier || 'gold').toUpperCase();
                    if (r.level && r.solved < r.total) tag = r.solved + '/' + r.total;
                    const b = r.nav ? roomItem(r) : item(r.title, { room: r.id }, 'train-sub');
                    if (tag) { const t = document.createElement('span'); t.className = 'train-tag'; t.textContent = tag; b.appendChild(t); }
                    g.appendChild(b);
                });
                list.appendChild(g);
            });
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
        document.addEventListener('pointerdown', (e) => {
            if (!wide.matches || !layout || layout.classList.contains('sidebar-hidden')) return;
            if (e.target.closest('.app-main')) layout.classList.add('sidebar-hidden');
        });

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
