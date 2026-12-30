const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const { DB_PATH, ROOT_DIR } = require('./config');
const {
    generateRecoveryCode, hashRecoveryCode, verifyRecoveryCode, isHashedRecoveryCode, encrypt, decrypt,
} = require('./crypto');

// Einmalige Migration: alte DB aus dem Projektwurzelverzeichnis übernehmen
const legacyDb = path.join(ROOT_DIR, 'bootcamp.db');
if (!fs.existsSync(DB_PATH) && fs.existsSync(legacyDb) && fs.statSync(legacyDb).size > 0) {
    fs.copyFileSync(legacyDb, DB_PATH);
    console.log(`Alte Datenbank nach ${DB_PATH} übernommen. ${legacyDb} kann gelöscht werden.`);
}

const db = new Database(DB_PATH);
fs.chmodSync(DB_PATH, 0o600);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    xp INTEGER DEFAULT 0,
    streak INTEGER DEFAULT 0,
    answered_total INTEGER DEFAULT 0,
    correct_total INTEGER DEFAULT 0,
    time_played_total INTEGER DEFAULT 0,
    last_played TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    llm_config TEXT,
    recovery_code TEXT,
    is_banned INTEGER DEFAULT 0,
    is_admin INTEGER DEFAULT 0,
    token_version INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS exams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    date_played DATETIME DEFAULT CURRENT_TIMESTAMP,
    grade INTEGER NOT NULL,
    score INTEGER NOT NULL,
    max_score INTEGER NOT NULL,
    exam_data TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
`);

// Zentral gepflegte Inhalte (Management / Content): eigene Fragen für alle Lernenden und
// ausgeblendete Module/Kapitel des eingebauten Katalogs. Die Frage selbst liegt als JSON in "data".
db.exec(`
  CREATE TABLE IF NOT EXISTS content_questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    module TEXT NOT NULL,
    data TEXT NOT NULL,
    created_by TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE INDEX IF NOT EXISTS idx_content_questions_category ON content_questions(category);
  CREATE INDEX IF NOT EXISTS idx_content_questions_module ON content_questions(module);
  CREATE TABLE IF NOT EXISTS content_hidden (
    kind TEXT NOT NULL CHECK (kind IN ('module', 'chapter')),
    key TEXT NOT NULL,
    created_by TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (kind, key)
  );
`);

// XP-Anteil je Hilfe-Stufe: ohne Hilfe, Tipp 1, Tipp 2, Musterlösung
const ROOM_XP_FACTOR = [1, 0.5, 0.25, 0];

// Quiz-Fortschritt: richtig beantwortete Fragen je Nutzer (für die Zähler in der Seitenleiste)
db.exec(`
  CREATE TABLE IF NOT EXISTS quiz_progress (
    user_id INTEGER NOT NULL,
    question_id INTEGER NOT NULL,
    solved_at DATETIME NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, question_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// Geführte Räume: gelöste Aufgaben je Nutzer. Inhalte und Lösungen liegen in server/rooms/.
db.exec(`
  CREATE TABLE IF NOT EXISTS room_progress (
    user_id INTEGER NOT NULL,
    room_id TEXT NOT NULL,
    question_id TEXT NOT NULL,
    hint_used INTEGER NOT NULL DEFAULT 0,
    solved_at DATETIME,
    xp_awarded INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, room_id, question_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS room_level (
    user_id INTEGER NOT NULL,
    room_id TEXT NOT NULL,
    level TEXT NOT NULL,
    PRIMARY KEY (user_id, room_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS room_completion (
    user_id INTEGER NOT NULL,
    room_id TEXT NOT NULL,
    level TEXT NOT NULL,
    bonus_xp INTEGER NOT NULL,
    completed_at DATETIME NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, room_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

// Spalten für ältere Datenbanken nachrüsten
// Bestergebnis je Raum: Punkte 0-100, Badge-Stufe, beste Gesamt-XP (Schritte + Bonus)
const completionColumns = db.prepare('PRAGMA table_info(room_completion)').all().map(c => c.name);
for (const [col, def] of [['points', 'INTEGER'], ['tier', 'TEXT'], ['best_xp', 'INTEGER']]) {
    if (!completionColumns.includes(col)) db.exec(`ALTER TABLE room_completion ADD COLUMN ${col} ${def}`);
}
const userColumns = db.prepare('PRAGMA table_info(users)').all().map(c => c.name);
for (const [col, def] of [['is_admin', 'INTEGER DEFAULT 0'], ['token_version', 'INTEGER DEFAULT 0'], ['oidc_sub', 'TEXT']]) {
    if (!userColumns.includes(col)) db.exec(`ALTER TABLE users ADD COLUMN ${col} ${def}`);
}

db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_oidc_sub ON users(oidc_sub) WHERE oidc_sub IS NOT NULL');

// Altbestand: Klartext-Recovery-Codes hashen und LLM-Konfigurationen verschlüsseln
db.transaction(() => {
    const rows = db.prepare('SELECT id, recovery_code, llm_config FROM users').all();
    const setCode = db.prepare('UPDATE users SET recovery_code = ? WHERE id = ?');
    const setCfg = db.prepare('UPDATE users SET llm_config = ? WHERE id = ?');
    for (const r of rows) {
        if (r.recovery_code && !isHashedRecoveryCode(r.recovery_code)) setCode.run(hashRecoveryCode(r.recovery_code), r.id);
        if (r.llm_config && !String(r.llm_config).startsWith('enc:')) setCfg.run(encrypt(r.llm_config), r.id);
    }
})();

// Nur diese Felder verlassen jemals den Server (nie password_hash / recovery_code)
const PUBLIC_USER_FIELDS = 'id, username, xp, streak, answered_total, correct_total, time_played_total, last_played, llm_config, is_banned, is_admin, token_version';

function withDecryptedConfig(user) {
    if (user) user.llm_config = decrypt(user.llm_config);
    return user;
}

module.exports = {
    getQuizProgress: (userId) =>
        db.prepare('SELECT question_id FROM quiz_progress WHERE user_id = ?').all(userId).map(r => r.question_id),
    countQuizProgress: (userId) =>
        db.prepare('SELECT COUNT(*) AS n FROM quiz_progress WHERE user_id = ?').get(userId).n,
    addQuizProgress: (userId, questionId) =>
        db.prepare('INSERT OR IGNORE INTO quiz_progress (user_id, question_id) VALUES (?, ?)').run(userId, questionId).changes === 1,
    // Enthält password_hash – nur für Login/Reset verwenden, nie direkt ausliefern
    getAuthUserByUsername: (username) =>
        db.prepare('SELECT * FROM users WHERE username = ?').get(username),

    getUserById: (id) =>
        withDecryptedConfig(db.prepare(`SELECT ${PUBLIC_USER_FIELDS} FROM users WHERE id = ?`).get(id)),

    getUserByUsername: (username) =>
        withDecryptedConfig(db.prepare(`SELECT ${PUBLIC_USER_FIELDS} FROM users WHERE username = ?`).get(username)),

    createUser: (username, passwordHash, { isAdmin = false } = {}) => {
        const code = generateRecoveryCode();
        const info = db.prepare(
            'INSERT INTO users (username, password_hash, recovery_code, is_admin) VALUES (?, ?, ?, ?)'
        ).run(username, passwordHash, hashRecoveryCode(code), isAdmin ? 1 : 0);
        return { id: Number(info.lastInsertRowid), recovery_code: code };
    },

    getUserIdByOidcSub: (sub) => db.prepare('SELECT id FROM users WHERE oidc_sub = ?').get(sub)?.id,
    setOidcSub: (userId, sub) => db.prepare('UPDATE users SET oidc_sub = ? WHERE id = ?').run(sub, userId),
    usernameExists: (username) => !!db.prepare('SELECT 1 FROM users WHERE username = ? COLLATE NOCASE').get(username),

    verifyRecoveryCode: (user, code) => verifyRecoveryCode(code, user.recovery_code),

    hasAdmin: () => !!db.prepare('SELECT 1 FROM users WHERE is_admin = 1 LIMIT 1').get(),

    // Notfall-Reset (CLI): neues Passwort und neuer Recovery-Code, alle Sitzungen ungültig
    resetCredentials: (userId, passwordHash) => {
        const code = generateRecoveryCode();
        db.prepare(
            'UPDATE users SET password_hash = ?, recovery_code = ?, token_version = token_version + 1 WHERE id = ?'
        ).run(passwordHash, hashRecoveryCode(code), userId);
        return code;
    },

    // Neues Passwort setzen und alle bestehenden Sitzungen (JWTs) ungültig machen
    updatePassword: (userId, newHash) => {
        db.prepare('UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?').run(newHash, userId);
    },

    getAllUsers: () =>
        db.prepare('SELECT id, username, xp, streak, answered_total, is_banned, is_admin, created_at FROM users').all(),

    getLeaderboard: (limit = 50) =>
        db.prepare('SELECT username, xp, streak, is_admin FROM users WHERE is_banned = 0 ORDER BY xp DESC LIMIT ?').all(limit),

    toggleAdmin: (userId, isAdmin) => {
        return db.prepare('UPDATE users SET is_admin = ?, token_version = token_version + 1 WHERE id = ?').run(isAdmin ? 1 : 0, userId).changes;
    },

    toggleBan: (userId, isBanned) => {
        return db.prepare('UPDATE users SET is_banned = ?, token_version = token_version + 1 WHERE id = ?').run(isBanned ? 1 : 0, userId).changes;
    },

    updateLlmConfig: (userId, configStr) => {
        db.prepare('UPDATE users SET llm_config = ? WHERE id = ?').run(encrypt(configStr), userId);
    },

    updateStats: (userId, xpAdd, newStreak, answeredAdd, correctAdd, timePlayedAdd, newLastPlayed) => {
        db.prepare(`
            UPDATE users
            SET xp = xp + ?,
                streak = ?,
                answered_total = answered_total + ?,
                correct_total = correct_total + ?,
                time_played_total = time_played_total + ?,
                last_played = ?
            WHERE id = ?
        `).run(xpAdd, newStreak, answeredAdd, correctAdd, timePlayedAdd, newLastPlayed, userId);
        return module.exports.getUserById(userId);
    },

    saveExam: (userId, grade, score, maxScore, examData) => {
        db.prepare(
            "INSERT INTO exams (user_id, date_played, grade, score, max_score, exam_data) VALUES (?, datetime('now'), ?, ?, ?, ?)"
        ).run(userId, grade, score, maxScore, JSON.stringify(examData));
    },

    getAllExamsAdmin: () =>
        db.prepare('SELECT e.id, e.user_id, e.date_played, e.grade, e.score, e.max_score, u.username FROM exams e JOIN users u ON e.user_id = u.id ORDER BY e.id DESC').all(),

    getUserExams: (userId) =>
        db.prepare('SELECT id, date_played, grade, score, max_score FROM exams WHERE user_id = ? ORDER BY id ASC').all(userId),

    getExamDetailsAdmin: (examId) =>
        db.prepare('SELECT exam_data FROM exams WHERE id = ?').get(examId),

    getExamDetails: (userId, examId) =>
        db.prepare('SELECT exam_data FROM exams WHERE id = ? AND user_id = ?').get(examId, userId),

    getUserRank: (userId) => {
        const user = db.prepare('SELECT xp FROM users WHERE id = ?').get(userId);
        if (!user) return null;
        return db.prepare('SELECT COUNT(*) + 1 AS rank FROM users WHERE xp > ?').get(user.xp).rank;
    },

    // --- Geführte Räume ---
    getRoomProgress: (userId, roomId) =>
        db.prepare('SELECT question_id, hint_used, solved_at FROM room_progress WHERE user_id = ? AND room_id = ?').all(userId, roomId),

    // Stufe je Raum: leicht = Auswahl, mittel/schwer = eintippen; fest ab der ersten Wahl
    getRoomLevel: (userId, roomId) =>
        db.prepare('SELECT level FROM room_level WHERE user_id = ? AND room_id = ?').get(userId, roomId)?.level || null,

    setRoomLevel: (userId, roomId, level) =>
        db.prepare('INSERT OR IGNORE INTO room_level (user_id, room_id, level) VALUES (?, ?, ?)').run(userId, roomId, level).changes === 1,

    // Hilfe-Stufe je Schritt: 1 = Tipp 1, 2 = Tipp 2, 3 = Musterlösung; steigt nur, sinkt nie
    markRoomHint: (userId, roomId, questionId, stage) =>
        db.prepare(`INSERT INTO room_progress (user_id, room_id, question_id, hint_used) VALUES (?, ?, ?, ?)
                    ON CONFLICT (user_id, room_id, question_id) DO UPDATE SET hint_used = MAX(hint_used, excluded.hint_used)`).run(userId, roomId, questionId, stage),

    // Löst eine Aufgabe genau einmal und schreibt die XP gut (eine Transaktion, kein doppeltes Gutschreiben)
    // count = false bei einer Wiederholung: XP zählen nur für die Wertung, Konto und Statistik bleiben
    solveRoomQuestion: db.transaction((userId, roomId, questionId, fullXp, count = true) => {
        const row = db.prepare('SELECT hint_used, solved_at FROM room_progress WHERE user_id = ? AND room_id = ? AND question_id = ?')
            .get(userId, roomId, questionId);
        if (row?.solved_at) return 0;
        const stage = row?.hint_used || 0;
        const xp = Math.floor(fullXp * ROOM_XP_FACTOR[Math.min(stage, 3)]);
        db.prepare(`INSERT INTO room_progress (user_id, room_id, question_id, solved_at, xp_awarded) VALUES (?, ?, ?, datetime('now'), ?)
                    ON CONFLICT (user_id, room_id, question_id) DO UPDATE SET solved_at = excluded.solved_at, xp_awarded = excluded.xp_awarded`)
            .run(userId, roomId, questionId, xp);
        // aufgedeckte Musterlösung zählt als beantwortet, nicht als richtig
        if (count) db.prepare('UPDATE users SET xp = xp + ?, answered_total = answered_total + 1, correct_total = correct_total + ? WHERE id = ?').run(xp, stage >= 3 ? 0 : 1, userId);
        return count ? xp : 0;
    }),

    // Raum abgeschlossen. Erster Abschluss: Bonus-XP. Wiederholung: nur die Differenz zum
    // bisherigen Bestwert, Badge-Stufe und Punkte werden nur besser. Mehrfacher Aufruf ändert nichts.
    completeRoom: db.transaction((userId, roomId, level, bonusXp, points, tier, totalXp) => {
        const row = db.prepare('SELECT points, best_xp FROM room_completion WHERE user_id = ? AND room_id = ?').get(userId, roomId);
        if (!row) {
            db.prepare('INSERT INTO room_completion (user_id, room_id, level, bonus_xp, points, tier, best_xp) VALUES (?, ?, ?, ?, ?, ?, ?)')
                .run(userId, roomId, level, bonusXp, points, tier, totalXp);
            db.prepare('UPDATE users SET xp = xp + ? WHERE id = ?').run(bonusXp, userId);
            return bonusXp;
        }
        if (points > (row.points ?? -1)) {
            db.prepare('UPDATE room_completion SET level = ?, bonus_xp = ?, points = ?, tier = ? WHERE user_id = ? AND room_id = ?')
                .run(level, bonusXp, points, tier, userId, roomId);
        }
        const gain = Math.max(0, totalXp - (row.best_xp ?? totalXp));
        if (gain) {
            db.prepare('UPDATE room_completion SET best_xp = ? WHERE user_id = ? AND room_id = ?').run(totalXp, userId, roomId);
            db.prepare('UPDATE users SET xp = xp + ? WHERE id = ?').run(gain, userId);
        }
        return gain;
    }),

    // Schritt-XP des laufenden Durchgangs (bei einer Wiederholung nur für die Wertung)
    getRoomEarned: (userId, roomId) =>
        db.prepare('SELECT COALESCE(SUM(xp_awarded), 0) AS xp FROM room_progress WHERE user_id = ? AND room_id = ? AND solved_at IS NOT NULL').get(userId, roomId).xp,

    // Abschlüsse aus der Zeit vor den Badge-Stufen
    listUnscoredCompletions: () =>
        db.prepare('SELECT user_id, room_id, level, bonus_xp FROM room_completion WHERE points IS NULL').all(),

    setCompletionScore: (userId, roomId, points, tier, bestXp) =>
        db.prepare('UPDATE room_completion SET points = ?, tier = ?, best_xp = ? WHERE user_id = ? AND room_id = ?').run(points, tier, bestXp, userId, roomId),

    // Raum neu spielen: Fortschritt und Stufe weg. Nach einem Abschluss bleiben Bestergebnis, Badge und XP.
    // Ohne Abschluss gehen auch Schritt-XP und Zähler zurück, sonst ließen sie sich beliebig oft verdienen.
    resetRoom: db.transaction((userId, roomId) => {
        if (!db.prepare('SELECT 1 FROM room_completion WHERE user_id = ? AND room_id = ?').get(userId, roomId)) {
            const s = db.prepare(`SELECT COUNT(*) AS n, COALESCE(SUM(xp_awarded), 0) AS xp, COALESCE(SUM(hint_used < 3), 0) AS correct
                                  FROM room_progress WHERE user_id = ? AND room_id = ? AND solved_at IS NOT NULL`).get(userId, roomId);
            db.prepare(`UPDATE users SET xp = MAX(0, xp - ?), answered_total = MAX(0, answered_total - ?),
                        correct_total = MAX(0, correct_total - ?) WHERE id = ?`).run(s.xp, s.n, s.correct, userId);
        }
        db.prepare('DELETE FROM room_progress WHERE user_id = ? AND room_id = ?').run(userId, roomId);
        db.prepare('DELETE FROM room_level WHERE user_id = ? AND room_id = ?').run(userId, roomId);
    }),

    getRoomCompletion: (userId, roomId) =>
        db.prepare('SELECT level, bonus_xp, points, tier, best_xp, completed_at FROM room_completion WHERE user_id = ? AND room_id = ?').get(userId, roomId) || null,

    // --- Inhalte (Management / Content) ---
    listContent: () => ({
        questions: db.prepare('SELECT id, data FROM content_questions ORDER BY id').all()
            .map(r => { try { return { ...JSON.parse(r.data), contentId: r.id }; } catch { return null; } })
            .filter(Boolean),
        hidden: {
            modules: db.prepare("SELECT key FROM content_hidden WHERE kind = 'module' ORDER BY key").all().map(r => r.key),
            chapters: db.prepare("SELECT key FROM content_hidden WHERE kind = 'chapter' ORDER BY key").all().map(r => r.key),
        },
    }),

    addContentQuestions: (questions, username) => {
        const ins = db.prepare('INSERT INTO content_questions (category, module, data, created_by) VALUES (?, ?, ?, ?)');
        db.transaction(() => {
            for (const q of questions) ins.run(q.category, q.module, JSON.stringify(q.data), username);
        })();
        return questions.length;
    },

    // Löscht eigene Fragen eines Kapitels bzw. Moduls und blendet eingebaute aus
    hideContent: (kind, key, username) => db.transaction(() => {
        const removed = db.prepare(`DELETE FROM content_questions WHERE ${kind === 'module' ? 'module' : 'category'} = ?`).run(key).changes;
        db.prepare('INSERT OR IGNORE INTO content_hidden (kind, key, created_by) VALUES (?, ?, ?)').run(kind, key, username);
        return removed;
    })(),

    restoreHiddenContent: () => db.prepare('DELETE FROM content_hidden').run().changes,

    close: () => db.close(),
};
