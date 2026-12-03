#!/usr/bin/env node

const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const command = process.argv[2] || "help";
const platform = process.platform;

function run(program, args = []) {
    const result = spawnSync(program, args, {
        cwd: __dirname,
        stdio: "inherit"
    });

    if (result.error) {
        console.error(result.error.message);
        process.exit(1);
    }

    process.exitCode = result.status ?? 1;
}

function launch(mode) {
    const args = mode ? [mode] : [];

    switch (platform) {
        case "win32":
            run("cmd.exe", ["/c", "start.bat", ...args]);
            break;
        case "darwin":
            run("zsh", ["/c", "start.command", ...args]);
            break;
        case "linux":
            run("sh", ["/c", "start.sh", ...args]);
            break;
        default:
            console.error("Unsupported operating system.");
            process.exitCode = 1;
        }
}

async function stop() {
    const runtime = path.join(__dirname, ".bc-runtime");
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

switch (command) {
    case "start":
        launch();
        break;

    case "build":
        launch("build");
        break;

    case "dev":
        launch("dev");
        break;

    case "stop":
        stop().catch(error => {
            console.error(error.message);
            process.exitCode = -1;
        });
        break;

    case "help":
        console.log(`
Bradar Cinema Software CLI

Available commands:

bc help     Show available commands
bc start    Open the launcher
bc build    Start Build Mode
bc dev      Start Developer Mode
bc stop     Stop Bradar Cinema Software
        `);
        break;

    default:
        console.log(`Unknown command: ${command}`);
        console.log("Use 'bc help' for available commands.");
        process.exitCode = 1;
}
