// Räume: Ansicht, Stufenwahl, Kommando-Terminal und Befunde.
// Prüfung, Reihenfolge und XP liegen vollständig auf dem Server (server/routes/rooms.js).
(function () {
    const main = document.getElementById('rooms-main');
    const box = document.getElementById('rooms-content');
    const btnOpen = document.getElementById('mode-rooms');
    if (!main || !box || !btnOpen) return;

    const OTHER_VIEWS = ['quiz-main', 'admin-main', 'admin-content-main', 'leaderboard-main'];
    const TIER_LABEL = { gold: 'GOLD', silber: 'SILBER', bronze: 'BRONZE' };
    const LEVELS = {
        leicht: { label: 'Leicht', text: 'Kommandos tippst du selbst. Bei den Befunden wählst du aus vier Antworten.' },
        mittel: { label: 'Mittel', text: 'Alles wird getippt, auch die Befunde in eigenen Worten. Tipp 1 halbiert die XP, Tipp 2 lässt ein Viertel übrig.' },
        schwer: { label: 'Schwer', text: 'Alles wird getippt. Es gibt keine Tipps, wie bei einer echten Prüfung.' }
    };
    let room = null;
    let timer = null;
    let dialog = null; // laufender Dialog-Schritt: { key, answers, log, ask }, übersteht das Neuzeichnen nach einem Tipp

    const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const timerKey = (id) => 'room_start_' + id;
    // Fortschritt geändert: Seitenleiste (nav.js) lädt ihre Raumliste neu
    const changed = () => document.dispatchEvent(new CustomEvent('bootcamp:rooms-changed'));

    async function api(path, body) {
        const res = await fetch(`${API_URL}/api/rooms${path}`, {
            method: body ? 'POST' : 'GET',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${currentToken}` },
            body: body ? JSON.stringify(body) : undefined
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Fehler ' + res.status);
        return data;
    }

    function show() {
        OTHER_VIEWS.forEach(id => { const v = document.getElementById(id); if (v) v.style.display = 'none'; });
        main.style.display = 'flex';
        document.querySelectorAll('#mode-quiz, #mode-flashcard, #mode-exam, #mode-rooms').forEach(b => b.classList.remove('active'));
        btnOpen.classList.add('active');
    }
    function hide() { stopTimer(); main.style.display = 'none'; btnOpen.classList.remove('active'); }
    function close() {
        hide();
        document.getElementById('quiz-main').style.display = 'flex';
        document.getElementById('mode-quiz').click();
    }

    // --- Raumliste ---
    // focus: Raum, dessen Reiter offen sein soll (sonst der zuletzt gewählte)
    async function openList(focus) {
        if (!currentToken) { showToast('Räume brauchen eine Anmeldung.', 'error'); window.openLogin(); return; }
        show();
        safeSet('bootcamp_last', JSON.stringify({ mode: 'rooms' }));
        stopTimer();
        box.innerHTML = '<p class="room-muted">Lade Räume ...</p>';
        try {
            const rooms = await api('');
            box.innerHTML = `<div class="room-head"><h2>Räume</h2><button class="btn-secondary room-close" title="Schließen">X</button></div>
                <p class="room-lead">Ein Raum ist ein Einsatz an einem Beispielsystem. Du tippst die Kommandos, die du auch an einem echten Host eingeben würdest, und bewertest, was du siehst. Ein eigener Rechner ist nicht nötig.</p>
                <div class="room-tabs" role="tablist">${rooms.map(r => `<button class="room-tab" role="tab" data-room="${esc(r.id)}" title="${esc(r.title)}">${esc(tabLabel(r))}${tabState(r)}</button>`).join('')}</div>
                ${rooms.map(r => `<div class="room-tile" role="tabpanel" data-room="${esc(r.id)}">
                    ${banner(r)}
                    <div class="room-tile-head"><strong>${esc(r.title)}</strong><span class="room-tag">${esc(r.difficulty)}</span><span class="room-tag">${r.timeLimitMin} Min</span>${r.badge ? `<span class="room-tag room-tag--badge tier-${esc(r.tier || 'gold')}">${esc(TIER_LABEL[r.tier] || 'BADGE')} ${esc(r.badge)}</span>` : ''}${r.level ? `<span class="room-tag room-tag--${esc(r.level)}">${esc(LEVELS[r.level].label)}</span>` : ''}${r.replay && r.solved < r.total ? '<span class="room-tag">WIEDERHOLUNG</span>' : ''}</div>
                    ${r.level ? `<p>${esc(r.summary)}</p>${bar(r.solved, r.total)}
                        <div class="room-tile-actions"><button class="mode-btn active room-start">${r.solved === r.total ? 'Bericht ansehen' : 'Weitermachen'}</button>
                        <button type="button" class="btn-secondary room-reset" title="Fortschritt löschen und Stufe neu wählen">Zurücksetzen</button></div>`
                    : `${briefing(r)}${r.replay ? '<p class="room-muted">Wiederholung: Du hast diesen Raum schon abgeschlossen. Bessere Wertung hebt dein Badge an und bringt die XP-Differenz zum Bestergebnis, ein schwächerer Durchlauf ändert nichts.</p>' : ''}${levelPick()}`}
                </div>`).join('')}`;
            box.querySelector('.room-close').onclick = close;
            const pick = (id) => {
                if (!rooms.some(r => r.id === id)) id = rooms[0] && rooms[0].id;
                box.querySelectorAll('.room-tab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.room === id)));
                box.querySelectorAll('.room-tile').forEach(t => { t.hidden = t.dataset.room !== id; });
                safeSet(TAB_KEY, id || '');
            };
            box.querySelectorAll('.room-tab').forEach(b => b.onclick = () => pick(b.dataset.room));
            pick(typeof focus === 'string' ? focus : safeGet(TAB_KEY)); // Klick-Handler reichen ein Event durch
            box.querySelectorAll('.room-tile').forEach(t => {
                const id = t.dataset.room;
                const start = t.querySelector('.room-start');
                if (start) start.onclick = () => openRoom(id);
                const reset = t.querySelector('.room-reset');
                if (reset) reset.onclick = () => resetRoom(rooms.find(r => r.id === id));
                t.querySelectorAll('.room-level-btn').forEach(b => b.onclick = async () => {
                    try { await api(`/${encodeURIComponent(id)}/level`, { level: b.dataset.level }); changed(); safeSet(timerKey(id), String(Date.now())); await openRoom(id); }
                    catch (e) { showToast(e.message, 'error'); }
                });
            });
        } catch (e) { box.innerHTML = `<p class="room-muted">${esc(e.message)}</p>`; }
    }

    // Reiter: Kurzname aus dem Titel ("BSD-Audit: Mission Funkloch" -> "BSD"), dazu Badge oder Fortschritt
    const TAB_KEY = 'bootcamp_room_tab';
    const tabLabel = (r) => String(r.title).split(/-Audit|:/)[0].trim() || r.title;
    // Striche: Bronze 1, Silber 2, Gold 3 gefüllt; begonnen = drei leere
    const PIPS = { bronze: 1, silber: 2, gold: 3 };
    function tabState(r) {
        let n, cls, tip;
        if (r.badge) { const t = PIPS[r.tier] ? r.tier : 'gold'; n = PIPS[t]; cls = 'tier-' + t; tip = `${TIER_LABEL[t]}-Badge: ${r.badge}`; }
        else if (r.level && r.total) { n = 0; cls = 'room-pips--open'; tip = `${Math.round(r.solved / r.total * 100)} % gelöst`; }
        else return '';
        return ` <span class="room-pips ${cls}" title="${esc(tip)}" aria-label="${esc(tip)}">${[1, 2, 3].map(i => `<i${i <= n ? ' class="on"' : ''}></i>`).join('')}</span>`;
    }

    function bar(solved, total) {
        const pct = total ? Math.round(solved / total * 100) : 0;
        return `<div class="room-bar"><div style="width:${pct}%"></div></div><div class="room-muted room-small">${solved} von ${total} Schritten gelöst (${pct} %)</div>`;
    }

    // --- Raum ---
    async function openRoom(id) {
        try { room = await api('/' + encodeURIComponent(id)); } catch (e) { showToast(e.message, 'error'); return; }
        show();
        safeSet('bootcamp_last', JSON.stringify({ mode: 'rooms', room: id }));
        if (room.level && !safeGet(timerKey(id)) && room.solved < room.total) safeSet(timerKey(id), String(Date.now()));
        render();
        if (room.level) startTimer(); else stopTimer();
    }

    function header() {
        const lvl = room.level ? `<span class="room-tag room-tag--${esc(room.level)}">${esc(LEVELS[room.level].label)}</span>` : '';
        return `<div class="room-head"><button class="btn-secondary room-back" title="Zur Raumliste">Räume</button><h2>${esc(room.title)}</h2>
            ${lvl}${room.replay && room.solved < room.total ? '<span class="room-tag">WIEDERHOLUNG</span>' : ''}<span id="room-timer" class="room-timer"></span><button class="btn-secondary room-close" title="Schließen">X</button></div>`;
    }

    const banner = (r) => r.banner ? `<pre class="room-banner" aria-hidden="true">${esc(r.banner.replace(/^\n/, ''))}</pre>` : '';

    function briefing(r) {
        const b = r.briefing;
        return `<div class="room-mission">
            <div class="room-mission-label">Einsatz</div>
            <div class="room-mission-scene">${b.scene.map(p => `<p>${esc(p)}</p>`).join('')}</div>
            <dl class="room-mission-facts">
                <div><dt>Ziel</dt><dd><code>${esc(r.host)}</code></dd></div>
                <div><dt>Konto</dt><dd><code>${esc(r.user)}</code> mit sudo</dd></div>
                <div><dt>Zeitfenster</dt><dd>${r.timeLimitMin} Minuten</dd></div>
            </dl>
            <h3>Auftrag</h3><p>${esc(b.mission)}</p>
            <h3>Spielregeln</h3><ul>${b.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
        </div>`;
    }

    function render() {
        if (!room.level) return openList(room.id); // Stufe wird in der Raumliste gewählt, Reiter dieses Raums
        const done = room.solved === room.total;
        box.innerHTML = `${header()}${bar(room.solved, room.total)}
            <details class="room-briefing-fold"><summary>Einsatz noch einmal lesen</summary>${briefing(room)}</details>
            ${room.tasks.map(renderTask).join('')}
            ${done ? renderFinale() + renderReport() : ''}`;
        wireHead();
        wireCurrent();
        updateTimer();
        const cur = box.querySelector('.room-current');
        if (cur) { cur.scrollIntoView({ block: 'start', behavior: 'smooth' }); const inp = cur.querySelector('input, textarea'); if (inp) inp.focus({ preventScroll: true }); }
    }

    function wireHead() {
        box.querySelector('.room-close').onclick = close;
        const reset = box.querySelector('.room-reset');
        if (reset) reset.onclick = () => resetRoom(room);
        box.querySelector('.room-back').onclick = openList;
    }

    function levelPick() {
        return `<div class="room-levels">
                <h3>Wie willst du prüfen?</h3>
                <p class="room-muted">Die Stufe gilt für den ganzen Raum und lässt sich bis zum Abschluss nicht mehr ändern. Mit der Wahl betrittst du den Raum und die Zeit läuft.</p>
                <div class="room-level-grid">${Object.entries(LEVELS).map(([k, v]) => `<button class="room-level-btn room-level-btn--${k}" data-level="${k}"><strong>${v.label}</strong><span>${v.text}</span></button>`).join('')}</div>
            </div>`;
    }

    function renderTask(t, i) {
        const num = `Aufgabe ${i + 1}`;
        if (!t.unlocked) return `<section class="room-task room-locked"><div class="room-task-title"><span>${num}</span>${esc(t.title)}<span class="room-lock">[ GESPERRT ]</span></div></section>`;
        const allSolved = t.steps.every(s => s.solved);
        return `<section class="room-task">
            <div class="room-task-title"><span>${num}</span>${esc(t.title)}${allSolved ? '<span class="room-ok">[ ERLEDIGT ]</span>' : ''}</div>
            <p class="room-intro">${esc(t.intro)}</p>
            ${t.steps.filter(s => s.solved || s.unlocked).map(renderStep).join('')}
        </section>`;
    }

    const promptLine = () => `<div class="dis-term-line">┌──(<span class="dis-term-user">${esc(room.user)}㉿${esc(room.host)}</span>)-[<span class="dis-term-path">~</span>]</div>`;
    const cmdLine = (cmd) => `<div class="dis-term-line"><span class="dis-term-hash">└─$</span> <span class="dis-term-cmd">${esc(cmd)}</span></div>`;
    const term = (inner, cls = '') => `<div class="dis-term room-term ${cls}"><div class="dis-term-head"><span class="dis-term-title">${esc(room.user)}@${esc(room.host)}: ~</span></div><div class="dis-term-body">${inner}</div></div>`;
    // XP-Anteil je Hilfe-Stufe: ohne Hilfe, Tipp 1, Tipp 2, Musterlösung
    const XP_FACTOR = [1, 0.5, 0.25, 0];
    const xpLabel = (s) => `<span class="room-xp">${Math.floor(s.xp * XP_FACTOR[Math.min(s.stage || 0, 3)])} XP</span>`;
    // Ein Hilfe-Knopf, der weiterzählt: Tipp 1, Tipp 2, Musterlösung. Auf schwer nur die Musterlösung.
    function hintBtn(s) {
        const stage = room.level === 'schwer' ? 2 : (s.stage || 0);
        if (stage >= 2) return `<button type="button" class="btn-secondary room-hint" data-act="solution" title="Löst den Schritt für 0 XP und erklärt ihn ausführlich">Musterlösung (0 XP)</button>`;
        const title = stage === 0 ? 'Tipp 1 halbiert die XP dieses Schritts' : 'Tipp 2 lässt ein Viertel der XP übrig';
        return `<button type="button" class="btn-secondary room-hint" data-act="hint" title="${title}">Tipp ${stage + 1}</button>`;
    }
    const hintText = (s) => (s.hints || []).map((h, i) => `<div class="dis-alert dis-alert--info room-hinttext"><span><span class="dis-mark dis-mark--info">TIPP ${i + 1}</span> ${esc(h)}</span></div>`).join('');
    const revealedMark = `<span class="dis-mark dis-mark--warn">MUSTERLÖSUNG</span>`;
    const deepDive = (md, open) => md ? `<details class="room-deepdive"${open ? ' open' : ''}><summary>Vertiefung</summary><div class="dis-prose dis-prose--read">${parseMarkdown(md)}</div></details>` : '';

    // Befund-Schritte zeigen die Ausgabe, auf die sie sich beziehen (ref), damit sie ohne Zurückblättern lösbar sind
    function eolOut(s) {
        const e = s.eolstat;
        if (!e) return '';
        if (e.url) return `<p class="room-eol">Nachschlagen: <a href="${esc(e.url)}" target="_blank" rel="noopener noreferrer">${esc(e.label)} in eolstat öffnen</a></p>`;
        return `<details class="room-ref" open><summary>Auszug aus eolstat: ${esc(e.label)}</summary><pre class="dis-term-out room-out">${esc(e.output)}</pre></details>`;
    }

    // Demo-Daten des eolstat-Raums: Flotte als Datei oder Adresse des Demo-Prüfservers
    function demoOut(s) {
        if (s.demo === 'flotte') {
            const href = new URL('demo/eolstat-flotte.txt', document.baseURI).href;
            return `<p class="room-eol">Demo-Daten: <a href="${esc(href)}" download="eolstat-flotte.txt">eolstat-flotte.txt herunterladen</a> (9 fiktive Hosts)</p>`;
        }
        if (s.demo === 'pruefserver') {
            const url = new URL('demo-pruefserver', document.baseURI).href;
            return `<p class="room-eol">Adresse des Demo-Prüfservers: <code>${esc(url)}</code></p>`;
        }
        return '';
    }

    // Kommandos für den eigenen Rechner oder Container, einzeln kopierbar
    function runOut(s) {
        return (s.run || []).map(r => `<div class="room-run"><div class="room-run-head"><span>${esc(r.where)}</span><button type="button" class="mode-btn room-copy">Kopieren</button></div><pre>${esc(r.cmd)}</pre></div>`).join('');
    }

    function refOut(s) {
        if (!s.ref) return '';
        const r = room.tasks.flatMap(t => t.steps || []).find(x => x.id === s.ref);
        if (!r || !r.solved || r.type === 'finding') return '';
        return `<details class="room-ref" open><summary>Ausgabe von ${esc(r.command)}</summary>${term(promptLine() + cmdLine(r.command) + `<pre class="dis-term-out room-out">${esc(r.output)}</pre>`)}</details>`;
    }

    // Dialog mit mehreren Abfragen: erst das Kommando am Prompt, danach die Fragen des Skripts
    function dialogOf(stepId) {
        const key = room.id + '/' + stepId;
        if (!dialog || dialog.key !== key) dialog = { key, answers: [], log: '', ask: '' };
        return dialog;
    }
    const cmdInput = (label, action) => `<textarea class="room-cmd" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="200" aria-label="${esc(label)}" placeholder="${esc(action)}"></textarea>`;
    const cmdPrompt = () => `<div class="room-near"></div>${promptLine()}<div class="dis-term-input"><span class="dis-term-hash">└─$</span>${cmdInput('Kommando eingeben', 'Kommando eingeben, Enter führt aus')}</div>`;
    const codePrompt = () => `<div class="room-near"></div><div class="dis-term-input room-dialog"><span>Antwort:</span>${cmdInput('Antwort aus dem Container', 'Fund oder Lösungscode, Enter prüft')}</div>`;
    const dialogBody = (d) => !d.answers.length ? cmdPrompt()
        : `${promptLine()}${cmdLine(d.answers[0])}<pre class="dis-term-out room-out">${esc(d.log)}</pre><div class="room-near"></div>
           <div class="dis-term-input room-dialog"><span>${esc(d.ask)}</span>${cmdInput(d.ask, 'Antwort, Enter sendet')}</div>`;

    function renderStep(s) {
        if (s.type !== 'finding') {
            if (s.solved) return `<div class="room-step room-step--done"><div class="room-ask room-ask--done">${s.deepDive ? revealedMark + ' ' : ''}${esc(s.prompt)}</div>${runOut(s)}
                ${term(promptLine() + cmdLine(s.command) + `<pre class="dis-term-out room-out">${esc(s.output)}</pre>`, 'room-term--ok')}${deepDive(s.deepDive)}</div>`;
            return `<form class="room-step room-current" data-step="${esc(s.id)}" data-type="${esc(s.type)}">
                <div class="room-ask">${esc(s.prompt)} ${xpLabel(s)}</div>${demoOut(s)}${eolOut(s)}${runOut(s)}
                ${term(s.type === 'dialog' ? dialogBody(dialogOf(s.id)) : s.type === 'code' ? codePrompt() : cmdPrompt(), 'room-term--input')}
                <div class="room-actions"><button type="submit" class="mode-btn active">${s.type === 'code' ? 'Prüfen' : 'Ausführen'}</button>${hintBtn(s)}</div>
                ${hintText(s)}<div class="room-feedback"></div>
            </form>`;
        }
        if (s.solved) return `<div class="room-step room-step--done"><div class="room-ask room-ask--done">${s.deepDive ? revealedMark + ' ' : ''}${esc(s.prompt)}</div>${finding(s.finding)}${deepDive(s.deepDive)}</div>`;
        const input = room.level === 'leicht'
            ? `<div class="room-choices">${s.choices.map((c, i) => `<button type="button" class="room-choice" data-i="${i}"><span class="room-choice-key">${'ABCD'[i]}</span><span>${esc(c)}</span></button>`).join('')}</div>`
            : `<textarea class="room-text" rows="4" maxlength="300" spellcheck="false" aria-label="Befund beschreiben" placeholder="Beschreibe das Problem in einem Satz. Strg+Enter prüft."></textarea>
               <div class="room-actions"><button type="submit" class="mode-btn active">Prüfen</button>${hintBtn(s)}</div>`;
        return `<form class="room-step room-current room-finding-step" data-step="${esc(s.id)}" data-type="finding">
            <div class="room-ask"><span class="room-ask-label">Befund</span>${esc(s.prompt)} ${xpLabel(s)}</div>
            ${refOut(s)}${eolOut(s)}${demoOut(s)}
            ${input}
            ${room.level === 'leicht' ? `<div class="room-actions">${hintBtn(s)}</div>` : ''}
            ${hintText(s)}<div class="room-feedback"></div>
        </form>`;
    }

    function finding(f) {
        const cls = { 'BEFUND': 'bad', 'PRÜFEN': 'warn', 'OK': 'ok' }[f.level] || 'warn';
        return `<div class="room-finding room-${cls}"><span class="room-level">[ ${esc(f.level)} ]</span><div>${parseMarkdown(f.text)}</div></div>`;
    }

    function wireCurrent() {
        box.querySelectorAll('.room-copy').forEach(b => {
            b.onclick = async () => {
                try { await navigator.clipboard.writeText(b.closest('.room-run').querySelector('pre').textContent); b.textContent = 'Kopiert'; }
                catch (e) { showToast('Kopieren nicht möglich. Bitte das Kommando markieren.', 'error'); }
            };
        });
        const form = box.querySelector('form.room-current');
        if (!form) return;
        const hb = form.querySelector('.room-hint');
        if (hb) hb.onclick = () => hb.dataset.act === 'solution' ? solution(form) : hint(form);
        form.onsubmit = (ev) => { ev.preventDefault(); const f = form.querySelector('input, textarea'); if (f) submit(form, f.value.trim()); };
        const ta = form.querySelector('textarea');
        // Kommando: Enter führt aus. Befund: Strg+Enter prüft, Enter macht eine neue Zeile.
        const isCmd = form.dataset.type !== 'finding';
        if (ta) ta.onkeydown = (ev) => { if (ev.key === 'Enter' && (isCmd ? !ev.shiftKey : (ev.ctrlKey || ev.metaKey))) { ev.preventDefault(); form.requestSubmit(); } };
        form.querySelectorAll('.room-choice').forEach(b => b.onclick = () => submit(form, Number(b.dataset.i), b));
    }

    function feedback(form, html) { form.querySelector('.room-feedback').innerHTML = html; }
    function shake(el) { el.classList.remove('room-wrong'); void el.offsetWidth; el.classList.add('room-wrong'); }

    async function submit(form, answer, choiceBtn) {
        const stepId = form.dataset.step;
        const d = form.dataset.type === 'dialog' ? dialogOf(stepId) : null;
        // Im laufenden Dialog ist Enter ohne Eingabe eine Antwort (Standardwert)
        if ((answer === '' && !d?.answers.length) || form.dataset.busy) return;
        form.dataset.busy = '1';
        try {
            const r = await api(`/${room.id}/answer`, { stepId, answer: d ? [...d.answers, answer] : answer });
            if (r.next) return nextRound(form, d, answer, r);
            if (!r.correct) return wrong(form, answer, r, choiceBtn);
            currentUser = r.user;
            try { localStorage.setItem('bootcamp_offline_user', JSON.stringify(r.user)); } catch (e) { /* ohne Speicher weiter */ }
            updateUserUI(r.user, r.user.xp);
            right(form, r);
        } catch (e) { showToast(e.message, 'error'); }
        finally { delete form.dataset.busy; }
    }

    // Antwort angenommen: Verlauf ergänzen und die nächste Frage des Skripts zeigen
    function nextRound(form, d, answer, r) {
        d.log += (d.answers.length ? `\n${d.ask} ${answer}\n` : '') + r.output;
        d.answers.push(answer);
        d.ask = r.next;
        form.querySelector('.dis-term-body').innerHTML = dialogBody(d);
        feedback(form, '');
        wireCurrent();
        form.querySelector('textarea').focus();
    }

    // Eingabe und (escapte) Terminalausgabe unter dem Eingabefeld zeigen
    function showOut(form, answer, output) {
        form.querySelector('.room-near').innerHTML = promptLine() + cmdLine(answer) + `<pre class="dis-term-out room-out">${esc(output)}</pre>`;
    }

    function wrong(form, answer, r, choiceBtn) {
        if (form.dataset.type !== 'finding') {
            const inp = form.querySelector('textarea');
            const d = form.dataset.type === 'dialog' ? dialogOf(form.dataset.step) : null;
            if (d && r.note) {
                // plausible Eingabe: Reaktion des Skripts zeigen, die Frage bleibt stehen
                if (!d.answers.length) showOut(form, answer, r.output);
                else form.querySelector('.room-near').innerHTML = `<pre class="dis-term-out room-out">${esc(`${d.ask} ${answer}\n${r.output}`)}</pre>`;
                feedback(form, `<div class="dis-alert dis-alert--warn"><span><span class="dis-mark dis-mark--warn">FAST</span> Das führt hier nicht zum Ziel.</span><span class="room-muted">${esc(r.note)}</span></div>`);
            } else if (r.denied && r.partial) {
                // Kommando läuft auch ohne root, zeigt aber nicht alles (z. B. ss ohne Prozess-Spalte)
                showOut(form, answer, r.output);
                feedback(form, `<div class="dis-alert dis-alert--warn"><span><span class="dis-mark dis-mark--warn">UNVOLLSTÄNDIG</span> Das Kommando ist gelaufen, aber die Prozess-Spalte ist leer.</span></div>`);
            } else if (r.denied) {
                // Kommando stimmt, aber ohne root-Rechte: nur die echte Fehlermeldung, Schlüsse zieht man selbst
                showOut(form, answer, r.output);
                feedback(form, `<div class="dis-alert dis-alert--fail"><span><span class="dis-mark dis-mark--fail">FEHLER</span> Das Kommando ist nicht durchgelaufen.</span></div>`);
            } else if (r.note && form.dataset.type === 'code') {
                feedback(form, `<div class="dis-alert dis-alert--warn"><span><span class="dis-mark dis-mark--warn">FAST</span> <code>${esc(answer)}</code> ist noch nicht die gesuchte Antwort.</span><span class="room-muted">${esc(r.note)}</span></div>`);
            } else if (r.output) {
                // plausibles Kommando: echte Ausgabe zeigen, aber nicht werten
                showOut(form, answer, r.output);
                feedback(form, `<div class="dis-alert dis-alert--warn"><span><span class="dis-mark dis-mark--warn">FAST</span> Das Kommando läuft, zeigt aber nicht alles, was gesucht ist.</span><span class="room-muted">${esc(r.note)}</span></div>`);
            } else {
                feedback(form, `<div class="dis-alert dis-alert--fail"><span><span class="dis-mark dis-mark--fail">FALSCH</span> ${d?.answers.length || form.dataset.type === 'code' ? 'Falsche Antwort' : 'Falsches Kommando'}: <code>${esc(answer || 'leer')}</code></span><span class="room-muted">Lies die Frage noch einmal.${room.level === 'schwer' ? '' : ' Mit „Tipp“ bekommst du einen Hinweis.'}</span></div>`);
            }
            inp.value = '';
            shake(form.querySelector('.room-term'));
            inp.focus();
            return;
        }
        if (choiceBtn) { choiceBtn.classList.add('room-choice--wrong'); choiceBtn.disabled = true; shake(choiceBtn); }
        else shake(form.querySelector('textarea'));
        feedback(form, `<div class="dis-alert dis-alert--fail"><span><span class="dis-mark dis-mark--fail">FALSCH</span> ${choiceBtn ? 'Das ist nicht das Problem.' : 'Das trifft den Kern noch nicht.'}</span><span class="room-muted">${choiceBtn ? 'Schau dir die Ausgabe oben noch einmal genau an.' : 'Nenne konkret, was vom Standard abweicht und warum das gefährlich ist.'}</span></div>`);
    }

    function right(form, r) {
        changed();
        const next = `<button type="button" class="mode-btn active room-next">Weiter</button>`;
        if (form.dataset.type !== 'finding') {
            dialog = null;
            const [shown, done] = { dialog: ['So läuft der Dialog.', 'Alle Fragen richtig beantwortet.'], code: ['So sieht es im Container aus.', 'Richtige Antwort.'] }[form.dataset.type]
                || ['So lautet das Kommando.', 'Richtiges Kommando.'];
            form.querySelector('.room-near').innerHTML = '';
            form.querySelector('.room-term .dis-term-body').innerHTML = promptLine() + cmdLine(r.command) + `<pre class="dis-term-out room-out">${esc(r.output)}</pre>`;
            const t = form.querySelector('.room-term'); t.classList.remove('room-term--input'); t.classList.add('room-term--ok');
            form.querySelector('.room-actions').remove();
            form.querySelectorAll('.room-hinttext').forEach(el => el.remove());
            const head = r.revealed ? `${revealedMark} <strong>${shown}</strong>` : `<span class="dis-mark dis-mark--ok">OK</span> <strong>${done}</strong>`;
            feedback(form, `<div class="room-correct"><div>${head} ${xpGain(r)}</div>${bonusLine(r)}<p>${esc(r.note)}</p>${deepDive(r.deepDive, true)}${next}</div>`);
        } else {
            form.querySelectorAll('.room-choice, .room-text, .room-actions, .room-hinttext').forEach(el => el.remove());
            const sol = room.level === 'leicht' && !r.revealed ? '' : `<p class="room-muted"><strong>Musterantwort:</strong> ${esc(r.solution)}</p>`;
            const head = r.revealed ? `${revealedMark} <strong>Das ist der Befund.</strong>` : `<span class="dis-mark dis-mark--ok">OK</span> <strong>Richtig erkannt.</strong>`;
            feedback(form, `<div class="room-correct"><div>${head} ${xpGain(r)}</div>${bonusLine(r)}${sol}${finding(r.finding)}${deepDive(r.deepDive, true)}${next}</div>`);
        }
        form.classList.remove('room-current');
        const btn = form.querySelector('.room-next');
        btn.onclick = () => openRoom(room.id);
        btn.focus({ preventScroll: true });
    }

    const xpGain = (r) => r.replay ? '<span class="room-muted">zählt für die Wertung</span>' : `<span class="room-xp">+${r.xp} XP</span>`;
    function bonusLine(r) {
        if (!r.finished) return '';
        if (!r.replay) return `<div><span class="dis-mark dis-mark--ok">ABGESCHLOSSEN</span> <strong>Raum geschafft.</strong> <span class="room-xp">+${r.bonus} Bonus-XP</span></div>`;
        const f = r.finished;
        const badge = f.points >= f.bestPoints ? ` Badge ${TIER_LABEL[f.bestTier]}.` : ` Bestergebnis bleibt ${f.bestPoints} Punkte (${TIER_LABEL[f.bestTier]}).`;
        const better = badge + (r.bonus ? ` <span class="room-xp">+${r.bonus} XP Verbesserung</span>` : '');
        return `<div><span class="dis-mark dis-mark--ok">WIEDERHOLT</span> <strong>${f.points} von 100 Punkten (${TIER_LABEL[f.tier]}).</strong>${better}</div>`;
    }

    // Hinweis, was zur nächsten Badge-Stufe fehlt
    function nextTier(c) {
        if (c.tier === 'gold') return 'Höchste Stufe erreicht.';
        if (c.tier === 'silber') return 'Gold ab 90 Punkten, nur auf Stufe schwer erreichbar.';
        return 'Silber ab 65 Punkten. Weniger Tipps oder eine höhere Stufe bringen mehr.';
    }

    // Abschluss: Schluss-Banner wie am Anfang, dazu das Badge mit Stufe (Bestergebnis)
    function renderFinale() {
        const c = room.completion;
        if (!c) return '';
        const date = new Date(c.completedAt.replace(' ', 'T') + 'Z').toLocaleDateString('de-DE');
        return `<section class="room-finale">
            ${banner(room.finale)}
            <div class="room-badge tier-${esc(c.tier)}">
                <div class="room-badge-seal" aria-hidden="true">[ ${TIER_LABEL[c.tier]} ]</div>
                <div class="room-badge-body">
                    <div class="room-badge-name">${esc(c.badge)}</div>
                    <div class="room-muted">${esc(room.title)} auf Stufe <span class="room-tag room-tag--${esc(c.level)}">${esc(LEVELS[c.level].label)}</span> abgeschlossen am ${esc(date)}</div>
                    <div class="room-score">${c.points} von 100 Punkten
                        <div class="room-score-bar"><span style="width:${c.points}%"></span><i style="left:65%"></i><i style="left:90%"></i></div>
                        <span class="room-muted">${nextTier(c)}</span></div>
                </div>
                <div class="room-badge-xp">${c.bestXp} XP<span>Bestwert</span></div>
            </div>
            <div class="room-replay"><button type="button" class="btn-secondary room-reset" title="Fortschritt löschen, Stufe neu wählen, mit weniger Tipps das Badge verbessern">Raum zurücksetzen und neu spielen</button></div>
        </section>`;
    }

    // Raum neu spielen. Nach einem Abschluss bleiben Badge und XP, sonst gehen auch die XP der gelösten Schritte zurück.
    async function resetRoom(r) {
        const effect = r.replay
            ? 'Badge und XP bleiben. Ein besseres Ergebnis hebt das Badge an und bringt die XP-Differenz.'
            : 'Du hast ihn noch nicht abgeschlossen, deshalb werden auch die XP der gelösten Schritte wieder abgezogen.';
        if (!confirm(`Raum „${r.title}“ zurücksetzen? Dein Fortschritt in diesem Raum wird gelöscht und du wählst die Stufe neu. ${effect}`)) return;
        try {
            const { user } = await api(`/${encodeURIComponent(r.id)}/reset`, {});
            currentUser = user;
            safeSet('bootcamp_offline_user', JSON.stringify(user));
            updateUserUI(user, user.xp);
            changed(); safeRemove(timerKey(r.id)); await openList(r.id);
        }
        catch (e) { showToast(e.message, 'error'); }
    }

    function renderReport() {
        const all = room.tasks.flatMap(t => t.steps || []);
        const order = { 'BEFUND': 0, 'PRÜFEN': 1, 'OK': 2 };
        const list = all.map(s => s.finding).filter(Boolean).sort((a, b) => order[a.level] - order[b.level]);
        const count = (l) => list.filter(f => f.level === l).length;
        return `<section class="room-report"><h3>Prüfbericht ${esc(room.host)}</h3>
            <p class="room-muted">${count('BEFUND')} ${count('BEFUND') === 1 ? 'Befund' : 'Befunde'}, ${count('PRÜFEN')} zu prüfen, ${count('OK')} in Ordnung. Sortiert nach Dringlichkeit.</p>
            ${list.map(finding).join('')}</section>`;
    }

    // Musterlösung: Schritt gilt als gelöst, gibt aber keine XP
    async function solution(form) {
        if (form.dataset.busy) return;
        if (!confirm('Musterlösung aufdecken? Der Schritt zählt dann als gelöst, bringt aber 0 XP.')) return;
        form.dataset.busy = '1';
        try {
            const r = await api(`/${room.id}/solution`, { stepId: form.dataset.step });
            currentUser = r.user;
            try { localStorage.setItem('bootcamp_offline_user', JSON.stringify(r.user)); } catch (e) { /* ohne Speicher weiter */ }
            updateUserUI(r.user, r.user.xp);
            right(form, r);
        } catch (e) { showToast(e.message, 'error'); }
        finally { delete form.dataset.busy; }
    }

    async function hint(form) {
        try {
            await api(`/${room.id}/hint`, { stepId: form.dataset.step });
            await openRoom(room.id);
            keepInput(form, box.querySelector('form.room-current'));
        } catch (e) { showToast(e.message, 'error'); }
    }

    // Ein Tipp zeichnet den Raum neu: Eingabe und schon verworfene Auswahlen aus dem alten Formular übernehmen
    function keepInput(old, now) {
        if (!now || now === old || now.dataset.step !== old.dataset.step) return;
        const from = old.querySelector('input, textarea');
        const to = now.querySelector('input, textarea');
        if (from && to) to.value = from.value;
        const wrongs = [...old.querySelectorAll('.room-choice--wrong')].map(b => b.lastElementChild.textContent);
        now.querySelectorAll('.room-choice').forEach(b => {
            if (wrongs.includes(b.lastElementChild.textContent)) { b.classList.add('room-choice--wrong'); b.disabled = true; }
        });
    }

    // --- 10-Minuten-Zugang: nur Erzählung, XP bleiben unberührt ---
    function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function safeRemove(k) { try { localStorage.removeItem(k); } catch (e) { /* egal */ } }
    function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* egal */ } }

    function updateTimer() {
        const elT = document.getElementById('room-timer');
        if (!elT || !room || !room.level) return;
        if (room.solved === room.total) { elT.textContent = 'Prüfung abgeschlossen'; elT.className = 'room-timer room-ok'; stopTimer(); return; }
        const start = Number(safeGet(timerKey(room.id))) || Date.now();
        const left = room.timeLimitMin * 60 - Math.floor((Date.now() - start) / 1000);
        if (left <= 0) { elT.textContent = 'Zugang abgelaufen'; elT.className = 'room-timer room-bad'; elT.title = 'Im Szenario ist das Konto gesperrt. Du kannst den Raum trotzdem beenden.'; return; }
        const m = Math.floor(left / 60), sec = String(left % 60).padStart(2, '0');
        elT.textContent = `Zugang ${m}:${sec}`;
        elT.className = 'room-timer' + (left < 120 ? ' room-warn' : '');
    }
    function startTimer() { stopTimer(); timer = setInterval(updateTimer, 1000); }
    function stopTimer() { if (timer) clearInterval(timer); timer = null; }

    btnOpen.addEventListener('click', openList);
    // Für die Seitenleiste ($ path > rooms) und das Wiederherstellen der letzten Position
    window.bootcampRooms = { openList, openRoom, list: () => api('') };
    // Andere Ansichten schließen den Raum
    ['mode-quiz', 'mode-flashcard', 'mode-exam', 'btn-open-leaderboard', 'btn-admin-rights', 'btn-admin-content', 'btn-admin-system'].forEach(id => {
        const b = document.getElementById(id);
        if (b) b.addEventListener('click', () => { if (main.style.display !== 'none') hide(); });
    });
})();
