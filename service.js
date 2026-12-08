const fs = require("node:fs");
const path = require("node:path");
const { spawn, spawnSync } = require("node:child_process");
const role = process.argv[2];
const mode = process.argv[3];
const isWindows = process.platform === "win32";

if (
    !["backend", "frontend"].includes(role) ||
    !["build", "dev"].includes(mode)
) {
    console.error("Invalid service or mode.");
    process.exit(1);
}

const directory = path.join(__dirname, role);
const runtime = path.join(__dirname, ".bc-runtime");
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

    fs.writeFileSync(ownerFile, String(process.pid), { flag: "wx" });
}

registerService();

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

if (!fs.existsSync(path.join(directory, "node_modules"))) {
    command = `npm ci && ${command}`;
}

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