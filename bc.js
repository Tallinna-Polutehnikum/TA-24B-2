#!/usr/bin/env node

const { execSync } = require("node:child_process");

const command = process.argv[2] || "help";

function run(command) {
    execSync(command, {
        cwd: __dirname,
        stdio: "inherit"
    });
}

try {
    switch (command) {
        case "start":
            run("start.bat");
            break;

        case "build":
            run("start.bat build");
            break;

        case "dev":
            run("start.bat dev");
            break;

        case "stop":
            run("docker compose stop");
            console.log("Docker containers stopped.");
            console.log("Close frontend and backend terminals manually.");
            break;

        case "help":
            console.log(`
Bradar Cinema Software CLI

Available commands:

bc start    Open the launcher
bc build    Start Build Mode
bc dev      Start Developer Mode
bc stop     Stop Docker containers
bc help     Show available commands
            `);
            break;

        default:
            console.log(`Unknown command: ${command}`);
            console.log("Use 'bc help' for available commands.");
    }
} catch (error) {
    console.error("Command execution failed.");
    process.exitCode = 1;
}