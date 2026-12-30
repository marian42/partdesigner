// Compiles the project with tsc and joins the results into a single app.js.
// This replaces the "outFile" compiler option, which was removed in TypeScript 7.
//
// Usage: node build.mjs [--watch]

import { execSync, spawn } from "node:child_process";
import { existsSync, readFileSync, watch, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = import.meta.dirname;
const OUT_DIR = path.join(ROOT, "build"); // Must match "outDir" in tsconfig.json
const BUNDLE = "app.js";

// The source files are plain scripts that share the global scope, so their order matters.
// Use the order determined by the compiler, which respects /// <reference> comments.
function getSourceFiles() {
	return execSync("tsc --listFilesOnly", { cwd: ROOT, encoding: "utf8" })
		.split(/\r?\n/)
		.filter(line => line.endsWith(".ts") && !line.endsWith(".d.ts"))
		.map(file => path.relative(ROOT, path.resolve(ROOT, file)));
}

function bundle() {
	let code = "";
	let line = 0;
	const sections = [];

	for (const sourceFile of getSourceFiles()) {
		const outputFile = path.join(OUT_DIR, sourceFile.replace(/\.ts$/, ".js"));
		const output = readFileSync(outputFile, "utf8")
			.replace(/^\uFEFF/, "")
			.replace(/^\/\/# sourceMappingURL=.*$/m, "")
			.trimEnd() + "\n";

		const map = JSON.parse(readFileSync(outputFile + ".map", "utf8"));
		map.sources = [sourceFile.replaceAll("\\", "/")];
		delete map.sourceRoot;
		sections.push({ offset: { line, column: 0 }, map });

		code += output;
		line += output.split("\n").length - 1;
	}

	writeFileSync(path.join(ROOT, BUNDLE), code + `//# sourceMappingURL=${BUNDLE}.map\n`);
	writeFileSync(path.join(ROOT, BUNDLE + ".map"), JSON.stringify({ version: 3, file: BUNDLE, sections }));
	console.log(`Created ${BUNDLE} from ${sections.length} files.`);
}

function tryBundle() {
	try {
		bundle();
	} catch (error) {
		console.error(`Could not create ${BUNDLE}: ${error.message}`);
	}
}

function compile() {
	try {
		execSync("tsc", { cwd: ROOT, stdio: "inherit" });
	} catch (error) {
		// tsc already printed the reason
		process.exitCode = error.status || 1;
		return false;
	}
	return true;
}

if (process.argv.includes("--watch")) {
	compile();
	process.exitCode = 0;
	if (!existsSync(OUT_DIR)) {
		process.exit(1);
	}
	tryBundle();

	let timeout;
	watch(OUT_DIR, { recursive: true }, () => {
		clearTimeout(timeout);
		timeout = setTimeout(tryBundle, 100);
	});
	spawn("tsc --watch --preserveWatchOutput", { cwd: ROOT, stdio: "inherit", shell: true })
		.on("exit", code => process.exit(code ?? 1));
} else if (compile()) {
	bundle();
}
