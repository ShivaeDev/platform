// With a stubbed exit, the pre-commit gate records what it saw and exits without running Quality.
function sourceBin(cli: string, stubbedExit?: number) {
	const preCommit =
		stubbedExit === undefined
			? ""
			: `if (process.argv[2] === "hooks" && process.argv[3] === "pre-commit") {
  const fs = process.getBuiltinModule("node:fs");
  fs.appendFileSync(".git/quality-calls.log", "quality hooks pre-commit\\n");
  fs.writeFileSync(".git/initial-gate.json", JSON.stringify({
    staged: spawnSync("git", ["diff", "--cached", "--name-only"], { encoding: "utf8" }).stdout
  }));
  process.exit(${stubbedExit});
}
`;
	return `#!/usr/bin/env node
const { spawnSync } = process.getBuiltinModule("node:child_process");
${preCommit}const result = spawnSync(process.execPath, ["--conditions=@shivaedev/source", ${JSON.stringify(cli)}, ...process.argv.slice(2)], { stdio: "inherit" });
if (result.error) throw result.error;
process.exit(result.status ?? 1);
`;
}

export function setupInstaller(pnpm: string, modules: string, hoisted: string, quality: string, skills: string, stubbedQualityExit?: number) {
	const qualityBin = sourceBin(quality, stubbedQualityExit);
	const skillsBin = sourceBin(skills);
	return `#!/usr/bin/env node
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const { join } = require("node:path");
const args = process.argv.slice(2);
const command = args.join(" ");
if (${stubbedQualityExit !== undefined} && command === "run format") {
  if (fs.existsSync(".git")) fs.appendFileSync(".git/quality-calls.log", "pnpm " + command + "\\n");
  process.exit(0);
}
if (args[0] === "install") {
  const compiler = JSON.parse(fs.readFileSync("tsconfig.json", "utf8"));
  compiler.compilerOptions.customConditions = ["@shivaedev/source"];
  fs.writeFileSync("tsconfig.json", JSON.stringify(compiler, null, "\\t") + "\\n");
  fs.writeFileSync("pnpm-lock.yaml", "lockfileVersion: 9.0\\n");
  const modules = ${JSON.stringify(modules)};
  fs.rmSync("node_modules", { recursive: true, force: true });
  fs.mkdirSync("node_modules/.bin", { recursive: true });
  for (const name of fs.readdirSync(modules)) {
    if (name.startsWith("@")) {
      fs.mkdirSync(join("node_modules", name));
      for (const dependency of fs.readdirSync(join(modules, name))) {
        fs.symlinkSync(fs.realpathSync(join(modules, name, dependency)), join("node_modules", name, dependency));
      }
    } else if (!name.startsWith(".")) {
      fs.symlinkSync(fs.realpathSync(join(modules, name)), join("node_modules", name));
    }
  }
  const hoisted = ${JSON.stringify(hoisted)};
  for (const dependency of fs.readdirSync(hoisted)) {
    if (!fs.existsSync(join("node_modules/@shivaedev", dependency))) {
      fs.symlinkSync(fs.realpathSync(join(hoisted, dependency)), join("node_modules/@shivaedev", dependency));
    }
  }
  for (const name of fs.readdirSync(join(modules, ".bin"))) {
    if (!["quality", "shivaedev-skills"].includes(name)) fs.symlinkSync(join(modules, ".bin", name), join("node_modules/.bin", name));
  }
  fs.writeFileSync("node_modules/.bin/quality", ${JSON.stringify(qualityBin)}, { mode: 0o755 });
  fs.writeFileSync("node_modules/.bin/shivaedev-skills", ${JSON.stringify(skillsBin)}, { mode: 0o755 });
  process.exit(0);
}
const result = spawnSync(${JSON.stringify(pnpm)}, args, { stdio: "inherit" });
if (result.error) throw result.error;
process.exit(result.status ?? 1);
`;
}
