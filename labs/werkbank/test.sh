#!/usr/bin/env bash
# test – baut den Übungscontainer und prüft, ob sich alle Aufgaben lösen lassen
#
# Startet den Container genau so, wie es der Raum vorgibt, und spielt darin die Musterlösung ein.
#
# Aufruf:
#   ./labs/werkbank/test.sh
#
# Optionen:
#   -h, --help     diese Hilfe
#
# Beispiele:
#   ./labs/werkbank/test.sh          mit Docker-Rechten
#   sudo ./labs/werkbank/test.sh     ohne eigene Docker-Rechte
set -euo pipefail
case "${1:-}" in
    -h|--help) awk 'NR > 1 { if (!/^#/) exit; sub(/^# ?/, ""); print }' "$0"; exit 0 ;;
esac
cd "$(dirname "${BASH_SOURCE[0]}")"
docker build -t bootcamp-werkbank .
docker run --rm -i --network none --cap-drop ALL --cap-add CHOWN --cap-add DAC_OVERRIDE --cap-add FOWNER \
    --security-opt no-new-privileges bootcamp-werkbank sh -s < loesung.sh
