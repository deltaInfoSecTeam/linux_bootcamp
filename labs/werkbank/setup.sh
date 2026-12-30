#!/bin/sh
# setup – baut die fünf Schwachstellen des Übungscontainers ein
#
# Läuft nur beim Bau des Images (Dockerfile). Nie auf einem echten Rechner starten.
#
# Aufruf:
#   sh setup.sh
set -eu

# Schutz: nur im Image-Bau oder im Testlauf, nie auf einem normalen System
[ -e /.dockerenv ] || [ "${WERKBANK_TEST:-}" = 1 ] || [ ! -d /run/systemd/system ] || {
    echo "setup.sh gehört in den Übungscontainer, nicht auf diesen Rechner." >&2; exit 1; }

# 1 Kopie von find mit SUID-Bit
install -m 4755 /usr/bin/find /usr/local/bin/suche

# 2 Skript, das cron als root startet und das jeder ändern darf
install -d /opt/werkbank /etc/cron.d
printf '#!/bin/sh\n# raeumt jede Nacht alte Dateien weg\nfind /var/tmp -type f -mtime +30 -delete\n' > /opt/werkbank/aufraeumen.sh
chmod 0777 /opt/werkbank/aufraeumen.sh
printf '17 3 * * * root /opt/werkbank/aufraeumen.sh\n' > /etc/cron.d/aufraeumen

# 3 zweites Konto mit UID 0
useradd -o -u 0 -g 0 -M -d /root -s /bin/bash wartung

# 4 Zugangsdaten, die jeder lesen darf
useradd -r -s /usr/sbin/nologin lager
install -d /etc/werkbank
printf 'host = db.example.org\nkonto = lager\npasswort = nur-zum-ueben\n' > /etc/werkbank/db.conf
chown root:lager /etc/werkbank/db.conf
chmod 0644 /etc/werkbank/db.conf

# 5 root darf sich per SSH mit Passwort anmelden
sed -i -E 's/^#?PermitRootLogin.*/PermitRootLogin yes/' /etc/ssh/sshd_config
install -d -m 0755 /run/sshd   # ohne den Ordner bricht sshd -T ab
