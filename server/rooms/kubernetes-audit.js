// Geführter Raum "Kubernetes-Audit: Mission Logistik".
// Fiktiver kubeadm-Cluster, alle Ausgaben sind Beispieldaten. Lösungen verlassen den Server nie.
//
// Aufbau wie docker-audit.js: tasks[] mit steps[] in fester Reihenfolge.
//   cmd     – das passende Kommando eintippen. commands: RegExp-Liste, geprüft ohne führendes "sudo".
//             near: plausible, aber nicht gesuchte Kommandos mit echter Ausgabe und Hinweis.
//   finding – "Was ist hier das Problem?". Stufe leicht: choices + correct (Index),
//             mittel/schwer: Freitext, jede Gruppe in keywords braucht mindestens einen Treffer.
// finding.level: BEFUND | PRÜFEN | OK – Härtung immer als Abweichung vom Standardwert beschreiben.

const OUT = {
    sudoL: String.raw`Matching Defaults entries for pruefer on cp-01:
    env_reset, mail_badpass,
    secure_path=/usr/local/sbin\:/usr/local/bin\:/usr/sbin\:/usr/bin\:/sbin\:/bin,
    use_pty

User pruefer may run the following commands on cp-01:
    (ALL : ALL) ALL`,

    nodes: String.raw`NAME        STATUS   ROLES           AGE    VERSION   INTERNAL-IP   OS-IMAGE             KERNEL-VERSION      CONTAINER-RUNTIME
cp-01       Ready    control-plane   412d   v1.27.4   192.0.2.11    Ubuntu 22.04.3 LTS   5.15.0-91-generic   containerd://1.6.24
worker-01   Ready    <none>          412d   v1.27.4   192.0.2.21    Ubuntu 22.04.3 LTS   5.15.0-91-generic   containerd://1.6.24
worker-02   Ready    <none>          412d   v1.27.4   192.0.2.22    Ubuntu 22.04.3 LTS   5.15.0-91-generic   containerd://1.6.24`,

    nodesShort: String.raw`NAME        STATUS   ROLES           AGE    VERSION
cp-01       Ready    control-plane   412d   v1.27.4
worker-01   Ready    <none>          412d   v1.27.4
worker-02   Ready    <none>          412d   v1.27.4`,

    pods: String.raw`NAMESPACE      NAME                               READY   STATUS    RESTARTS   AGE
kube-flannel   kube-flannel-ds-6qzpx              1/1     Running   0          412d
kube-flannel   kube-flannel-ds-k8rtw              1/1     Running   0          412d
kube-flannel   kube-flannel-ds-xw2vd              1/1     Running   0          412d
kube-system    coredns-5d78c9869d-8kq4w           1/1     Running   0          412d
kube-system    coredns-5d78c9869d-r2v7n           1/1     Running   0          412d
kube-system    etcd-cp-01                         1/1     Running   0          412d
kube-system    kube-apiserver-cp-01               1/1     Running   0          412d
kube-system    kube-controller-manager-cp-01      1/1     Running   0          412d
kube-system    kube-proxy-4hz9m                   1/1     Running   0          412d
kube-system    kube-proxy-9wq2c                   1/1     Running   0          412d
kube-system    kube-proxy-tl8xd                   1/1     Running   0          412d
kube-system    kube-scheduler-cp-01               1/1     Running   0          412d
monitoring     node-agent-7xk2p                   1/1     Running   0          405d
monitoring     node-agent-b4n8d                   1/1     Running   0          405d
monitoring     node-agent-qq5fm                   1/1     Running   0          405d
tracking       api-7c5d9b6f8-h2lkp                1/1     Running   2          41d
tracking       frontend-6b9f7c8d4-2xjvl           1/1     Running   0          41d
tracking       frontend-6b9f7c8d4-m8tqz           1/1     Running   0          41d
tracking       postgres-0                         1/1     Running   0          298d`,

    lsKube: String.raw`total 40
-rw-r--r-- 1 root root 5645 Oct 28  2025 admin.conf
-rw------- 1 root root 5677 Oct 28  2025 controller-manager.conf
-rw------- 1 root root 1993 Oct 28  2025 kubelet.conf
drwxr-xr-x 2 root root 4096 Oct 28  2025 manifests
drwxr-xr-x 3 root root 4096 Oct 28  2025 pki
-rw------- 1 root root 5625 Oct 28  2025 scheduler.conf`,

    kubelet: String.raw`apiVersion: kubelet.config.k8s.io/v1beta1
kind: KubeletConfiguration
# Monitoring kam sonst nicht an die Metriken. Später wieder zurückstellen!
authentication:
  anonymous:
    enabled: true
  webhook:
    cacheTTL: 0s
    enabled: true
  x509:
    clientCAFile: /etc/kubernetes/pki/ca.crt
authorization:
  mode: AlwaysAllow
cgroupDriver: systemd
clusterDNS:
- 198.51.100.10
readOnlyPort: 10255
rotateCertificates: true
staticPodPath: /etc/kubernetes/manifests`,

    crb: String.raw`NAME                                     ROLE                                         AGE    USERS   GROUPS                                            SERVICEACCOUNTS
cluster-admin                            ClusterRole/cluster-admin                    412d           system:masters
flannel                                  ClusterRole/flannel                          412d                                                     kube-flannel/flannel
kubeadm:get-nodes                        ClusterRole/kubeadm:get-nodes                412d           system:bootstrappers:kubeadm:default-node-token
kubeadm:kubelet-bootstrap                ClusterRole/system:node-bootstrapper         412d           system:bootstrappers:kubeadm:default-node-token
kubeadm:node-proxier                     ClusterRole/system:node-proxier              412d                                                     kube-system/kube-proxy
node-agent                               ClusterRole/node-agent                       405d                                                     monitoring/node-agent
system:basic-user                        ClusterRole/system:basic-user                412d           system:authenticated
system:discovery                         ClusterRole/system:discovery                 412d           system:authenticated
system:public-info-viewer                ClusterRole/system:public-info-viewer        412d           system:authenticated, system:unauthenticated
tracking-deploy                          ClusterRole/cluster-admin                    298d                                                     tracking/default`,

    crbShort: String.raw`NAME                                     ROLE                                         AGE
cluster-admin                            ClusterRole/cluster-admin                    412d
flannel                                  ClusterRole/flannel                          412d
kubeadm:get-nodes                        ClusterRole/kubeadm:get-nodes                412d
kubeadm:kubelet-bootstrap                ClusterRole/system:node-bootstrapper         412d
kubeadm:node-proxier                     ClusterRole/system:node-proxier              412d
node-agent                               ClusterRole/node-agent                       405d
system:basic-user                        ClusterRole/system:basic-user                412d
system:discovery                         ClusterRole/system:discovery                 412d
system:public-info-viewer                ClusterRole/system:public-info-viewer        412d
tracking-deploy                          ClusterRole/cluster-admin                    298d`,

    canI: String.raw`Resources                                       Non-Resource URLs   Resource Names   Verbs
*.*                                             []                  []               [*]
                                                [*]                 []               [*]
selfsubjectreviews.authentication.k8s.io        []                  []               [create]
selfsubjectaccessreviews.authorization.k8s.io   []                  []               [create]
selfsubjectrulesreviews.authorization.k8s.io    []                  []               [create]`,

    nodeAgent: String.raw`apiVersion: v1
kind: Pod
metadata:
  name: node-agent-7xk2p
  namespace: monitoring
  labels:
    app: node-agent
  ownerReferences:
  - kind: DaemonSet
    name: node-agent
spec:
  hostPID: true
  hostNetwork: true
  serviceAccountName: node-agent
  containers:
  - name: agent
    image: registry.example.com/ops/node-agent:latest
    securityContext:
      privileged: true
    volumeMounts:
    - name: host-root
      mountPath: /host
  volumes:
  - name: host-root
    hostPath:
      path: /
      type: Directory
  nodeName: worker-01
status:
  phase: Running`,

    api: String.raw`apiVersion: v1
kind: Pod
metadata:
  name: api-7c5d9b6f8-h2lkp
  namespace: tracking
  labels:
    app: api
spec:
  serviceAccountName: api
  containers:
  - name: api
    image: registry.example.com/tracking/api:2.4.1
    env:
    - name: DB_HOST
      value: postgres
    - name: DB_USER
      value: tracking
    - name: DB_PASSWORD
      value: Paket2024!
    ports:
    - containerPort: 8080
    securityContext:
      runAsUser: 0
      allowPrivilegeEscalation: true
      capabilities:
        add:
        - SYS_ADMIN
        - NET_ADMIN
    resources: {}
  nodeName: worker-02
status:
  phase: Running`,

    ns: String.raw`NAME              STATUS   AGE    LABELS
default           Active   412d   kubernetes.io/metadata.name=default
kube-flannel      Active   412d   kubernetes.io/metadata.name=kube-flannel,pod-security.kubernetes.io/enforce=privileged
kube-node-lease   Active   412d   kubernetes.io/metadata.name=kube-node-lease
kube-public       Active   412d   kubernetes.io/metadata.name=kube-public
kube-system       Active   412d   kubernetes.io/metadata.name=kube-system
monitoring        Active   405d   kubernetes.io/metadata.name=monitoring
tracking          Active   298d   kubernetes.io/metadata.name=tracking,team=logistik`,

    svc: String.raw`NAME       TYPE           CLUSTER-IP       EXTERNAL-IP    PORT(S)                      AGE
api        ClusterIP      198.51.100.142   <none>         8080/TCP                     298d
frontend   LoadBalancer   198.51.100.88    203.0.113.40   80:31080/TCP,443:31443/TCP   298d
postgres   NodePort       198.51.100.201   <none>         5432:31432/TCP               298d`
};

module.exports = {
    id: 'kubernetes-audit',
    title: 'Kubernetes-Audit: Mission Logistik',
    summary: 'Ab Montag rollt das Weihnachtsgeschäft über die Sendungsverfolgung. Das Plattformteam bittet dich als Analystin oder Analyst aus dem Sicherheitsteam um einen Blick auf den Kubernetes-Cluster dahinter. Fünfzehn Minuten, ein sudo-Konto auf dem Control-Plane-Node, ein Prüfbericht.',
    group: 'container',
    team: 'blue',
    nav: 'kubernetes',
    mission: 'logistik',
    difficulty: 'Fortgeschritten',
    timeLimitMin: 15,
    host: 'cp-01',
    user: 'pruefer',
    // ASCII-Banner für Raumliste und Einsatzbeschreibung, höchstens 60 Zeichen breit
    banner: String.raw`
██╗  ██╗ █████╗ ███████╗
██║ ██╔╝██╔══██╗██╔════╝
█████╔╝ ╚█████╔╝███████╗
██╔═██╗ ██╔══██╗╚════██║
██║  ██╗╚█████╔╝███████║
╚═╝  ╚═╝ ╚════╝ ╚══════╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #0913               [ DRINGEND ]  ║
╠═══════════════════════════════════════════════╣
║  Von       Jonas, Plattformteam               ║
║  Betreff   Sendungsverfolgung prüfen          ║
║  Host      cp-01 (kubeadm)                    ║
║  Doku      Wiki-Seite von 2024                ║
║  Auftrag   AUDIT // MISSION LOGISTIK          ║
╚═══════════════════════════════════════════════╝`,
    // Abschluss: Badge und Schluss-Banner, gespiegelt zum Banner am Anfang
    finale: {
        badge: 'Cluster-Lotse',
        banner: String.raw`
██╗  ██╗ █████╗ ███████╗
██║ ██╔╝██╔══██╗██╔════╝
█████╔╝ ╚█████╔╝███████╗
██╔═██╗ ██╔══██╗╚════██║
██║  ██╗╚█████╔╝███████║
╚═╝  ╚═╝ ╚════╝ ╚══════╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #0913               [ ERLEDIGT ]  ║
╠═══════════════════════════════════════════════╣
║  An        Jonas, Plattformteam               ║
║  Betreff   Prüfbericht Sendungsverfolgung     ║
║  Host      cp-01 (kubeadm)                    ║
║  Status    Bericht übergeben                  ║
║  Auftrag   MISSION LOGISTIK // ERFÜLLT        ║
║  Badge     CLUSTER-LOTSE                      ║
╚═══════════════════════════════════════════════╝`
    },
    briefing: {
        scene: [
            'Donnerstag, 16:45 Uhr. Eigentlich wolltest du gerade Feierabend machen, da landet ein Ticket mit dem Vermerk „dringend“ in deiner Queue.',
            'Jonas aus dem Plattformteam schreibt: Ab Montag läuft das Weihnachtsgeschäft, und jede Sendung wird über die neue Sendungsverfolgung abgefragt. Der Kubernetes-Cluster dahinter wurde 2024 mit kubeadm aufgesetzt, von einem Kollegen, der inzwischen nicht mehr da ist. Die Doku ist eine einzige Wiki-Seite. Seitdem wurde „nur schnell mal was angepasst“.',
            'Der Betrieb gibt dir ein Prüfkonto mit sudo-Rechten auf dem Control-Plane-Node cp-01 frei, kubectl ist eingerichtet. Die Freigabe läuft nach fünfzehn Minuten automatisch ab. Jonas braucht deine Einschätzung, damit das Team übers Wochenende nachbessern kann.'
        ],
        mission: 'Verschaffe dir einen Überblick über Nodes, Pods und Rechte und finde die Stellen, an denen der Cluster angreifbar ist: Control-Plane, RBAC, Pod-Sicherheit mit Capabilities, Netzwerk und Secrets. Am Ende steht ein Prüfbericht, mit dem Jonas arbeiten kann.',
        rules: [
            'Nur lesen: nichts anlegen, ändern oder löschen, kein kubectl exec, kein apply, kein edit.',
            'Jede Beobachtung wird am Standardwert von Kubernetes bzw. kubeadm gemessen. Ein Befund ist eine Abweichung zum Schlechteren.',
            'Die Schritte schalten sich der Reihe nach frei. Erst orientieren, dann bewerten.'
        ]
    },
    tasks: [
        {
            id: 't1',
            title: 'Ankommen',
            intro: 'Du bist auf cp-01 eingeloggt. Bevor du irgendetwas bewertest, verschaffst du dir einen Überblick: Was darfst du, woraus besteht der Cluster, was läuft darauf?',
            steps: [
                {
                    id: 's1', type: 'cmd', xp: 25,
                    prompt: 'Was darf dein Konto eigentlich? Lass dir deine sudo-Rechte anzeigen.',
                    commands: [/^sudo (-l|--list|-ll)$/i, /^(-l|--list|-ll)$/i],
                    hint: 'sudo hat eine Option, die nur auflistet und nichts ausführt. Sie steht für „list“.',
                    hint2: 'Schreib sudo, ein Leerzeichen, einen Bindestrich und ein kleines L.',
                    deepDive: `### 1. tl;dr
\`sudo -l\` listet, was dein Konto per sudo ausführen darf. Bevor du einen Cluster prüfst, klärst du, mit welchen Rechten du auf dem Node arbeitest.
---
> **Tux-Ansage:** Erst die eigenen Rechte kennen, dann die der anderen bewerten.
---
### 2. Deep Dive
Auf einem Control-Plane-Node liegen Schlüssel und Kubeconfigs, die nur root lesen darf. Ob du sie im Audit lesen kannst, hängt an sudo:

\`\`\`
sudo -l
User johndoe may run the following commands on host:
    (ALL : ALL) ALL
\`\`\`

So liest du die Klammer:

- Links vom Doppelpunkt: als welcher **Benutzer**.
- Rechts davon: als welche **Gruppe**.
- Dahinter: welche **Befehle**. \`NOPASSWD:\` heißt ohne Passwort.

Halte im Bericht fest, mit welchem Konto du geprüft hast. Rechte auf dem Node und Rechte im Cluster (RBAC) sind zwei getrennte Welten. Beide gehören in den Bericht.`,
                    display: 'sudo -l',
                    output: OUT.sudoL,
                    note: '(ALL : ALL) ALL heißt: jeder Befehl als jeder Benutzer. Damit kommst du auch an die Dateien der Control-Plane.'
                },
                {
                    id: 's2', type: 'cmd', xp: 25,
                    prompt: 'Aus welchen Nodes besteht der Cluster, und mit welcher Version laufen sie? Lass dir die ausführliche Ansicht geben.',
                    commands: [/^kubectl get (nodes?|no) (-o wide|-owide|--output[ =]wide)$/i],
                    near: [
                        { match: /^kubectl get (nodes?|no)$/i, output: OUT.nodesShort, note: 'Das ist die kurze Ansicht. Betriebssystem, Kernel und Container-Runtime stehen in der breiten Ausgabe.' }
                    ],
                    hint: 'kubectl get mit dem Ressourcentyp für Rechner im Cluster. Die Ausgabeoption heißt wie das Gegenteil von schmal.',
                    hint2: 'kubectl get nodes und dahinter die Option für die breite Ausgabe: -o wide.',
                    deepDive: `### 1. tl;dr
\`kubectl get nodes -o wide\` zeigt alle Nodes mit Rolle, Kubelet-Version, interner IP, Betriebssystem und Container-Runtime. Das ist die Grundlage für jede Versionsprüfung.
---
> **Tux-Ansage:** Wer die Nodes nicht kennt, prüft im Nebel.
---
### 2. Deep Dive
Die Spalte \`VERSION\` zeigt die Version des **Kubelets** auf dem Node. Die Version der Control Plane liefert ein anderer Befehl:

\`\`\`
kubectl version            # Client und API-Server
kubectl get nodes -o wide  # Kubelet je Node
\`\`\`

Kubernetes erlaubt, dass Kubelets älter sind als der API-Server, aber nur um wenige Minor-Versionen. Ein Node, der stark hinterherhinkt, fällt hier auf.

Achte auch auf diese Spalten:

- **OS-IMAGE / KERNEL-VERSION:** Ist das Betriebssystem noch gepflegt?
- **CONTAINER-RUNTIME:** containerd oder CRI-O in welcher Version?`,
                    display: 'kubectl get nodes -o wide',
                    output: OUT.nodes,
                    note: 'Drei Nodes: ein Control-Plane-Node, zwei Worker. Alle auf derselben Kubernetes-Version, alle mit containerd.'
                },
                {
                    id: 's3', type: 'finding', xp: 50, ref: 's2',
                    prompt: 'Was fällt dir an der Kubernetes-Version auf?',
                    choices: [
                        'Nichts, alle Nodes haben dieselbe Version.',
                        'v1.27 ist seit Juni 2024 aus dem Support und bekommt keine Sicherheitsupdates mehr.',
                        'containerd ist veraltet, Kubernetes braucht Docker.',
                        'Der Kernel ist zu neu für diese Kubernetes-Version.'
                    ],
                    correct: 1,
                    keywords: [['veraltet', 'support', 'end of life', 'eol', 'sicherheitsupdate', 'keine updates', 'nicht mehr gepflegt', 'unterstuetzt', 'zu alt', ' alt']],
                    reject: ['containerd ist', 'braucht docker'],
                    hint: 'Das Kubernetes-Projekt pflegt immer nur die drei neuesten Minor-Versionen.',
                    hint2: 'In der Spalte VERSION steht v1.27. Kubernetes pflegt nur die drei neuesten Minor-Versionen. Wie alt ist 1.27?',
                    deepDive: `### 1. tl;dr
Kubernetes 1.27 ist seit Juni 2024 aus dem Support. Für diese Version gibt es keine Sicherheitsfixes mehr. Jeder neue CVE in Kubelet oder API-Server bleibt offen.
---
> **Tux-Ansage:** Ein Cluster ohne Updates altert nicht in Würde, er altert in CVEs.
---
### 2. Deep Dive
Das Projekt pflegt immer die drei neuesten Minor-Versionen, jede etwa 14 Monate lang. Danach endet die Pflege. Verwaltete Dienste in der Cloud haben eigene, teils längere Zeiträume, ein selbst betriebener Cluster nicht.

Eine Falle beim Upgrade: Es geht nur Minor für Minor, also 1.27, dann 1.28, dann 1.29. Ein Sprung über mehrere Versionen ist nicht vorgesehen. Je länger ein Cluster liegen bleibt, desto teurer wird der Weg zurück.

\`\`\`
kubeadm upgrade plan        # zeigt den nächsten möglichen Schritt
\`\`\`

Vor jedem Schritt prüfst du, welche APIs entfallen. Alte Manifeste mit entfernten API-Versionen brechen sonst beim Deployment.`,
                    finding: { level: 'BEFUND', text: 'Alle Nodes laufen mit `v1.27.4`. Das Kubernetes-Projekt pflegt nur die drei neuesten Minor-Versionen, jede etwa 14 Monate lang. v1.27 ist seit Juni 2024 aus dem Support, bekannte Lücken werden nicht mehr geschlossen.' }
                },
                {
                    id: 's4', type: 'cmd', xp: 25,
                    prompt: 'Welche Pods laufen im gesamten Cluster, über alle Namespaces hinweg?',
                    commands: [/^kubectl get (pods?|po) (-A|--all-namespaces)( -o wide)?$/i, /^kubectl get (pods?|po) -A -owide$/i],
                    near: [
                        { match: /^kubectl get (pods?|po)$/i, output: 'No resources found in default namespace.', note: 'Ohne weitere Option schaut kubectl nur in den Namespace default. Gesucht sind alle Namespaces.' }
                    ],
                    hint: 'kubectl get pods allein zeigt nur einen Namespace. Es gibt eine kurze Option mit einem einzigen Großbuchstaben für „alle“.',
                    hint2: 'kubectl get pods und die Option für alle Namespaces: -A.',
                    deepDive: `### 1. tl;dr
\`kubectl get pods -A\` listet die Pods aller Namespaces. Ohne \`-A\` siehst du nur den aktuellen Namespace, meist \`default\`.
---
> **Tux-Ansage:** Ein Namespace ist eine Schublade. Prüfer öffnen alle Schubladen.
---
### 2. Deep Dive
Namespaces trennen Ressourcen logisch, aber nicht automatisch sicher. Ohne RBAC-Regeln, NetworkPolicies und Pod Security bleiben sie bloße Ordnung.

Nützliche Varianten:

\`\`\`
kubectl get pods -A -o wide          # mit Node und Pod-IP
kubectl get all -A                   # auch Services, Deployments
kubectl get pods -A --field-selector status.phase!=Running
\`\`\`

Achte auf Pods in \`kube-system\`, die dort nicht hingehören. Dieser Namespace ist ein beliebtes Versteck, weil dort viele Systemkomponenten laufen.`,
                    display: 'kubectl get pods -A',
                    output: OUT.pods,
                    note: 'Neben den Systemkomponenten gibt es zwei eigene Namespaces: tracking mit frontend, api und postgres, und monitoring mit einem node-agent auf jedem Node. Das ist dein Inventar.'
                }
            ]
        },
        {
            id: 't2',
            title: 'Control-Plane',
            intro: 'Auf cp-01 liegen die Schlüssel zum Cluster: Zugangsdateien, Manifeste und die Konfiguration des Kubelets. Hier schaust du zuerst hin.',
            steps: [
                {
                    id: 's5', type: 'cmd', xp: 25,
                    prompt: 'Unter /etc/kubernetes legt kubeadm die Zugangsdateien ab. Zeig den Inhalt mit Besitzer und Rechten.',
                    commands: [/^ls (?=[^/]*-[a-z]*l)(-[a-z]+ )+\/etc\/kubernetes\/?$/i],
                    near: [
                        { match: /^ls \/etc\/kubernetes\/?$/i, output: 'admin.conf  controller-manager.conf  kubelet.conf  manifests  pki  scheduler.conf', note: 'Das sind nur die Namen. Gesucht sind auch Rechte und Besitzer, dafür braucht ls das lange Format.' }
                    ],
                    hint: 'ls mit der Option für das lange Format.',
                    hint2: 'ls -l und dahinter das Verzeichnis /etc/kubernetes.',
                    deepDive: `### 1. tl;dr
\`ls -l /etc/kubernetes\` zeigt die Kubeconfigs und Manifeste der Control Plane mit ihren Rechten. Diese Dateien enthalten Zertifikate und Schlüssel mit Admin-Macht.
---
> **Tux-Ansage:** Der Schlüsselkasten des Clusters hängt in diesem Verzeichnis. Schau, ob er abgeschlossen ist.
---
### 2. Deep Dive
Bei kubeadm liegen hier typischerweise:

- **\`admin.conf\`:** Kubeconfig mit Rechten als \`cluster-admin\`
- **\`super-admin.conf\`:** ab 1.29, umgeht sogar RBAC
- **\`kubelet.conf\`, \`controller-manager.conf\`, \`scheduler.conf\`:** Zugänge der Komponenten
- **\`manifests/\`:** statische Pods der Control Plane
- **\`pki/\`:** CA und Schlüssel

Für die Kubeconfigs gilt der Sollwert \`600\`, Besitzer \`root:root\`. Rekursiv prüfen:

\`\`\`
sudo find /etc/kubernetes -type f -perm /o+r -ls
\`\`\``,
                    display: 'ls -l /etc/kubernetes',
                    output: OUT.lsKube,
                    note: 'Die .conf-Dateien sind kubeconfigs mit Zertifikat und Schlüssel. Vergleiche die Rechte der Dateien untereinander.'
                },
                {
                    id: 's6', type: 'finding', xp: 75, ref: 's5',
                    prompt: 'Was ist hier das Problem?',
                    choices: [
                        'pki ist ein Verzeichnis, Zertifikate gehören in Dateien.',
                        'kubelet.conf darf nur von root gelesen werden, das blockiert den Kubelet.',
                        'admin.conf ist für alle lesbar, und darin steckt der Zugang als cluster-admin.',
                        'Nichts, alle Dateien gehören root.'
                    ],
                    correct: 2,
                    keywords: [['admin.conf', 'admin conf', 'kubeconfig'], ['lesbar', 'lesen', '644', 'jeder', 'alle', 'world', 'others', 'r--']],
                    hint: 'Eine Datei hat andere Rechte als ihre Nachbarn. Was steckt in ihr?',
                    hint2: 'Schau auf die Rechte von admin.conf. Darf dort „others“ lesen?',
                    deepDive: `### 1. tl;dr
\`admin.conf\` hat die Rechte \`644\`. Jeder lokale Benutzer kann die Datei lesen und ist damit Cluster-Admin. Der Sollwert ist \`600\`.
---
> **Tux-Ansage:** Ein Admin-Schlüssel, den jeder lesen darf, ist kein Schlüssel, sondern ein Aushang.
---
### 2. Deep Dive
In der Datei steckt ein Client-Zertifikat der Gruppe \`system:masters\` (ab 1.29 \`kubeadm:cluster-admins\`). Wer sie liest, kann sie mitnehmen:

\`\`\`
kubectl --kubeconfig ./admin.conf get secrets -A
\`\`\`

Eine Falle: Ein Zertifikat lässt sich nicht einfach sperren. Kubernetes kennt keine Sperrliste für Client-Zertifikate. Es bleibt gültig, bis es abläuft, meist ein Jahr. War die Datei lesbar, gehört sie als kompromittiert behandelt.

Behebung:

\`\`\`
sudo chmod 600 /etc/kubernetes/admin.conf
sudo kubeadm certs renew admin.conf
\`\`\`

Dazu prüfst du, wer Konten auf dem Node hat und ob die Datei kopiert wurde.`,
                    finding: { level: 'BEFUND', text: '`admin.conf` hat `-rw-r--r--` (644). kubeadm legt sie mit 600 an, lesbar nur für root. Die Datei enthält Zertifikat und Schlüssel der Gruppe `system:masters`, also volle Rechte im Cluster. So wird jeder lokale Benutzer auf cp-01 zum Cluster-Admin.' }
                },
                {
                    id: 's7', type: 'cmd', xp: 25,
                    prompt: 'Der Kubelet auf jedem Node nimmt Befehle auf Port 10250 entgegen. Zeig seine Konfigurationsdatei unter /var/lib/kubelet.',
                    commands: [/^(cat|less|more|head|bat|batcat|view) \/var\/lib\/kubelet\/config\.yaml$/i],
                    near: [
                        { match: /^ls( -[a-z]+)* \/var\/lib\/kubelet\/?$/i, output: 'config.yaml  cpu_manager_state  device-plugins  kubeadm-flags.env  memory_manager_state  pki  plugins  plugins_registry  pod-resources  pods', note: 'Richtige Spur. Jetzt die Konfigurationsdatei selbst anzeigen.' }
                    ],
                    hint: 'Die Datei heißt config.yaml. Zum Anzeigen genügt ein Befehl aus drei Buchstaben.',
                    hint2: 'sudo cat und dahinter der volle Pfad: /var/lib/kubelet/config.yaml.',
                    deepDive: `### 1. tl;dr
\`/var/lib/kubelet/config.yaml\` enthält die Konfiguration des Kubelets. Für die Sicherheit zählen die Blöcke \`authentication\` und \`authorization\`.
---
> **Tux-Ansage:** Der Kubelet ist der Hausmeister jedes Nodes. Prüf, wem er die Tür aufmacht.
---
### 2. Deep Dive
Der Kubelet hat eine eigene API auf Port 10250. Über sie lassen sich Logs lesen, Befehle in Pods ausführen und Pods auflisten. Wer sie unkontrolliert erreicht, braucht den API-Server nicht.

Diese Schlüssel prüfst du:

- **\`authentication.anonymous.enabled\`:** Soll \`false\`.
- **\`authentication.webhook.enabled\`:** Soll \`true\`, der API-Server prüft dann Tokens.
- **\`authorization.mode\`:** Soll \`Webhook\`, nicht \`AlwaysAllow\`.
- **\`readOnlyPort\`:** Soll \`0\`, sonst ist Port 10255 ohne Anmeldung offen.

\`\`\`
sudo grep -A3 -E 'anonymous|authorization|readOnlyPort' /var/lib/kubelet/config.yaml
\`\`\``,
                    display: 'sudo cat /var/lib/kubelet/config.yaml',
                    output: OUT.kubelet,
                    note: 'Zwei Abschnitte sind entscheidend: authentication (wer bist du?) und authorization (was darfst du?). Ganz oben steht noch ein Kommentar.'
                },
                {
                    id: 's8', type: 'finding', xp: 75, ref: 's7',
                    prompt: 'Was ist an dieser Kubelet-Konfiguration gefährlich?',
                    choices: [
                        'Der Kubelet nimmt anonyme Anfragen an und erlaubt jedem alles: Pods auflisten, Befehle in Containern ausführen.',
                        'cgroupDriver: systemd ist veraltet.',
                        'rotateCertificates: true führt dazu, dass Zertifikate verloren gehen.',
                        'Die clusterDNS-Adresse ist öffentlich erreichbar.'
                    ],
                    correct: 0,
                    keywords: [['anonym', 'anonymous', 'ohne anmeldung', 'unauthentifiziert'], ['alwaysallow', 'always allow', 'autorisierung', 'erlaubt', 'exec', '10250']],
                    hint: 'Lies authentication und authorization zusammen. Was passiert mit einer Anfrage ohne Zertifikat?',
                    hint2: 'Zwei Werte gehören zusammen: anonymous unter authentication und mode unter authorization.',
                    deepDive: `### 1. tl;dr
\`anonymous: enabled: true\` zusammen mit \`mode: AlwaysAllow\` heißt: Jeder, der Port 10250 erreicht, darf ohne Anmeldung alles. Das schließt Befehle in jedem Pod auf dem Node ein.
---
> **Tux-Ansage:** Anonym und AlwaysAllow, das ist ein Node mit Selbstbedienungstheke.
---
### 2. Deep Dive
Allein ist jede Einstellung schon schlecht, zusammen sind sie kritisch:

- **anonymous ohne AlwaysAllow:** Anfragen kommen als \`system:anonymous\` an und werden von RBAC meist abgelehnt.
- **AlwaysAllow ohne anonymous:** Nur angemeldete Clients, die dann aber alles dürfen.
- **beides:** Keine Anmeldung, keine Prüfung.

Wie leicht der Angriff ist (Beispieladresse):

\`\`\`
curl -sk https://192.0.2.20:10250/pods
curl -sk -X POST "https://192.0.2.20:10250/run/<ns>/<pod>/<container>" -d "cmd=id"
\`\`\`

Behebung in \`config.yaml\`, danach Neustart mit \`systemctl restart kubelet\`:

\`\`\`
authentication:
  anonymous:
    enabled: false
  webhook:
    enabled: true
authorization:
  mode: Webhook
\`\`\``,
                    finding: { level: 'BEFUND', text: '`anonymous.enabled: true` und `authorization.mode: AlwaysAllow` weichen vom kubeadm-Standard ab (`false` und `Webhook`). Wer Port 10250 eines Nodes erreicht, kann ohne Anmeldung Pods auflisten und Befehle in jedem Container ausführen. Dazu ist der unverschlüsselte Port 10255 offen (Standard `readOnlyPort: 0`). Laut Kommentar war das nur als Übergangslösung gedacht.' }
                }
            ]
        },
        {
            id: 't3',
            title: 'RBAC und ServiceAccounts',
            intro: 'Im Cluster entscheidet RBAC, wer was darf. Jeder Pod läuft mit einem ServiceAccount, dessen Token standardmäßig in den Pod eingehängt wird. Interessant ist, wer die mächtigste Rolle hat.',
            steps: [
                {
                    id: 's9', type: 'cmd', xp: 25,
                    prompt: 'Lass dir alle clusterweiten Rollenzuweisungen anzeigen, und zwar so, dass du auch siehst, an wen sie gehen.',
                    commands: [/^kubectl get (clusterrolebindings?|crb) (-o wide|-owide|--output[ =]wide)$/i],
                    near: [
                        { match: /^kubectl get (clusterrolebindings?|crb)$/i, output: OUT.crbShort, note: 'Hier siehst du die Rollen, aber nicht, an wen sie vergeben sind. Die breite Ausgabe zeigt Benutzer, Gruppen und ServiceAccounts.' },
                        { match: /^kubectl get (rolebindings?|rb)( .*)?$/i, output: 'No resources found in default namespace.', note: 'RoleBindings gelten nur in einem Namespace. Gesucht sind die clusterweiten Zuweisungen.' }
                    ],
                    hint: 'Der Ressourcentyp heißt ClusterRoleBinding. Für die Spalten mit den Empfängern brauchst du dieselbe Ausgabeoption wie bei den Nodes.',
                    hint2: 'kubectl get clusterrolebindings und die breite Ausgabe mit -o wide.',
                    deepDive: `### 1. tl;dr
\`kubectl get clusterrolebindings -o wide\` zeigt, welche Rolle an welche Benutzer, Gruppen und ServiceAccounts gebunden ist, und zwar clusterweit.
---
> **Tux-Ansage:** RBAC liest man von der Bindung aus, nicht von der Rolle.
---
### 2. Deep Dive
RBAC hat vier Bausteine:

- **Role:** Rechte in einem Namespace
- **ClusterRole:** Rechte im ganzen Cluster oder als Vorlage
- **RoleBinding:** bindet eine Rolle in einem Namespace
- **ClusterRoleBinding:** bindet eine ClusterRole clusterweit

Gefährlich ist vor allem \`cluster-admin\` an etwas anderes als die Admins. Gezielt suchen:

\`\`\`
kubectl get clusterrolebindings -o wide | grep cluster-admin
\`\`\`

Die Bindungen mit Präfix \`system:\` legt Kubernetes selbst an. Interessant sind die übrigen.`,
                    display: 'kubectl get clusterrolebindings -o wide',
                    output: OUT.crb,
                    note: 'Die meisten Einträge kommen von kubeadm und Flannel. Schau, welche Zuweisungen die Rolle cluster-admin haben, und an wen.'
                },
                {
                    id: 's10', type: 'finding', xp: 75, ref: 's9',
                    prompt: 'Welche Zuweisung ist hier das Problem?',
                    choices: [
                        'cluster-admin an system:masters ist zu viel.',
                        'system:public-info-viewer gibt anonymen Nutzern Zugriff auf alles.',
                        'node-agent hat eine eigene ClusterRole.',
                        'tracking-deploy gibt dem ServiceAccount default im Namespace tracking die Rolle cluster-admin.'
                    ],
                    correct: 3,
                    keywords: [['cluster-admin', 'clusteradmin', 'cluster admin', 'tracking-deploy'], ['default', 'serviceaccount', 'service account']],
                    hint: 'Zwei Zeilen haben ClusterRole/cluster-admin. Eine davon ist Standard.',
                    hint2: 'Such die Bindung, die cluster-admin an einen ServiceAccount vergibt. In welchem Namespace liegt der?',
                    deepDive: `### 1. tl;dr
\`tracking-deploy\` bindet \`cluster-admin\` an den ServiceAccount \`tracking/default\`. Jeder Pod in \`tracking\`, der keinen eigenen ServiceAccount angibt, hat damit volle Kontrolle über den Cluster.
---
> **Tux-Ansage:** Der Default-ServiceAccount mit cluster-admin ist ein Generalschlüssel unter der Fußmatte.
---
### 2. Deep Dive
Jeder Namespace hat einen ServiceAccount \`default\`. Pods ohne \`serviceAccountName\` laufen unter ihm. Das Token wird standardmäßig in den Pod eingehängt:

\`\`\`
/var/run/secrets/kubernetes.io/serviceaccount/token
\`\`\`

Wer eine Lücke in einer App in \`tracking\` findet, liest das Token und spricht damit den API-Server an. Mit \`cluster-admin\` kann er Secrets lesen und privilegierte Pods starten.

Behebung:

- Die Bindung löschen, eine eigene Rolle mit den tatsächlich nötigen Rechten anlegen.
- Einen eigenen ServiceAccount für das Deployment anlegen.
- Im Default-ServiceAccount \`automountServiceAccountToken: false\` setzen.`,
                    finding: { level: 'BEFUND', text: '`tracking-deploy` bindet `cluster-admin` an den ServiceAccount `tracking/default`. Standard ist, dass ServiceAccounts keine Rechte haben. Jeder Pod in tracking ohne eigenen ServiceAccount bekommt dieses Token eingehängt: Wer einen solchen Pod übernimmt, übernimmt den Cluster.' }
                },
                {
                    id: 's11', type: 'cmd', xp: 25,
                    prompt: 'Prüf die Gegenprobe: Lass kubectl auflisten, was dieser ServiceAccount darf, indem du dich als ihn ausgibst.',
                    commands: [/^kubectl auth can-i (?=.*--list)(?=.*--as[ =]system:serviceaccount:tracking:default\b).*$/i],
                    near: [
                        { match: /^kubectl auth can-i --list$/i, output: 'Resources   Non-Resource URLs   Resource Names   Verbs\n*.*         []                  []               [*]\n            [*]                 []               [*]', note: 'Das sind deine eigenen Rechte über die admin.conf. Gesucht sind die des ServiceAccounts, dafür gibst du dich mit --as als er aus.' }
                    ],
                    hint: 'kubectl auth can-i --list zeigt Rechte. Mit --as=system:serviceaccount:<namespace>:<name> fragst du für jemand anderen.',
                    hint2: 'kubectl auth can-i --list und dahinter mit --as der ServiceAccount in der Form system:serviceaccount:tracking:default.',
                    deepDive: `### 1. tl;dr
\`kubectl auth can-i --list --as=system:serviceaccount:tracking:default\` zeigt, was dieser ServiceAccount darf. Bei \`*.*\` und \`[*]\` darf er alles.
---
> **Tux-Ansage:** Rechte prüft man nicht auf dem Papier, sondern mit der Frage an den Cluster.
---
### 2. Deep Dive
\`--as\` nutzt Impersonation: Dein Konto fragt im Namen eines anderen. Dafür brauchst du selbst das Recht \`impersonate\`, Admins haben es.

Einzelne Fragen sind oft aussagekräftiger als die ganze Liste:

\`\`\`
kubectl auth can-i get secrets -A --as=system:serviceaccount:tracking:default
kubectl auth can-i create pods --as=system:serviceaccount:tracking:default -n kube-system
\`\`\`

Eine Falle: \`can-i --list\` kennt nur RBAC. Andere Autorisierer wie Webhooks sieht es nicht. Für ein Audit reicht das meist, weil RBAC der Standard ist.`,
                    display: 'kubectl auth can-i --list --as=system:serviceaccount:tracking:default',
                    output: OUT.canI,
                    note: '*.* mit Verb [*]: jede Ressource, jede Aktion. Der ServiceAccount darf alles, was du als Admin auch darfst.'
                }
            ]
        },
        {
            id: 't4',
            title: 'Pod-Sicherheit und Capabilities',
            intro: 'Ein Container ist nur so gut isoliert, wie sein securityContext es zulässt. Du schaust dir zwei Pods genauer an und prüfst, ob der Cluster solche Einstellungen überhaupt verhindert.',
            steps: [
                {
                    id: 's12', type: 'cmd', xp: 25,
                    prompt: 'Der node-agent läuft auf jedem Node. Zeig die vollständige Definition des Pods node-agent-7xk2p im Namespace monitoring als YAML.',
                    commands: [/^kubectl (?=.*\bget (pods?|po) node-agent-7xk2p\b)(?=.*(-n|--namespace)[ =]?monitoring\b)(?=.*(-o ?yaml|--output[ =]yaml)\b).*$/i],
                    near: [
                        { match: /^kubectl get (pods?|po) node-agent-7xk2p( -o ?yaml)?$/i, output: 'Error from server (NotFound): pods "node-agent-7xk2p" not found', note: 'kubectl sucht im Namespace default. Gib den Namespace mit an.' },
                        { match: /^kubectl describe (pods?|po) node-agent-7xk2p\b.*$/i, output: 'Name:         node-agent-7xk2p\nNamespace:    monitoring\nService Account:  node-agent\nNode:         worker-01/192.0.2.21\nStatus:       Running\n...', note: 'describe fasst zusammen und lässt den securityContext weg. Gesucht ist die vollständige Definition als YAML.' }
                    ],
                    hint: 'kubectl get pod <name> mit -n für den Namespace und -o für das Ausgabeformat YAML.',
                    hint2: 'kubectl get pod node-agent-7xk2p, dann -n monitoring und -o yaml.',
                    deepDive: `### 1. tl;dr
\`kubectl get pod node-agent-7xk2p -n monitoring -o yaml\` zeigt die vollständige Spezifikation des Pods. Für die Sicherheit zählen \`spec\` auf Pod-Ebene und \`securityContext\` je Container.
---
> **Tux-Ansage:** Ein Pod-Manifest ist ein Geständnis. Man muss es nur lesen.
---
### 2. Deep Dive
Diese Felder prüfst du:

- **Pod-Ebene:** \`hostPID\`, \`hostNetwork\`, \`hostIPC\`, \`volumes\` mit \`hostPath\`, \`serviceAccountName\`
- **Container-Ebene:** \`securityContext.privileged\`, \`capabilities.add\`, \`runAsUser\`, \`allowPrivilegeEscalation\`, \`readOnlyRootFilesystem\`

Gezielt mit jsonpath:

\`\`\`
kubectl get pod node-agent-7xk2p -n monitoring -o jsonpath='{.spec.hostPID} {.spec.containers[*].securityContext}'
\`\`\`

Agenten für Monitoring und Logs laufen oft als DaemonSet auf jedem Node. Eine Schwäche dort trifft also jeden Node gleichzeitig.`,
                    display: 'kubectl get pod node-agent-7xk2p -n monitoring -o yaml',
                    output: OUT.nodeAgent,
                    note: 'Interessant sind die Felder unter spec, die mit host beginnen, der securityContext und die volumes.'
                },
                {
                    id: 's13', type: 'finding', xp: 75, ref: 's12',
                    prompt: 'Was ist an diesem Pod gefährlich?',
                    choices: [
                        'Das Image kommt aus einer eigenen Registry.',
                        'Der Pod läuft als DaemonSet auf jedem Node.',
                        'Der Container ist privilegiert, teilt PID- und Netzwerk-Namespace mit dem Node und hat das gesamte Dateisystem des Nodes unter /host eingehängt.',
                        'Der Pod hat einen eigenen ServiceAccount.'
                    ],
                    correct: 2,
                    keywords: [['privileged', 'privilegiert', 'hostpath', 'hostpid', 'host pid', 'hostnetwork', '/host']],
                    hint: 'Zähl die Stellen, an denen der Pod die Grenze zum Node aufhebt.',
                    hint2: 'Such im YAML nach privileged, nach Feldern, die mit host beginnen, und nach einem hostPath-Volume.',
                    deepDive: `### 1. tl;dr
node-agent läuft mit \`privileged: true\`, \`hostPID\`, \`hostNetwork\` und einem \`hostPath\` auf \`/\`. Damit hat der Pod keine Isolation mehr. Wer ihn übernimmt, ist root auf dem Node.
---
> **Tux-Ansage:** Vier Schalter auf „Host“, das ist kein Pod mehr, das ist der Node selbst.
---
### 2. Deep Dive
Jeder Schalter einzeln:

- **\`privileged\`:** alle Capabilities, alle Geräte, kein seccomp
- **\`hostPID\`:** sieht alle Prozesse des Nodes, \`nsenter -t 1\` führt in den Host
- **\`hostNetwork\`:** nutzt das Netz des Nodes, erreicht also auch localhost-Dienste wie den Kubelet
- **\`hostPath: /\`:** das ganze Dateisystem des Nodes, auch Kubelet-Zugangsdaten

Ein Ausbruch braucht eine Zeile:

\`\`\`
chroot /host sh          # wenn / unter /host eingehängt ist
\`\`\`

Von dort liest ein Angreifer \`/etc/kubernetes/kubelet.conf\` und arbeitet sich weiter vor. Für Monitoring reichen meist schreibgeschützte hostPath-Mounts auf einzelne Pfade wie \`/proc\` und \`/sys\`.`,
                    finding: { level: 'BEFUND', text: 'Standard ist ein unprivilegierter Container mit eigenen Namespaces. node-agent hat `privileged: true`, `hostPID: true`, `hostNetwork: true` und `hostPath: /` unter `/host`. Damit ist er root auf dem Node, und das auf jedem Node, weil er als DaemonSet läuft. Dazu nutzt er das Image-Tag `latest`.' }
                },
                {
                    id: 's14', type: 'cmd', xp: 25,
                    prompt: 'Jetzt die Anwendung selbst: Zeig die Definition des Pods api-7c5d9b6f8-h2lkp im Namespace tracking als YAML.',
                    commands: [/^kubectl (?=.*\bget (pods?|po) api-7c5d9b6f8-h2lkp\b)(?=.*(-n|--namespace)[ =]?tracking\b)(?=.*(-o ?yaml|--output[ =]yaml)\b).*$/i],
                    near: [
                        { match: /^kubectl get (pods?|po) api-7c5d9b6f8-h2lkp( -o ?yaml)?$/i, output: 'Error from server (NotFound): pods "api-7c5d9b6f8-h2lkp" not found', note: 'kubectl sucht im Namespace default. Gib den Namespace mit an.' }
                    ],
                    hint: 'Wie eben, nur anderer Pod und anderer Namespace.',
                    hint2: 'kubectl get pod api-7c5d9b6f8-h2lkp, dann -n tracking und -o yaml.',
                    deepDive: `### 1. tl;dr
\`kubectl get pod api-7c5d9b6f8-h2lkp -n tracking -o yaml\` zeigt die Spezifikation des Pods api. Vergleiche den \`securityContext\` mit dem, was eine Web-API braucht: fast nichts.
---
> **Tux-Ansage:** Eine API braucht einen Port, keine Superkräfte.
---
### 2. Deep Dive
Bei vielen Pods hilft eine Übersicht in einer Zeile pro Pod:

\`\`\`
kubectl get pods -A -o custom-columns=\\
'NS:.metadata.namespace,POD:.metadata.name,PRIV:.spec.containers[*].securityContext.privileged,CAPS:.spec.containers[*].securityContext.capabilities.add'
\`\`\`

So siehst du auf einen Blick, welcher Pod aus der Reihe fällt.`,
                    display: 'kubectl get pod api-7c5d9b6f8-h2lkp -n tracking -o yaml',
                    output: OUT.api,
                    note: 'Der api-Pod nutzt einen eigenen ServiceAccount. Schau dir den securityContext des Containers genau an, und auch, was unter env steht.'
                },
                {
                    id: 's15', type: 'finding', xp: 75, ref: 's14',
                    prompt: 'Was ist am securityContext von api das Problem?',
                    choices: [
                        'containerPort 8080 ist ein privilegierter Port.',
                        'resources: {} verhindert, dass der Pod startet.',
                        'Der Container bekommt zusätzlich die Capabilities SYS_ADMIN und NET_ADMIN und läuft als root.',
                        'allowPrivilegeEscalation gibt es in Kubernetes nicht.'
                    ],
                    correct: 2,
                    keywords: [['sys_admin', 'sys admin', 'sysadmin', 'cap_sys_admin', 'capabilit', 'net_admin']],
                    hint: 'Schau auf capabilities.add. Welche dieser Rechte gehören nicht zum Standardsatz der Runtime?',
                    hint2: 'Unter capabilities.add stehen zwei Einträge. Gehören sie zum Standardsatz der Runtime?',
                    deepDive: `### 1. tl;dr
api hat \`SYS_ADMIN\` und \`NET_ADMIN\` dazubekommen. Beides gehört nicht zum Standard. \`SYS_ADMIN\` ermöglicht \`mount\` und Ausbrüche, \`NET_ADMIN\` erlaubt Eingriffe in Routing und Firewall des Pods.
---
> **Tux-Ansage:** Wer Admin-Capabilities verteilt, verteilt Ausbruchswerkzeug.
---
### 2. Deep Dive
Was die beiden Capabilities erlauben:

- **\`SYS_ADMIN\`:** mount, Namespaces, viele Kernel-Schnittstellen. Gilt als „das neue root“.
- **\`NET_ADMIN\`:** Routen, iptables, Schnittstellen im Netz-Namespace des Pods. Zusammen mit \`hostNetwork\` auch auf dem Node.

Gute Praxis im Manifest:

\`\`\`
securityContext:
  allowPrivilegeEscalation: false
  runAsNonRoot: true
  capabilities:
    drop: ["ALL"]
    add: ["NET_BIND_SERVICE"]   # nur wenn wirklich nötig
\`\`\`

Pod Security Standard \`restricted\` erzwingt genau das.`,
                    finding: { level: 'BEFUND', text: 'containerd gibt Containern einen Standardsatz von 14 Capabilities, `SYS_ADMIN` und `NET_ADMIN` gehören nicht dazu. `SYS_ADMIN` erlaubt unter anderem mount und ist ein bekannter Ausbruchsweg. Dazu `runAsUser: 0` und `allowPrivilegeEscalation: true`. Empfohlen ist `capabilities.drop: [ALL]`, `runAsNonRoot: true` und `allowPrivilegeEscalation: false`.' }
                },
                {
                    id: 's16', type: 'cmd', xp: 25,
                    prompt: 'Warum hat der Cluster solche Pods überhaupt angenommen? Pod Security Admission wird über Labels an den Namespaces gesteuert. Zeig alle Namespaces mit ihren Labels.',
                    commands: [/^kubectl get (ns|namespaces?)\b(?=.*--show-labels\b).*$/i],
                    near: [
                        { match: /^kubectl get (ns|namespaces?)$/i, output: 'NAME              STATUS   AGE\ndefault           Active   412d\nkube-flannel      Active   412d\nkube-node-lease   Active   412d\nkube-public       Active   412d\nkube-system       Active   412d\nmonitoring        Active   405d\ntracking          Active   298d', note: 'Die Labels fehlen in der Ausgabe. Es gibt eine Option, die sie mit anzeigt.' }
                    ],
                    hint: 'kubectl get namespaces mit einer Option, die wörtlich sagt, was sie tut: Labels zeigen.',
                    hint2: 'kubectl get namespaces und dahinter --show-labels.',
                    deepDive: `### 1. tl;dr
\`kubectl get namespaces --show-labels\` zeigt die Labels jedes Namespaces. Pod Security Admission liest seine Vorgaben aus Labels der Form \`pod-security.kubernetes.io/…\`.
---
> **Tux-Ansage:** Ohne Label gibt es keinen Türsteher.
---
### 2. Deep Dive
Pod Security Admission (PSA) ist seit 1.25 fest eingebaut und ersetzt die alten PodSecurityPolicies. Sie kennt drei Stufen:

- **privileged:** keine Einschränkung
- **baseline:** verbietet bekannte Ausbrüche wie privileged und hostPID
- **restricted:** zusätzlich kein root, alle Capabilities weg

Und drei Modi:

- **enforce:** lehnt Pods ab
- **audit:** schreibt ins Audit-Log
- **warn:** warnt beim Anlegen

\`\`\`
kubectl get ns -L pod-security.kubernetes.io/enforce
\`\`\``,
                    display: 'kubectl get namespaces --show-labels',
                    output: OUT.ns,
                    note: 'Nur kube-flannel hat ein Label pod-security.kubernetes.io/enforce, und zwar mit dem Wert privileged. Flannel braucht das für sein Netz.'
                },
                {
                    id: 's17', type: 'finding', xp: 50, ref: 's16',
                    prompt: 'Was bedeutet das für tracking und monitoring?',
                    choices: [
                        'Ohne enforce-Label setzt Pod Security Admission keine Regeln durch, jeder Pod wird angenommen.',
                        'Ohne Label dürfen dort keine Pods starten.',
                        'Das Label team=logistik ersetzt die Pod-Security-Regeln.',
                        'Labels haben auf die Sicherheit keinen Einfluss.'
                    ],
                    correct: 0,
                    keywords: [['pod-security', 'pod security', 'pss', 'psa', 'enforce', 'admission', 'ohne label', 'kein label', 'fehlende label', 'fehlendes label', 'label fehl', 'labels fehl', 'fehlt das label', 'fehlen die label', 'jeder pod', 'alle pods', 'keine regel']],
                    reject: ['keine pods', 'ersetzt', 'keinen einfluss'],
                    hint: 'Was gilt in einem Namespace, in dem kein enforce-Label gesetzt ist?',
                    hint2: 'Such nach einem Label mit pod-security und enforce. Hat irgendein Namespace eins?',
                    deepDive: `### 1. tl;dr
Kein Namespace hat ein Label \`pod-security.kubernetes.io/enforce\`. Damit lässt der Cluster jeden Pod zu, auch privilegierte. Ohne clusterweite Vorgabe gilt \`privileged\`.
---
> **Tux-Ansage:** Kein enforce heißt: Jeder Pod kommt rein, auch der mit der Brechstange.
---
### 2. Deep Dive
Einführung ohne Ausfall, in drei Schritten:

\`\`\`
# 1. erst nur warnen und protokollieren
kubectl label ns tracking pod-security.kubernetes.io/warn=baseline \\
  pod-security.kubernetes.io/audit=baseline

# 2. Probelauf: was würde abgelehnt?
kubectl label --dry-run=server --overwrite ns tracking \\
  pod-security.kubernetes.io/enforce=baseline

# 3. erzwingen
kubectl label ns tracking pod-security.kubernetes.io/enforce=baseline
\`\`\`

Eine Falle: \`enforce\` wirkt nur beim Anlegen. Bereits laufende Pods bleiben. Erst beim nächsten Neustart werden sie abgelehnt, oft zur falschen Zeit. Deshalb ist Schritt 2 Pflicht.

Systempods wie node-agent brauchen eventuell \`privileged\`. Solche Ausnahmen kommen in einen eigenen Namespace und werden begründet.`,
                    finding: { level: 'PRÜFEN', text: 'Ohne Label `pod-security.kubernetes.io/enforce` gilt Pod Security Admission im Standard als `privileged`, also ohne Einschränkung. Das ist zwar der Standard, erklärt aber, warum node-agent und api so laufen dürfen. Für tracking ist `restricted` zu prüfen, für monitoring mindestens `baseline` mit begründeter Ausnahme.' }
                }
            ]
        },
        {
            id: 't5',
            title: 'Netzwerk und Secrets',
            intro: 'Zum Schluss die Wege ins Netz: Welche Dienste sind von außen erreichbar, wer darf mit wem sprechen, und wo liegen die Zugangsdaten?',
            steps: [
                {
                    id: 's18', type: 'cmd', xp: 25,
                    prompt: 'Welche Services gibt es im Namespace tracking, und wie sind sie erreichbar?',
                    commands: [/^kubectl (?=.*\bget (svc|services?)\b)(?=.*(-n|--namespace)[ =]?tracking\b).*$/i],
                    near: [
                        { match: /^kubectl get (svc|services?)$/i, output: 'NAME         TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)   AGE\nkubernetes   ClusterIP   198.51.100.1   <none>        443/TCP   412d', note: 'Das ist nur der Namespace default. Gesucht ist tracking.' }
                    ],
                    hint: 'kubectl get mit dem Kurznamen für Services, drei Buchstaben, und dem Namespace.',
                    hint2: 'kubectl get svc und dahinter -n tracking.',
                    deepDive: `### 1. tl;dr
\`kubectl get svc -n tracking\` listet die Services des Namespaces mit Typ, Cluster-IP und Ports. Der Typ entscheidet, ob ein Dienst nur im Cluster oder auch von außen erreichbar ist.
---
> **Tux-Ansage:** Jeder Service ist eine Tür. Zähl die Türen nach außen.
---
### 2. Deep Dive
Die Typen im Überblick:

- **ClusterIP:** nur im Cluster erreichbar (Standard)
- **NodePort:** auf jedem Node auf einem Port von 30000 bis 32767 erreichbar
- **LoadBalancer:** zusätzlich über einen externen Load Balancer
- **ExternalName:** nur ein DNS-Alias

Gezielt nach außen gerichtete Services suchen:

\`\`\`
kubectl get svc -A | grep -E 'NodePort|LoadBalancer'
\`\`\``,
                    display: 'kubectl get svc -n tracking',
                    output: OUT.svc,
                    note: 'Achte auf die Spalte TYPE. ClusterIP ist nur im Cluster erreichbar, NodePort und LoadBalancer auch von außen.'
                },
                {
                    id: 's19', type: 'cmd', xp: 25,
                    prompt: 'Gibt es NetworkPolicies, die den Verkehr zwischen den Pods einschränken? Such in allen Namespaces.',
                    commands: [/^kubectl (?=.*\bget (networkpolic(y|ies)|netpol)\b)(?=.*(-A|--all-namespaces)\b).*$/i],
                    near: [
                        { match: /^kubectl get (networkpolic(y|ies)|netpol)$/i, output: 'No resources found in default namespace.', note: 'Nur der Namespace default. Such in allen Namespaces, wie bei den Pods.' }
                    ],
                    hint: 'Der Ressourcentyp heißt NetworkPolicy, kurz netpol. Für alle Namespaces kennst du die Option schon.',
                    hint2: 'Gesucht ist eine Ressource, die den Verkehr zwischen Pods regelt. Frag den Cluster mit get, ob es welche gibt.',
                    deepDive: `### 1. tl;dr
\`kubectl get networkpolicy -A\` liefert nichts. Ohne NetworkPolicy darf jeder Pod jeden anderen Pod erreichen, über alle Namespaces hinweg.
---
> **Tux-Ansage:** Ein flaches Netz ist für Angreifer eine Autobahn ohne Ausfahrt.
---
### 2. Deep Dive
Kubernetes erlaubt im Standard allen Verkehr. NetworkPolicies kehren das um, sobald eine Policy einen Pod auswählt. Ein bewährter Start ist „deny all“ je Namespace:

\`\`\`
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny
  namespace: tracking
spec:
  podSelector: {}
  policyTypes: ["Ingress", "Egress"]
\`\`\`

Danach gibst du gezielt frei, was nötig ist, etwa frontend zu api und api zu postgres. DNS zu \`kube-system\` nicht vergessen.

Eine Falle: Policies wirken nur, wenn das CNI-Plugin sie umsetzt. Calico und Cilium tun das, einfaches flannel nicht. Ohne passendes CNI legst du Policies an, die nichts tun.`,
                    display: 'kubectl get networkpolicy -A',
                    output: 'No resources found',
                    note: 'Keine einzige NetworkPolicy. Im Standard darf jeder Pod mit jedem sprechen. Flannel würde Policies ohnehin nicht durchsetzen, dafür braucht es ein CNI wie Calico oder Cilium.'
                },
                {
                    id: 's20', type: 'finding', xp: 75, ref: 's18',
                    prompt: 'Welcher Service ist hier das Problem?',
                    choices: [
                        'api, weil ClusterIP veraltet ist.',
                        'frontend, weil ein Webshop nicht von außen erreichbar sein darf.',
                        'postgres ist als NodePort auf Port 31432 jedes Nodes erreichbar.',
                        'Keiner, die Ports sind über 30000 und damit sicher.'
                    ],
                    correct: 2,
                    keywords: [['postgres', 'datenbank', 'db'], ['nodeport', 'node port', '31432', 'von aussen', 'extern', 'erreichbar']],
                    hint: 'Welcher Dienst muss nur von der api erreichbar sein, ist aber vom Node aus offen?',
                    hint2: 'Such in der Liste nach dem Typ NodePort. Welcher Dienst steckt hinter Port 5432?',
                    deepDive: `### 1. tl;dr
postgres ist als NodePort auf \`31432\` veröffentlicht. Damit ist die Datenbank auf jedem Node von außen erreichbar, nicht nur für die API im Cluster.
---
> **Tux-Ansage:** Eine Datenbank am NodePort ist ein Tresor mit Schaufenster.
---
### 2. Deep Dive
Ein NodePort öffnet den Port auf **allen** Nodes, auch auf solchen, auf denen kein postgres-Pod läuft. kube-proxy leitet weiter.

Prüfen (Beispieladresse):

\`\`\`
kubectl get svc postgres -n tracking -o yaml
nc -vz 192.0.2.20 31432
\`\`\`

Behebung: den Typ auf \`ClusterIP\` ändern. Die API erreicht die Datenbank dann weiter über den Service-Namen, zum Beispiel \`postgres.tracking.svc\`. Braucht ein Admin Zugriff von außen, nimmt er \`kubectl port-forward\` statt eines offenen Ports.`,
                    finding: { level: 'BEFUND', text: 'Standard für interne Dienste ist `ClusterIP`. `postgres` ist als `NodePort` auf Port 31432 jedes Nodes offen. Da es keine NetworkPolicy gibt und Flannel keine durchsetzt, erreicht jeder Pod und jeder, der die Nodes erreicht, die Datenbank direkt.' }
                },
                {
                    id: 's21', type: 'finding', xp: 75, ref: 's14',
                    prompt: 'Zurück zur Definition von api: Was gehört dort nicht hinein?',
                    choices: [
                        'DB_HOST, weil der Service-Name nicht im Pod stehen darf.',
                        'Das Datenbankpasswort steht als Klartext im Pod-Manifest.',
                        'DB_USER, weil Benutzernamen geheim sind.',
                        'Nichts, Umgebungsvariablen sind der vorgesehene Weg für Passwörter.'
                    ],
                    correct: 1,
                    keywords: [['db_password', 'passwort', 'password', 'kennwort', 'klartext', 'secret']],
                    hint: 'Schau unter env. Wer kann ein Pod-Manifest lesen?',
                    hint2: 'Schau im YAML des Pods api unter env. Steht dort ein Passwort als value statt als Verweis auf ein Secret?',
                    deepDive: `### 1. tl;dr
\`DB_PASSWORD\` steht im Klartext als \`value\` im Manifest. Jeder, der den Pod lesen darf, sieht das Passwort, und es liegt in Git, Helm-Werten und Logs.
---
> **Tux-Ansage:** Ein Passwort im Manifest ist ein Passwort im Klartext, egal wie gut das Repo bewacht ist.
---
### 2. Deep Dive
Besser ist ein Verweis auf ein Secret:

\`\`\`
env:
  - name: DB_PASSWORD
    valueFrom:
      secretKeyRef:
        name: postgres-credentials
        key: password
\`\`\`

Eine Falle: Secrets sind nur Base64-kodiert, nicht verschlüsselt. Damit sie wirklich geschützt sind, braucht es:

- **RBAC:** Nur wer muss, darf \`get secrets\`.
- **Verschlüsselung in etcd:** per \`EncryptionConfiguration\` am API-Server.
- **Externe Verwaltung:** zum Beispiel Vault oder External Secrets.

Das alte Passwort gilt als bekannt und wird gewechselt.`,
                    finding: { level: 'BEFUND', text: '`DB_PASSWORD` steht mit `value:` im Klartext im Manifest. Jeder mit Leserechten auf Pods, Deployments oder das Git-Repo sieht es. Vorgesehen ist ein Secret mit `valueFrom.secretKeyRef`. Auch dann ist zu prüfen, ob der API-Server mit `--encryption-provider-config` läuft, sonst liegen Secrets in etcd nur base64-kodiert.' }
                }
            ]
        },
        {
            id: 't6',
            title: 'Bewertung',
            intro: '16:59 Uhr. Noch eine Minute, dann ist das Konto gesperrt. Jonas will nur eins wissen: Wo fangen wir an?',
            steps: [
                {
                    id: 's22', type: 'finding', xp: 100,
                    prompt: 'Über welchen Pod führt der kürzeste Weg von einem Angriff aus dem Internet zur Übernahme des gesamten Clusters?',
                    choices: ['frontend', 'api', 'postgres', 'node-agent'],
                    correct: 0,
                    keywords: [['frontend']],
                    hint: 'Welcher Pod ist aus dem Internet erreichbar und läuft mit dem ServiceAccount, dem du in Aufgabe 3 begegnet bist?',
                    hint2: 'Der Weg beginnt dort, wo ein Angreifer von außen zuerst ankommt. Welcher Pod nimmt Anfragen aus dem Internet an?',
                    deepDive: `### 1. tl;dr
Der kürzeste Weg beginnt beim frontend: Lücke in der App, dann das Token von \`tracking/default\` mit \`cluster-admin\`. Von dort führt ein Schritt zu allen Secrets und privilegierten Pods. Ohne NetworkPolicy steht zusätzlich die Datenbank offen.
---
> **Tux-Ansage:** Ein guter Bericht erzählt den Angriff, bevor ihn jemand anders erzählt.
---
### 2. Deep Dive
Für die Reihenfolge im Bericht zählen zwei Fragen:

- **Erreichbarkeit:** Wie leicht kommt ein Angreifer an den Startpunkt?
- **Wirkung:** Wie weit kommt er von dort?

Der Weg von außen:

1. **frontend** ist aus dem Internet erreichbar. Eine Lücke dort gibt eine Shell im Pod.
2. Der Pod läuft in \`tracking\` mit dem Default-ServiceAccount. Sein Token ist eingehängt.
3. Das Token hat \`cluster-admin\`. Ab hier gehört dem Angreifer der Cluster.

Weitere Wege, die einzeln schon reichen:

- **Kubelet anonym:** Wer Port 10250 erreicht, führt Befehle in jedem Pod aus.
- **admin.conf lesbar:** Ein lokales Konto auf dem Node genügt.
- **postgres am NodePort:** mit dem Passwort aus dem Manifest direkt an die Daten.

Die kleinste wirksame Maßnahme kommt zuerst: die Bindung \`tracking-deploy\` löschen. Das schneidet den kürzesten Weg ab.
---
### 3. Schaubild
\`\`\`
Internet --> frontend (Lücke)
                |
                v
  Token tracking/default --> cluster-admin
                |
                v
  Secrets, privilegierte Pods --> Nodes
\`\`\``,
                    finding: { level: 'BEFUND', text: 'frontend ist über den LoadBalancer aus dem Internet erreichbar und läuft ohne eigenen ServiceAccount, also mit `tracking/default`. Dessen Token ist eingehängt und hat `cluster-admin`. Eine Lücke in der Webanwendung genügt, um den Cluster zu übernehmen. Priorität 1: die Bindung `tracking-deploy` entfernen und `automountServiceAccountToken: false` setzen. Gleich danach: Kubelet-Konfiguration und Rechte von `admin.conf` zurück auf den Standard.' }
                }
            ]
        }
    ]
};
