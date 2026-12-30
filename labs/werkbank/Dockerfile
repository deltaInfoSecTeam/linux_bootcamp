# Übungscontainer zum Raum "Live-Audit: Mission Werkbank".
# Absichtlich unsicher eingerichtet: nur zum Üben, ohne Netz starten, nie als Grundlage für echte Dienste.
FROM debian:13-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends openssh-server procps nano less \
 && rm -rf /var/lib/apt/lists/*

COPY setup.sh /tmp/setup.sh
COPY pruefe /usr/local/bin/pruefe
RUN sh /tmp/setup.sh && rm /tmp/setup.sh && chmod 0755 /usr/local/bin/pruefe

ENV EDITOR=nano
WORKDIR /root
CMD ["bash"]
