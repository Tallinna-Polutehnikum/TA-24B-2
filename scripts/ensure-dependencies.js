const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

function ensureDependencies(directory, label = path.basename(directory)) {
    const packageJsonPath = path.join(directory, "package.json");
    const packageLockPath = path.join(directory, "package-lock.json");
    const nodeModulesPath = path.join(directory, "node_modules");
    const markerPath = path.join(nodeModulesPath, ".bradar-dependency-hash");
    const hash = createHash("sha256")
        .update(fs.readFileSync(packageJsonPath))
        .update(fs.readFileSync(packageLockPath))
        .digest("hex");

    try {
        if (fs.readFileSync(markerPath, "utf8").trim() === hash) return true;
    } catch (error) {
        if (error.code !== "ENOENT") throw error;
    }

    console.log(`Installing ${label} dependencies from package-lock.json...`);
    const result = spawnSync("npm ci", {
        cwd: directory,
        shell: true,
        stdio: "inherit"
    });

    if (result.error) {
        console.error(`Could not install ${label} dependencies: ${result.error.message}`);
        return false;
    }
    if (result.status !== 0) {
        console.error(`Installing ${label} dependencies failed with exit code ${result.status ?? 1}.`);
        return false;
    }

    fs.writeFileSync(markerPath, `${hash}\n`);
    return true;
}

if (require.main === module) {
    const role = process.argv[2];
    if (!["backend", "frontend"].includes(role)) {
        console.error("Specify either backend or frontend.");
        process.exitCode = 1;
    } else {
        try {
            if (!ensureDependencies(path.join(__dirname, "..", role), role)) {
                process.exitCode = 1;
            }
        } catch (error) {
            console.error(`Could not prepare ${role} dependencies: ${error.message}`);
            process.exitCode = 1;
        }
    }
}

module.exports = ensureDependencies;
