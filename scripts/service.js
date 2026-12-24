const fs = require("node:fs");
const path = require("node:path");
const { spawn, spawnSync } = require("node:child_process");
const { networkInterfaces } = require("node:os");
const ensureDependencies = require("./ensure-dependencies");
const role = process.argv[2];
const mode = process.argv[3];
const isWindows = process.platform === "win32";

function getLanAddress() {
    if (isWindows) {
        const command = "$route = Get-NetRoute -DestinationPrefix '0.0.0.0/0' -ErrorAction SilentlyContinue | Sort-Object RouteMetric | Select-Object -First 1; if ($route) { Get-NetIPAddress -InterfaceIndex $route.InterfaceIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notlike '169.254.*' } | Select-Object -First 1 -ExpandProperty IPAddress } else { Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notlike '169.254.*' -and $_.IPAddress -notlike '127.*' } | ForEach-Object { $ip = $_; $adapter = Get-NetAdapter -InterfaceIndex $ip.InterfaceIndex -ErrorAction SilentlyContinue; if ($adapter.Status -eq 'Up' -and $adapter.InterfaceDescription -notmatch 'Virtual|VMware|VirtualBox|Hyper-V|WSL|Docker|VPN|Tailscale') { $ip } } | Select-Object -First 1 -ExpandProperty IPAddress }";
        const result = spawnSync("powershell.exe", ["-NoProfile", "-Command", command], {
            encoding: "utf8",
            windowsHide: true
        });
        const address = result.status === 0 ? result.stdout.trim() : "";
        if (address) return address;
    }

    const addresses = [];
    for (const [name, entries] of Object.entries(networkInterfaces())) {
        if (/virtual|vmware|vbox|docker|wsl|hyper-v|loopback|bluetooth|tunnel|vpn|tailscale|zerotier/i.test(name)) continue;
        for (const entry of entries ?? []) {
            if (entry.internal || (entry.family !== "IPv4" && entry.family !== 4)) continue;
            const address = entry.address;
            if (address.startsWith("192.168.56.")) continue;
            const priority = address.startsWith("192.168.")
                ? 0
                : address.startsWith("10.")
                  ? 1
                  : /^172\.(1[6-9]|2\d|3[01])\./.test(address)
                    ? 2
                    : -1;
            if (priority >= 0) addresses.push({ address, priority });
        }
    }
    addresses.sort((a, b) => a.priority - b.priority);
    return addresses[0]?.address;
}

if (
    !["backend", "frontend"].includes(role) ||
    !["build", "dev"].includes(mode)
) {
    console.error("Invalid service or mode.");
    process.exit(1);
}

const projectRoot = path.resolve(__dirname, "..");
const directory = path.join(projectRoot, role);
const runtime = path.join(projectRoot, ".bc-runtime");
const state = path.join(runtime, role);
const stopFile = path.join(state, "stop");
const ownerFile = path.join(state, "owner");

fs.mkdirSync(runtime, { recursive: true });

function isProcessRunning(pid) {
    try {
        process.kill(pid, 0);
        return true;
    } catch (error) {
        return error.code === "EPERM";
    }
}

function registerService() {
    try {
        fs.mkdirSync(state);
    } catch (error) {
        if (error.code !== "EEXIST") throw error;

        let ownerPid;

        try {
            ownerPid = Number(fs.readFileSync(ownerFile, "utf8").trim());
        } catch (readError) {
            if (readError.code !== "ENOENT") throw readError;
        }

        if (Number.isSafeInteger(ownerPid) && ownerPid > 0) {
            if (isProcessRunning(ownerPid)) {
                console.error(`${role} is already registered.`);
                process.exit(1);
            }
        } else {
            const age = Date.now() - fs.statSync(state).mtimeMs;

            if (age < 5000) {
                console.error(`${role} is already registered.`);
                process.exit(1);
            }
        }

        fs.rmSync(state, { recursive: true, force: true });
        fs.mkdirSync(state);
    }

    try {
        fs.writeFileSync(ownerFile, String(process.pid), { flag: "wx" });

        if (role === "backend") {
            const pendingMode = path.join(state, "mode");
            fs.writeFileSync(pendingMode, mode);
            fs.renameSync(pendingMode, path.join(runtime, "last-mode"));
        }
    } catch (error) {
        fs.rmSync(state, { recursive: true, force: true });
        throw error;
    }
}

registerService();

if (!ensureDependencies(directory, role)) {
    fs.rmSync(state, { recursive: true, force: true });
    process.exit(1);
}

const commands = {
    backend: {
        build: "npm run db:migrate && npm run build && npm start",
        dev: "npm run db:migrate && npm run dev"
    },
    frontend: {
        build: "npm run build && npm run preview",
        dev: "npm run dev"
    }
};

let command = commands[role][mode];

const env = { ...process.env };

if (role === "backend") {
    env.NODE_ENV = mode === "dev"
        ? "development"
        : "production";

    env.ALLOW_EDITING = mode === "dev"
        ? "true"
        : "false";

    env.PORT = "3000";
}

if (role === "frontend") {
    const lanAddress = process.env.BRADAR_PUBLIC_HOST || getLanAddress();
    if (lanAddress) {
        if (mode === "dev") {
            env.VITE_TICKET_HOST = env.VITE_TICKET_HOST || lanAddress;
        } else {
            env.VITE_TICKET_BASE_URL = env.VITE_TICKET_BASE_URL || `http://${lanAddress}:4173`;
            console.log(`Ticket links for phones: ${env.VITE_TICKET_BASE_URL}`);
        }
    } else {
        console.warn("No LAN address detected. Set BRADAR_PUBLIC_HOST if phones cannot open ticket links.");
    }
}

const child = spawn(command, {
    cwd: directory,
    shell: true,
    stdio: "inherit",
    detached: !isWindows,
    env
});

let stopping = false;

function cleanup() {
    clearInterval(timer);
    fs.rmSync(state, {
        recursive: true,
        force: true
    });
}

const timer = setInterval(() => {
    if (!fs.existsSync(stopFile) || stopping) return;

    stopping = true;

    console.log(`Stopping ${role}...`);

    if (isWindows) {
        const result = spawnSync("taskkill", [
            "/PID", String(child.pid),
            "/T",
            "/F"
        ], { stdio: "inherit" });

        if (result.status !== 0) {
            stopping = false;
        }
    } else {
        try {
            process.kill(-child.pid, "SIGTERM");
        } catch (error) {
            if (error.code !== "ESRCH") {
                console.error(error.message);
                stopping = false;
                return;
            }
        }

        setTimeout(() => {
            try {
                process.kill(-child.pid, "SIGKILL");
            } catch (error) {
                if (error.code !== "ESRCH") {
                    console.error(error.message);
                    process.exitCode = 1;
                    return;
                }
            }

            cleanup();
        }, 1500);
    }
}, 500);

child.on("exit", (code) => {
    if (!stopping || isWindows) {
        cleanup();
    }

    process.exitCode = stopping ? 0 : (code ?? 1);
});

child.on("error", (error) => {
    console.error(error.message);
    cleanup();
    process.exitCode = 1;
});
