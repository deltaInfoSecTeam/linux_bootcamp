// Demo-Flotte für den Raum "EOL-Audit: Mission Altbestand".
// Neun fiktive Hosts, alle Daten sind Beispiele. Zwei Ausgaben aus derselben Quelle:
//   toScan()        – alle Hosts im eolstat-Scanformat (#eolstat-scan 1), als Datei zum Herunterladen
//   targets()       – Zielliste wie ein Prüfserver (GET /api/targets)
//   toResults(host) – gesammelte Ausgaben wie ein Prüfserver (GET /api/results/<host>)
// Das Scan-Datum ist immer heute, sonst stuft eolstat die Daten als veraltet ein.

const OS = {
    deb12: { PRETTY_NAME: 'Debian GNU/Linux 12 (bookworm)', NAME: 'Debian GNU/Linux', VERSION_ID: '12', VERSION: '12 (bookworm)', VERSION_CODENAME: 'bookworm', ID: 'debian' },
    deb11: { PRETTY_NAME: 'Debian GNU/Linux 11 (bullseye)', NAME: 'Debian GNU/Linux', VERSION_ID: '11', VERSION: '11 (bullseye)', VERSION_CODENAME: 'bullseye', ID: 'debian' },
    deb10: { PRETTY_NAME: 'Debian GNU/Linux 10 (buster)', NAME: 'Debian GNU/Linux', VERSION_ID: '10', VERSION: '10 (buster)', VERSION_CODENAME: 'buster', ID: 'debian' },
    ubu2204: { PRETTY_NAME: 'Ubuntu 22.04.5 LTS', NAME: 'Ubuntu', VERSION_ID: '22.04', VERSION: '22.04.5 LTS (Jammy Jellyfish)', VERSION_CODENAME: 'jammy', ID: 'ubuntu', ID_LIKE: 'debian', UBUNTU_CODENAME: 'jammy' },
    ubu1804: { PRETTY_NAME: 'Ubuntu 18.04.6 LTS', NAME: 'Ubuntu', VERSION_ID: '18.04', VERSION: '18.04.6 LTS (Bionic Beaver)', VERSION_CODENAME: 'bionic', ID: 'ubuntu', ID_LIKE: 'debian', UBUNTU_CODENAME: 'bionic' },
    centos7: { PRETTY_NAME: 'CentOS Linux 7 (Core)', NAME: 'CentOS Linux', VERSION_ID: '7', VERSION: '7 (Core)', ID: 'centos', ID_LIKE: 'rhel fedora' },
    rhel8: { PRETTY_NAME: 'Red Hat Enterprise Linux 8.10 (Ootpa)', NAME: 'Red Hat Enterprise Linux', VERSION_ID: '8.10', VERSION: '8.10 (Ootpa)', ID: 'rhel', ID_LIKE: 'fedora' },
};

// pkgs: [Name, Version, Herkunft (distro|vendor), apt-Suite bzw. rpm-Architektur]
// ports: [Protokoll, Adresse:Port, Prozess]
const HOSTS = [
    {
        name: 'portal-01', os: OS.deb12, kernel: '6.1.0-28-amd64', mgr: 'dpkg',
        pkgs: [['apache2', '2.4.49-1', 'vendor', 'legacy-web'], ['apache2-bin', '2.4.49-1', 'vendor', 'legacy-web'], ['openssl', '3.0.15-1~deb12u1', 'distro', 'bookworm-security']],
        ports: [['tcp', '0.0.0.0:443', 'apache2'], ['tcp', '0.0.0.0:80', 'apache2'], ['tcp', '0.0.0.0:22', 'sshd']],
        procs: ['apache2', 'cron', 'sshd', 'systemd'], upd: [2, 0, []],
    },
    {
        name: 'portal-02', os: OS.deb11, kernel: '5.10.0-33-amd64', mgr: 'dpkg',
        pkgs: [['apache2', '2.4.49-1+deb11u3', 'distro', 'bullseye-security'], ['apache2-bin', '2.4.49-1+deb11u3', 'distro', 'bullseye-security'], ['openssl', '1.1.1w-0+deb11u2', 'distro', 'bullseye-security']],
        ports: [['tcp', '0.0.0.0:443', 'apache2'], ['tcp', '0.0.0.0:22', 'sshd']],
        procs: ['apache2', 'cron', 'sshd', 'systemd'], upd: [0, 0, []],
    },
    {
        name: 'app-01', os: OS.ubu2204, kernel: '5.15.0-127-generic', mgr: 'dpkg',
        pkgs: [['tomcat9', '9.0.30-1', 'vendor', 'tomcat-legacy'], ['openssl', '3.0.2-0ubuntu1.18', 'distro', 'jammy-security']],
        ports: [['tcp', '0.0.0.0:8080', 'java'], ['tcp', '0.0.0.0:8009', 'java'], ['tcp', '0.0.0.0:22', 'sshd']],
        procs: ['cron', 'java', 'sshd', 'systemd'], upd: [4, 1, ['libssl3']],
    },
    {
        name: 'app-02', os: OS.deb12, kernel: '6.1.0-28-amd64', mgr: 'dpkg',
        pkgs: [['tomcat9', '9.0.30-1', 'vendor', 'tomcat-legacy'], ['openssl', '3.0.15-1~deb12u1', 'distro', 'bookworm-security']],
        ports: [['tcp', '127.0.0.1:8080', 'java'], ['tcp', '0.0.0.0:22', 'sshd']],
        procs: ['cron', 'java', 'sshd', 'systemd'], upd: [0, 0, []],
    },
    {
        name: 'vpn-gw', os: OS.centos7, kernel: '3.10.0-1160.119.1.el7.x86_64', mgr: 'rpm',
        pkgs: [['openssl', '1.0.1f-1', 'vendor', 'x86_64']],
        ports: [['tcp', '0.0.0.0:443', 'stunnel'], ['tcp', '0.0.0.0:22', 'sshd']],
        procs: ['crond', 'sshd', 'stunnel', 'systemd'], upd: [0, 0, []],
    },
    {
        name: 'files-01', os: OS.ubu1804, kernel: '4.15.0-213-generic', mgr: 'dpkg',
        pkgs: [['apache2', '2.4.29-1ubuntu4.27', 'distro', 'bionic-security'], ['apache2-bin', '2.4.29-1ubuntu4.27', 'distro', 'bionic-security'], ['openssl', '1.1.1-1ubuntu2.1~18.04.23', 'distro', 'bionic-security']],
        ports: [['tcp', '0.0.0.0:445', 'smbd'], ['tcp', '127.0.0.1:80', 'apache2'], ['tcp', '0.0.0.0:22', 'sshd']],
        procs: ['apache2', 'cron', 'smbd', 'sshd', 'systemd'], upd: [0, 0, []],
    },
    {
        name: 'db-01', os: OS.rhel8, kernel: '4.18.0-553.30.1.el8_10.x86_64', mgr: 'rpm',
        pkgs: [['openssl', '1.1.1k-14.el8_10', 'distro', 'x86_64'], ['openssl-libs', '1.1.1k-14.el8_10', 'distro', 'x86_64']],
        ports: [['tcp', '127.0.0.1:5432', 'postgres'], ['tcp', '0.0.0.0:22', 'sshd']],
        procs: ['crond', 'postgres', 'sshd', 'systemd'], upd: [0, 0, []],
    },
    {
        name: 'mail-01', os: OS.deb10, kernel: '4.19.0-27-amd64', mgr: 'dpkg',
        pkgs: [['nginx', '1.14.2-2+deb10u5', 'distro', 'buster-security'], ['openssl', '1.1.1n-0+deb10u6', 'distro', 'buster-security']],
        ports: [['tcp', '0.0.0.0:25', 'master'], ['tcp', '0.0.0.0:443', 'nginx'], ['tcp', '0.0.0.0:22', 'sshd']],
        procs: ['cron', 'master', 'nginx', 'sshd', 'systemd'], upd: [0, 0, []],
    },
    {
        name: 'build-01', os: OS.deb12, kernel: '6.1.0-28-amd64', mgr: 'dpkg',
        pkgs: [['apache2', '2.4.62-1~deb12u2', 'distro', 'bookworm-security'], ['apache2-bin', '2.4.62-1~deb12u2', 'distro', 'bookworm-security'], ['nginx', '1.22.1-9', 'distro', 'bookworm'], ['openssl', '3.0.15-1~deb12u1', 'distro', 'bookworm-security']],
        ports: [['tcp', '127.0.0.1:80', 'apache2'], ['tcp', '127.0.0.1:8081', 'nginx'], ['tcp', '0.0.0.0:22', 'sshd']],
        procs: ['apache2', 'cron', 'nginx', 'sshd', 'systemd'], upd: [1, 0, []],
    },
];
// Ziel ohne Daten, auf dem Prüfserver ausgeschlossen: eolstat soll es nicht anbieten
const EXCLUDED = [{ hostname: 'drucker-3og', excluded: true, os_distro: '', progress_message: 'ausgeschlossen' }];

const today = () => new Date().toISOString().slice(0, 19);
const q = v => /^[A-Za-z0-9._-]+$/.test(v) ? v : JSON.stringify(v);
const osLines = os => Object.entries(os).map(([k, v]) => `${k}=${q(v)}`);
let pid = 812;
const users = p => `users:(("${p}",pid=${pid++},fd=4))`;

// Alle Hosts im Scanformat von eolstat-collect.sh
function toScan() {
    const date = today();
    return HOSTS.map(h => {
        const o = ['#eolstat-scan 1', `meta target pruefer@${h.name}`, `meta host ${h.name}`, `meta date ${date}`,
            `meta kernel ${h.kernel}`, 'meta arch x86_64', 'meta source eolstat-collect'];
        osLines(h.os).forEach(l => o.push('osr ' + l));
        o.push('pkgmgr ' + h.mgr);
        h.pkgs.forEach(([n, v, org]) => o.push(`pkg\t${n}\t${v}\t${org}\t`));
        h.ports.forEach(([pr, a, p]) => o.push(`port\t${pr}\t${a}\t ${users(p)}`));
        h.procs.forEach(p => o.push('proc ' + p));
        const [total, sec, list] = h.upd;
        o.push(`upd source ${h.mgr === 'rpm' ? 'yum' : 'apt'}`, `upd total ${total}`, `upd security ${sec}`);
        list.forEach(p => o.push('updpkg ' + p));
        o.push('#end');
        return o.join('\n');
    }).join('\n\n') + '\n';
}

function targets() {
    return HOSTS.map(h => ({ hostname: h.name, excluded: false, os_distro: h.os.PRETTY_NAME, progress_message: 'Sammeln abgeschlossen' })).concat(EXCLUDED);
}

// Eine gesammelte Datei so verpackt, wie der Prüfserver sie in "actual" liefert
const coll = (file, cmd, out) => ({
    check_type: 'output_collector',
    expected: `(output collected -> ${file})`,
    actual: `[Command]\n${cmd}\n\n[stdout]\n${out}\n[stderr]\n`,
});

function toResults(name) {
    const h = HOSTS.find(x => x.name === name);
    if (!h) return null;
    const R = [
        coll('hostname.txt', 'hostnamectl', `   Static hostname: ${h.name}\n         Icon name: computer-vm\n  Operating System: ${h.os.PRETTY_NAME}\n            Kernel: Linux ${h.kernel}`),
        coll('kernel_info.txt', 'uname -a', `--- uname -a ---\nLinux ${h.name} ${h.kernel} #1 SMP x86_64 GNU/Linux`),
        coll('os_release.txt', 'cat /etc/os-release', osLines(h.os).join('\n')),
    ];
    if (h.mgr === 'dpkg') {
        R.push(coll('dpkg_packages.txt', 'dpkg -l', ['Desired=Unknown/Install/Remove/Purge/Hold', '||/ Name  Version  Architecture  Description']
            .concat(h.pkgs.map(([n, v]) => `ii  ${n}  ${v}  amd64  ${n}`)).join('\n')));
        R.push(coll('apt_installed_packages.txt', 'apt list --installed', ['Listing...']
            .concat(h.pkgs.map(([n, v, , s]) => `${n}/${s},now ${v} amd64 [installed]`)).join('\n')));
    } else {
        R.push(coll('rpm_packages.txt', 'rpm -qa', h.pkgs.map(([n, v, , a]) => `${n}-${v}.${a}`).join('\n')));
    }
    R.push(coll('listening_ports.txt', 'ss -tulpn', ['Netid State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process']
        .concat(h.ports.map(([pr, a, p]) => `${pr}   LISTEN 0      128    ${a}    0.0.0.0:*    ${users(p)}`)).join('\n')));
    R.push(coll('processes.txt', 'ps auxf', ['USER PID %CPU %MEM VSZ RSS TTY STAT START TIME COMMAND']
        .concat(h.procs.map((p, i) => `root ${100 + i} 0.0 0.1 10000 5000 ? Ss 08:00 0:00 /usr/sbin/${p}`)).join('\n')));
    const [total, sec, list] = h.upd;
    if (h.mgr === 'dpkg') {
        const inst = n => `Inst ${n} [1.0] (1.1 Demo:${h.os.VERSION_CODENAME}-security [amd64])`;
        const all = list.concat(Array.from({ length: total - list.length }, (_, i) => `paket${i + 1}`));
        R.push(coll('pending_updates.txt', 'apt-get -s upgrade', `--- pending upgrades ---\n${all.map(inst).join('\n')}\n--- security pocket ---\n${list.map(inst).join('\n')}\n--- reboot required ---\nno reboot required`));
    }
    return R;
}

module.exports = { HOSTS, toScan, targets, toResults };
