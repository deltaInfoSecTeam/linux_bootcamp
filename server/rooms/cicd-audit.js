// Geführter Raum "CICD-Audit: Mission Fließband".
// Fortsetzung von "GitHub-Projekt: Mission Erstflug", gleiches Beispielprojekt.
// Fiktives Repo, alle Ausgaben sind Beispieldaten. Lösungen verlassen den Server nie.
// Standardwerte: Das GITHUB_TOKEN neuer Repos darf seit Februar 2023 ab Werk nur lesen.
// finding.level bewertet den Fund: BEFUND, PRÜFEN oder OK.

module.exports = {
    id: 'cicd-audit',
    title: 'CICD-Audit: Mission Fließband',
    summary: 'Dein GitHub-Projekt testet sich jetzt selbst. Du prüfst, wer das Fließband anfassen darf, welche Geheimnisse darauf liegen und was die Historie noch weiß.',
    group: 'dienste',
    team: 'blue',
    nav: 'ci/cd',
    mission: 'fliessband',
    difficulty: 'Fortgeschritten',
    timeLimitMin: 15,
    host: 'werkstatt',
    user: 'johndoe',
    banner: `
 ██████╗██╗ ██████╗██████╗
██╔════╝██║██╔════╝██╔══██╗
██║     ██║██║     ██║  ██║
██║     ██║██║     ██║  ██║
╚██████╗██║╚██████╗██████╔╝
 ╚═════╝╚═╝ ╚═════╝╚═════╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #2209               [ DRINGEND ]  ║
╠═══════════════════════════════════════════════╣
║  Von       Yusuf, Mitentwickler               ║
║  Betreff   Tests laufen jetzt von allein      ║
║  Projekt   johndoe/serverinfo                 ║
║  Doku      „aus dem Netz kopiert, geht“       ║
║  Auftrag   AUDIT // MISSION FLIESSBAND        ║
╚═══════════════════════════════════════════════╝`,
    finale: {
        badge: 'Bandwächter',
        banner: `
 ██████╗██╗ ██████╗██████╗
██╔════╝██║██╔════╝██╔══██╗
██║     ██║██║     ██║  ██║
██║     ██║██║     ██║  ██║
╚██████╗██║╚██████╗██████╔╝
 ╚═════╝╚═╝ ╚═════╝╚═════╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #2209               [ ERLEDIGT ]  ║
╠═══════════════════════════════════════════════╣
║  An        Yusuf, Mitentwickler               ║
║  Betreff   Fließband geprüft                  ║
║  Projekt   johndoe/serverinfo                 ║
║  Status    Bericht übergeben                  ║
║  Auftrag   MISSION FLIESSBAND // ERFÜLLT      ║
║  Badge     BANDWÄCHTER                        ║
╚═══════════════════════════════════════════════╝`
    },
    briefing: {
        scene: [
            'Samstag, 22:11 Uhr. Yusuf hilft seit Kurzem bei deinem Projekt serverinfo mit und ruft an: „Ich habe uns automatische Tests gebaut. Aus dem Netz kopiert, läuft sofort!“',
            'Bei jedem Pull Request startet GitHub jetzt einen frischen Rechner und führt aus, was in einer Datei steht. Das nennt man CI/CD: ein Fließband für Code.',
            'Auf diesem Fließband liegt auch ein Geheimnis, nämlich der Zugang zum Server. Und dein Repo ist öffentlich.'
        ],
        mission: 'Finde heraus, ob ein Fremder über das Fließband an Geheimnisse oder in dein Repo kommt.',
        rules: [
            'Du liest nur. Nichts pushen, keinen Lauf starten.',
            'Gemessen wird am Standardwert von GitHub: Du nennst, was ab Werk gilt und was hier abweicht.',
            'Jeder auf der Welt darf einen Pull Request stellen. Denk wie einer, der das ausnutzt.'
        ]
    },
    tasks: [
        {
            id: 't1',
            title: 'Das Fließband',
            intro: '22:12 Uhr. Du stehst in deinem Projektordner und schaust, was Yusuf eingebaut hat.',
            steps: [
                {
                    id: 's1', type: 'cmd', xp: 25,
                    prompt: 'Workflows liegen immer im selben Ordner. Zeig seinen Inhalt.',
                    commands: [/^ls( -[a-zA-Z]+)? (\.\/)?\.github\/workflows\/?$/],
                    hint: 'Der Ordner beginnt mit einem Punkt: .github',
                    hint2: 'ls .github/workflows',
                    deepDive: `### 1. tl;dr
Ein Workflow: \`test.yml\`. Alles in \`.github/workflows\` führt GitHub **von selbst** aus.
---
> **Tux-Ansage:** Ein Ordner, in dem Textdateien plötzlich Beine bekommen.
---
### 2. Deep Dive
Kleines Wörterbuch:

- **Workflow** eine Datei, die einen Ablauf beschreibt
- **Job** ein Block von Schritten auf einem frischen Rechner
- **Action** ein fertiger Baustein von jemand anderem
- **Secret** ein Geheimnis, das GitHub verschlüsselt aufbewahrt und dem Ablauf mitgibt`,
                    display: 'ls .github/workflows',
                    output: 'test.yml',
                    note: 'Eine Datei. Überschaubar, sagt man da.'
                },
                {
                    id: 's2', type: 'cmd', xp: 25,
                    prompt: 'Lies die Datei test.yml.',
                    commands: [/^(cat|less|more) (\.\/)?\.github\/workflows\/test\.yml$/],
                    hint: 'Eine Textdatei anzeigen.',
                    hint2: 'cat .github/workflows/test.yml',
                    deepDive: `### 1. tl;dr
Vier Schritte: Code holen, fremder Baustein, Titel ausgeben, Skript starten. Der letzte bekommt den **Schlüssel zum Server** mit.
---
> **Tux-Ansage:** Vierzehn Zeilen, vier Fallen. Gute Quote.
---
### 2. Deep Dive
Von oben nach unten:

- \`on\` sagt, **wann** der Ablauf startet
- \`uses\` holt einen fertigen Baustein, hinter dem \`@\` steht die Version
- \`ref\` bestimmt, **welcher** Code geholt wird, hier der aus dem Pull Request
- \`run\` führt Kommandos aus
- \`\${{ … }}\` ersetzt GitHub durch einen Wert, **bevor** das Kommando startet`,
                    display: 'cat .github/workflows/test.yml',
                    output: `name: Test
on: pull_request_target
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          ref: \${{ github.event.pull_request.head.sha }}
      - uses: beispiel/shell-pruefer@v2
      - run: echo "Teste \${{ github.event.pull_request.title }}"
      - run: ./serverinfo.sh
        env:
          DEPLOY_KEY: \${{ secrets.DEPLOY_KEY }}`,
                    note: 'Du liest die Datei zweimal. Beim zweiten Mal wird sie nicht besser.'
                }
            ]
        },
        {
            id: 't2',
            title: 'Fremde am Band',
            intro: '22:16 Uhr. Yusuf: „Aber ohne deine Zustimmung kommt doch nichts ins Projekt!“ Ins Projekt nicht.',
            steps: [
                {
                    id: 's3', type: 'finding', xp: 50, ref: 's2',
                    prompt: 'Der Ablauf startet bei pull_request_target und holt den Code aus dem Pull Request. Was folgt daraus?',
                    choices: [
                        'Nur Yusuf und du können ihn starten.',
                        'Er läuft erst, wenn du den Pull Request annimmst.',
                        'Fremder Code läuft, während deine Geheimnisse danebenliegen.',
                        'Er testet versehentlich nur den alten Stand.'
                    ],
                    correct: 2,
                    keywords: [['fremder code', 'fremden code', 'geheimnis', 'secret', 'deploy_key', 'deploy key']],
                    hint: 'Wer schreibt serverinfo.sh in einem Pull Request?',
                    hint2: 'Und was steht beim letzten Schritt unter env?',
                    deepDive: `### 1. tl;dr
Ein Fremder ändert \`serverinfo.sh\`, stellt einen Pull Request, und **sein Skript läuft mit deinem Schlüssel**. Annehmen musst du dafür nichts.
---
> **Tux-Ansage:** Haustür offen, Schlüsselbund auf dem Tisch, Zettel dran: „Bitte testen“.
---
### 2. Deep Dive
Es gibt zwei ähnliche Auslöser:

- \`pull_request\` Bei Pull Requests aus fremden Kopien gibt es ab Werk **keine Secrets** und nur Leserechte. Richtig für Tests.
- \`pull_request_target\` läuft mit den Rechten **deines** Repos und bekommt Secrets. Gedacht für Kleinkram wie Etiketten verteilen.

Gefährlich ist die **Mischung**: \`pull_request_target\` und dazu der Code des Fremden.

- [ GUT ] Tests mit \`pull_request\`, ganz ohne Secrets
- [ GUT ] Ausliefern in einem eigenen Ablauf, erst nach dem Merge
---
### 3. Schaubild
\`\`\`
Fremder ---> Pull Request ---> serverinfo.sh (seine Version)
                                    |
                               DEPLOY_KEY liegt daneben
                                    |
                                    v
                               dein Server
\`\`\``,
                    finding: { level: 'BEFUND', text: '`pull_request_target` führt **fremden Code mit Zugriff auf Secrets** aus. Maßnahme: Auslöser `pull_request`, `DEPLOY_KEY` aus dem Test entfernen und wechseln.' }
                },
                {
                    id: 's4', type: 'finding', xp: 50, ref: 's2',
                    prompt: 'Der Titel des Pull Requests steht direkt in einer run-Zeile. Warum ist das gefährlich?',
                    choices: [
                        'Ein langer Titel sprengt das Protokoll.',
                        'Der Titel wird als Teil des Kommandos ausgeführt.',
                        'Umlaute im Titel brechen den Test ab.',
                        'Der Titel ist vertraulich.'
                    ],
                    correct: 1,
                    keywords: [['ausgefuehrt', 'injection', 'eingeschleust', 'einschleus', 'teil des kommandos', 'teil des befehls']],
                    hint: 'GitHub setzt den Titel ein, bevor die Shell startet.',
                    hint2: 'Was, wenn im Titel Anführungszeichen und ein Kommando stehen?',
                    deepDive: `### 1. tl;dr
Wer den Titel schreibt, schreibt am **Kommando** mit. Das heißt Script Injection.
---
> **Tux-Ansage:** Der Titel lautet dann nicht „Tippfehler behoben“.
---
### 2. Deep Dive
\`\${{ … }}\` ist reine Textersetzung. Ein Anführungszeichen im Titel beendet den Text, und was danach kommt, ist für die Shell ein neues Kommando.

Sicher ist der Umweg über eine Variable:

\`\`\`
- run: echo "Teste $TITEL"
  env:
    TITEL: \${{ github.event.pull_request.title }}
\`\`\`

Jetzt bekommt die Shell den Titel als **Wert** und führt ihn nicht aus. Dasselbe gilt für alles, was Fremde tippen: Branchnamen, Kommentare, Beschreibungen.`,
                    finding: { level: 'BEFUND', text: 'Der Titel des Pull Requests landet **ungeschützt in einem Kommando** (Script Injection). Maßnahme: Wert über `env` übergeben und in Anführungszeichen verwenden.' }
                }
            ]
        },
        {
            id: 't3',
            title: 'Bausteine und Rechte',
            intro: '22:20 Uhr. Yusuf ist still geworden. Du fragst nach dem shell-pruefer. „Hatte viele Sterne.“',
            steps: [
                {
                    id: 's5', type: 'finding', xp: 50, ref: 's2',
                    prompt: 'Was ist an beispiel/shell-pruefer@v2 auszusetzen?',
                    choices: [
                        'Fremde Bausteine sind grundsätzlich verboten.',
                        'Version 2 ist zu alt.',
                        'Es fehlt das Wort latest.',
                        'v2 ist ein Tag, den der Besitzer jederzeit auf anderen Code zeigen lassen kann.'
                    ],
                    correct: 3,
                    keywords: [['tag', 'commit', 'sha', 'verschieb', 'verschoben', 'festnagel']],
                    hint: 'Ist v2 morgen garantiert derselbe Code wie heute?',
                    hint2: 'Was lässt sich in git nicht nachträglich ändern?',
                    deepDive: `### 1. tl;dr
Ein Tag ist ein **Aufkleber**. Wer das fremde Repo kontrolliert, klebt ihn um. Fest ist nur die Commit-Nummer.
---
> **Tux-Ansage:** Gleicher Karton, neuer Inhalt.
---
### 2. Deep Dive
Genau das ist im März 2025 passiert: Bei \`tj-actions/changed-files\` zeigten die Tags plötzlich auf Schadcode, der Secrets in die Protokolle schrieb (CVE-2025-30066). Wer die volle Commit-Nummer eingetragen hatte, bekam weiter den alten Code.

\`\`\`
- uses: beispiel/shell-pruefer@<volle Commit-Nummer> # v2.1.0
\`\`\`

- [ GUT ] volle Commit-Nummer, Version als Kommentar dahinter
- [ GUT ] Dependabot schlägt neue Versionen als Pull Request vor
- [ SCHLECHT ] \`@main\` oder ein Tag aus unbekannter Quelle`,
                    finding: { level: 'BEFUND', text: 'Ein fremder Baustein ist nur per **Tag** eingebunden und kann unbemerkt ausgetauscht werden. Maßnahme: auf die volle Commit-Nummer festlegen.' }
                },
                {
                    id: 's6', type: 'cmd', xp: 25,
                    prompt: 'Was darf das GITHUB_TOKEN der Abläufe ab Werk? Frag gh nach repos/johndoe/serverinfo/actions/permissions/workflow.',
                    commands: [
                        /^gh api (-X GET |--method GET )?\/?repos\/(johndoe\/serverinfo|\{owner\}\/\{repo\})\/actions\/permissions\/workflow$/
                    ],
                    near: [
                        { match: /^gh api \/?repos\/johndoe\/serverinfo\/actions\/permissions$/, output: '{ "enabled": true, "allowed_actions": "all" }', note: 'Knapp daneben: Hier steht, welche Actions erlaubt sind. Häng noch /workflow an.' }
                    ],
                    hint: 'gh api holt eine Adresse der GitHub-Schnittstelle.',
                    hint2: 'gh api repos/johndoe/serverinfo/actions/permissions/workflow',
                    deepDive: `### 1. tl;dr
**write**: Jeder Ablauf darf in dein Repo schreiben. Und er darf sogar Pull Requests genehmigen.
---
> **Tux-Ansage:** Das Fließband hat Prokura.
---
### 2. Deep Dive
Jeder Ablauf bekommt automatisch einen kurzlebigen Ausweis, das \`GITHUB_TOKEN\`. Die Einstellung hier legt fest, was er darf, wenn im Workflow **nichts** dazu steht.

- Standard für neue Repos seit Februar 2023: \`read\`, Genehmigen aus
- Hier: \`write\`, Genehmigen an

Jemand hat das also umgestellt, oder das Repo ist älter. Im Browser: Settings, Actions, General, ganz unten.`,
                    display: 'gh api repos/johndoe/serverinfo/actions/permissions/workflow',
                    output: `{
  "default_workflow_permissions": "write",
  "can_approve_pull_request_reviews": true
}`,
                    note: 'Zwei Zeilen, beide auf der großzügigen Seite.'
                },
                {
                    id: 's7', type: 'finding', xp: 50, ref: 's6',
                    prompt: 'Wie stellst du die Rechte richtig ein?',
                    choices: [
                        'Standard auf read, Genehmigen aus, mehr nur einzeln im Workflow.',
                        'write lassen, der Ausweis ist ja nur kurz gültig.',
                        'Das GITHUB_TOKEN löschen.',
                        'Das Repo auf privat stellen, dann ist es egal.'
                    ],
                    correct: 0,
                    keywords: [['auf read', 'nur lesen', 'leserecht', 'permissions', 'contents: read', 'least privilege']],
                    hint: 'Was braucht ein Test wirklich? Lesen oder schreiben?',
                    hint2: 'Der Standardwert von GitHub ist hier der gute Wert.',
                    deepDive: `### 1. tl;dr
Zurück auf den Standard: **nur lesen**. Braucht ein Ablauf mehr, steht es sichtbar in seiner Datei.
---
> **Tux-Ansage:** Der Tester bekommt eine Lupe, keinen Vorschlaghammer.
---
### 2. Deep Dive
Zusätzlich in jeden Workflow schreiben:

\`\`\`
permissions:
  contents: read
\`\`\`

Damit gilt es auch dann, wenn jemand die Einstellung im Repo wieder ändert, und jeder sieht es beim Lesen.

Warum das zählt: Übernimmt jemand einen Schritt des Ablaufs, hat er **genau diese Rechte**. Mit \`write\` kann er Code in dein Repo schieben.`,
                    finding: { level: 'BEFUND', text: 'Abläufe haben ab Werk des Repos **Schreibrecht und dürfen Pull Requests genehmigen**. Standard bei GitHub ist nur lesen. Maßnahme: zurück auf `read`, Ausnahmen je Workflow.' }
                }
            ]
        },
        {
            id: 't4',
            title: 'Das Gedächtnis',
            intro: '22:24 Uhr. Yusuf, kleinlaut: „Die .env hatte ich auch mal drin. Aber gleich wieder gelöscht!“',
            steps: [
                {
                    id: 's8', type: 'cmd', xp: 25,
                    prompt: 'Zeig alle Commits aus allen Branches, die die Datei .env angefasst haben, je eine Zeile.',
                    commands: [/^git log (?=.*--all)(?=.*--oneline)(--all|--oneline| )+-- (\.\/)?\.env$/],
                    near: [
                        {
                            match: /^git log( --oneline)?( --)? \.env$/,
                            output: `7c1e0b4 .env entfernt, ups
e92ad15 Test eingebaut`,
                            note: 'Fast. Ohne --all siehst du nur den aktuellen Branch. Nimm auch --oneline dazu.'
                        }
                    ],
                    hint: 'git log mit --all und --oneline. Der Dateiname kommt hinter zwei Striche.',
                    hint2: 'git log --all --oneline -- .env',
                    deepDive: `### 1. tl;dr
Zwei Commits: einmal hinein, einmal hinaus. Im ersten steckt die Datei **bis heute**.
---
> **Tux-Ansage:** git vergisst nichts. Wie Tante Erna beim Familienfest.
---
### 2. Deep Dive
\`--all\` nimmt alle Branches dazu, \`--\` trennt den Dateinamen von den Optionen.

Löschen legt nur einen neuen Commit an, in dem die Datei fehlt. Der alte bleibt lesbar:

\`\`\`
git show e92ad15:.env
\`\`\`

Das kann jeder, der dein Repo kopiert hat.`,
                    display: 'git log --all --oneline -- .env',
                    output: `7c1e0b4 .env entfernt, ups
e92ad15 Test eingebaut`,
                    note: '„Ups“ ist als Commit-Nachricht immerhin ehrlich.'
                },
                {
                    id: 's9', type: 'finding', xp: 50, ref: 's8',
                    prompt: 'Die .env lag kurz in einem öffentlichen Repo. Was ist jetzt der erste Schritt?',
                    choices: [
                        'Die Historie umschreiben, dann ist alles wieder gut.',
                        'Die Zugangsdaten sofort wechseln.',
                        'Die Datei in .gitignore eintragen, das reicht.',
                        'Nichts, die Datei ist ja gelöscht.'
                    ],
                    correct: 1,
                    keywords: [['wechsel', 'rotier', 'sofort aendern', 'neue zugangsdaten', 'ungueltig', 'widerruf']],
                    hint: 'Wer könnte die Datei schon kopiert haben?',
                    hint2: 'Welche Maßnahme hilft auch gegen eine Kopie auf einem fremden Rechner?',
                    deepDive: `### 1. tl;dr
**Zugangsdaten wechseln.** Nur das macht jede Kopie wertlos.
---
> **Tux-Ansage:** Wer den Schlüssel verloren hat, tauscht das Schloss. Nicht das Foto davon.
---
### 2. Deep Dive
Programme durchsuchen öffentliche Repos ständig nach Zugangsdaten. Ein paar Minuten reichen.

Die Reihenfolge:

- **1.** Zugangsdaten wechseln, alte ungültig machen
- **2.** Protokolle ansehen: Hat sie schon jemand benutzt?
- **3.** \`.env\` in \`.gitignore\`, Secret Scanning mit Push Protection einschalten
- **4.** Historie bereinigen, wenn es sein muss. Das ist Kosmetik, denn fremde Kopien bleiben.`,
                    finding: { level: 'BEFUND', text: 'Zugangsdaten stehen **weiter in der Historie** (Commit e92ad15) und gelten als offengelegt. Maßnahme: sofort wechseln, Protokolle prüfen, Push Protection einschalten.' }
                }
            ]
        },
        {
            id: 't5',
            title: 'Bewertung',
            intro: '22:26 Uhr. Yusuf hat mitgeschrieben und fragt: „Soll ich die Tests einfach wieder löschen?“',
            steps: [
                {
                    id: 's10', type: 'finding', xp: 100,
                    prompt: 'Was antwortest du Yusuf für heute Abend?',
                    choices: [
                        'Ja, Automatik ist zu gefährlich.',
                        'Nein, wir beobachten das erst einmal.',
                        'Tests anhalten, Zugangsdaten wechseln, dann mit pull_request neu aufsetzen.',
                        'Erst alle Bausteine auf Commit-Nummern umstellen.'
                    ],
                    correct: 2,
                    keywords: [['anhalten', 'abschalten', 'deaktivier', 'zugangsdaten wechseln', 'schluessel wechseln']],
                    hint: 'Was kann ein Fremder in dieser Minute ausnutzen?',
                    hint2: 'Erst das Band stoppen, dann die Schlüssel, dann der Umbau.',
                    deepDive: `### 1. tl;dr
Band **anhalten**, Schlüssel **wechseln**, sauber neu starten. Die Tests an sich waren eine gute Idee.
---
> **Tux-Ansage:** Not-Aus drücken heißt nicht, die Fabrik abzureißen.
---
### 2. Deep Dive
**Heute**

- Workflow abschalten: \`gh workflow disable test.yml\`
- \`DEPLOY_KEY\` und alles aus der \`.env\` wechseln.
- Frühere Läufe ansehen: Gab es Pull Requests von Fremden?

**Diese Woche**

- Tests mit \`pull_request\`, ohne Secrets, mit \`permissions: contents: read\`.
- Titel über \`env\`, Bausteine auf volle Commit-Nummern, Standardrechte auf \`read\`.

**Als Projekt**

- Ausliefern in einen eigenen Ablauf, der nur nach dem Merge läuft und eine Freigabe braucht (Environments).
- Änderungen an \`.github/workflows\` liest immer ein zweites Paar Augen.`,
                    finding: { level: 'BEFUND', text: 'Priorität 1 ist der **Ablauf mit pull_request_target**: Fremde können darüber den Zugang zum Server stehlen. Bis zum Umbau abschalten, alle betroffenen Zugangsdaten wechseln.' }
                }
            ]
        }
    ]
};
