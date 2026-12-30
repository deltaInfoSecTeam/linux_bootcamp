#!/bin/sh
# loesung – spielt die Musterlösung ein und prüft vorher und nachher jede Aufgabe
#
# Selbsttest des Übungscontainers, gestartet von test.sh. Steckt nicht im Image.
#
# Aufruf:
#   sh loesung.sh
set -eu
fehler=0
soll() { # soll offen|ok NUMMER
    if pruefe "$2" >/tmp/aus 2>&1; then ist=ok; else ist=offen; fi
    if [ "$ist" = "$1" ]; then echo " [  OK  ] Aufgabe $2 ist $ist"; else echo " [ FAIL ] Aufgabe $2: $ist statt $1: $(cat /tmp/aus)"; fehler=1; fi
}
for n in 1 2 3 4 5; do soll offen "$n"; done

# Zu grobe Lösungen dürfen nicht durchgehen
chmod u-s /usr/local/bin/suche /usr/bin/passwd 2>/dev/null && soll offen 1
chmod 4755 /usr/bin/passwd 2>/dev/null || true
chmod 0600 /opt/werkbank/aufraeumen.sh; soll offen 2
chmod 0600 /etc/werkbank/db.conf; soll offen 4
if userdel wartung 2>/dev/null; then echo " [ WARN ] userdel lehnt nicht ab, der Text im Raum stimmt dann nicht"; fi

# Musterlösung, genau wie im Raum beschrieben
rm /usr/local/bin/suche
chmod 755 /opt/werkbank/aufraeumen.sh
sed -i '/^wartung:/d' /etc/passwd /etc/shadow
chmod 640 /etc/werkbank/db.conf
sed -i 's/^PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config
for n in 1 2 3 4 5; do soll ok "$n"; pruefe "$n"; done
pruefe | head -1
exit "$fehler"
