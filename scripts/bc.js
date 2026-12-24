#!/usr/bin/env node

const { spawn, spawnSync } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const command = process.argv[2] || "help";
const platform = process.platform;
const projectRoot = findProjectRoot(process.cwd());
const runtime = projectRoot ? path.join(projectRoot, ".bc-runtime") : null;

function findProjectRoot(startDirectory) {
    let current = path.resolve(startDirectory);

    while (true) {
        if (
            fs.existsSync(path.join(current, "scripts", "service.js")) &&
            fs.existsSync(path.join(current, "launchers", "start.bat")) &&
            fs.existsSync(path.join(current, "backend", "package.json")) &&
            fs.existsSync(path.join(current, "frontend", "package.json"))
        ) {
            return current;
        }

        const parent = path.dirname(current);
        if (parent === current) return null;
        current = parent;
    }
}

function requireProjectRoot() {
    if (projectRoot) return true;

    console.error("Run this command from inside a Bradar Cinema project.");
    process.exitCode = 1;
    return false;
}

function run(program, args = []) {
    const result = spawnSync(program, args, {
        cwd: projectRoot || process.cwd(),
        stdio: "inherit"
    });

    if (result.error) {
        console.error(result.error.message);
        process.exit(1);
    }

    process.exitCode = result.status ?? 1;
}

function launch(mode) {
    if (!requireProjectRoot()) return;

    const args = mode ? [mode] : [];

    switch (platform) {
        case "win32":
            run("cmd.exe", ["/c", "launchers\\start.bat", ...args]);
            break;
        case "darwin":
            run("zsh", ["launchers/start.command", ...args]);
            break;
        case "linux":
            run("sh", ["launchers/start.sh", ...args]);
            break;
        default:
            console.error("Unsupported operating system.");
            process.exitCode = 1;
        }
}

function checkHttpPort(port, pathname) {
    return new Promise(resolve => {
        const request = http.get({
            hostname: "127.0.0.1",
            port,
            path: pathname,
            timeout: 2500
        }, response => {
            response.resume();
            resolve(response.statusCode >= 200 && response.statusCode < 400);
        });

        request.once("timeout", () => request.destroy());
        request.once("error", () => resolve(false));
    });
}

async function findReadyPort(ports, pathname) {
    for (const port of ports) {
        if (await checkHttpPort(port, pathname)) return port;
    }
    return null;
}

async function openAdmin() {
    if (!requireProjectRoot()) return;

    const apiPort = await findReadyPort([3000, 3100], "/movies");
    if (!apiPort) {
        console.error("Bradar Cinema's Main Server is not running. Start it with 'bc dev' or 'bc build' first and try again.");
        process.exitCode = 1;
        return;
    }

    const frontendPort = await findReadyPort([5173, 4300, 4173], "/");
    if (!frontendPort) {
        console.error("Bradar Cinema's Main Server is not running. Start it with 'bc dev' or 'bc build' first and try again.");
        process.exitCode = 1;
        return;
    }

    const url = `http://localhost:${frontendPort}/admin/login`;
    let opener;
    let args;

    switch (platform) {
        case "win32":
            opener = "explorer.exe";
            args = [url];
            break;
        case "darwin":
            opener = "open";
            args = [url];
            break;
        case "linux":
            opener = "xdg-open";
            args = [url];
            break;
        default:
            console.error("Unsupported operating system.");
            process.exitCode = 1;
            return;
    }

    const browser = spawn(opener, args, { detached: true, stdio: "ignore" });
    browser.once("error", reportError);
    browser.unref();
    console.log(`Opening Administration Panel...`);
    console.log(`Admin Panel URL: ${url}`);
}

function openDockerDesktop() {
    if (platform === "darwin") {
        run("open", ["-a", "Docker"]);
        return;
    }

    if (platform !== "win32") {
        reportError(new Error("bc docker is supported on Windows and macOS only."));
        return;
    }

    const executable = [
        process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Programs", "DockerDesktop"),
        process.env.ProgramFiles && path.join(process.env.ProgramFiles, "Docker", "Docker")
    ]
        .filter(Boolean)
        .map(directory => path.join(directory, "Docker Desktop.exe"))
        .find(file => fs.existsSync(file));

    if (!executable) {
        reportError(new Error("Docker Desktop was not found in the default installation folders."));
        return;
    }

    const desktop = spawn(executable, { detached: true, stdio: "ignore" });
    desktop.once("error", reportError);
    desktop.unref();
}

async function stop() {
    if (!requireProjectRoot()) return;

    const roles = ["frontend", "backend"];
    console.log("Stopping Bradar Cinema Software...\n");

    for (const role of roles) {
        const state = path.join(runtime, role);

        if (fs.existsSync(state)) {
            try {
                fs.writeFileSync(
                    path.join(state, "stop"), ""
                );

                console.log(`Stopping ${role}...`);
            } catch (error) {
                if (error.code !== "ENOENT") throw error;
            }
        } else {
            console.log(`${role} is not registered.`);
        }
    }

    const deadline = Date.now() + 15000;

    while (
        roles.some(role =>
            fs.existsSync(path.join(runtime, role))
        ) &&
        Date.now() < deadline
    ) {
        await new Promise(resolve =>
            setTimeout(resolve, 500)
        );
    }

    const remaining = roles.filter(role =>
        fs.existsSync(path.join(runtime, role))
    );
    console.log("\nStopping Docker containers...");
    run("docker", ["compose", "stop"]);

    if (remaining.length > 0) {
        console.error(
            `Could not confirm shutdown: ${remaining.join(", ")}`
        );

        process.exitCode = 1;
    } else if (process.exitCode === 0) {
        console.log("\nBradar Cinema Software stopped.");
    }
}

async function restart(switchMode) {
    if (!requireProjectRoot()) return;

    let mode;
    try {
        mode = fs.readFileSync(path.join(runtime, "last-mode"), "utf8").trim();
    } catch (error) {
        if (error.code !== "ENOENT") throw error;
    }

    if (mode !== "build" && mode !== "dev") {
        console.error("No saved launch mode. Start the project with 'bc build' or 'bc dev' first.");
        process.exitCode = 1;
        return;
    }

    if (switchMode) mode = mode === "dev" ? "build" : "dev";

    await stop();
    if (process.exitCode === 0) launch(mode);
}

function reportError(error) {
    console.error(error.message);
    process.exitCode = 1;
}

switch (command) {
    case "root":
        if (requireProjectRoot()) console.log(projectRoot);
        break;

    case "start":
        launch();
        break;

    case "build":
        launch("build");
        break;

    case "admin":
        openAdmin().catch(reportError);
        break;

    case "dev":
        launch("dev");
        break;

    case "docker":
        openDockerDesktop();
        break;

    case "stop":
        stop().catch(reportError);
        break;

    case "restart":
    case "switch":
        restart(command === "switch").catch(reportError);
        break;

    case "help":
        console.log(`
Bradar Cinema Software CLI

Available commands:

bc help     Show available commands
bc docker   Open Docker Desktop (for Windows and macOS)
bc root     Show the project directory used by this command
bc start    Open the launcher
bc admin    Open the administration panel (requires to run bc dev/build first)
bc build    Start Build Mode
bc dev      Start Developer Mode
bc stop     Stop Bradar Cinema Software
bc restart  Restart in the last launch mode
bc switch   Restart in the other mode (build or dev)
        `);
        break;

    default:
        console.log(`Unknown command: ${command}`);
        console.log("Use 'bc help' for available commands.");
        process.exitCode = 1;
}
