import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Effect, Result } from "effect";
import { CommandLine } from "effect/process";
import { workspacePnpm } from "#test/workspacePnpm.ts";

export function updateTypecheck(starter: string) {
	const compiler = fileURLToPath(new URL("../../node_modules/typescript/bin/tsc", import.meta.url));
	writeFileSync(join(starter, "update-check.ts"), "export const address: string = 'localhost';\n\n\n\n\n\n\n\n\n\nexport const port = 3000;\n");
	writeFileSync(join(starter, "tsconfig.update.json"), JSON.stringify({ compilerOptions: { noEmit: true, types: [] }, files: ["update-check.ts"] }));
	return Result.getOrThrow(CommandLine.join(["node", compiler, "--project", "tsconfig.update.json"]));
}

// Installation, the skills it brings and Quality's checks are external; the app's typecheck script runs with the real compiler.
export const updateProcesses = Effect.fn("CreateAppStory.updateProcesses")(function* (
	root: string,
	{
		installationError,
		installed,
		young,
	}: { readonly installationError: string; readonly installed: Readonly<Record<string, string>>; readonly young: readonly string[] },
) {
	const pnpm = yield* workspacePnpm();
	writeFileSync(
		join(root, "bin/pnpm"),
		`#!/usr/bin/env node
const { spawnSync } = require("node:child_process");
const args = process.argv.slice(2);
const older = ${JSON.stringify(join(root, "bin/older-versions"))};
const refused = ${JSON.stringify(young)}.find((name) => !args.includes(name));
if (args[0] === "install" ? refused && !require("node:fs").existsSync(older) : args[0] === "update" && refused) {
  console.error("ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION\\n        " + refused + "@1.9.12 was published at 2026-12-29T07:12:59.000Z, within the\\n      minimumReleaseAge cutoff");
  process.exit(1);
}
if (args[0] === "update") {
  require("node:fs").writeFileSync(older, "");
  process.exit(0);
}
if (args[0] === "install") {
  const { dirname } = require("node:path");
  for (const [file, content] of Object.entries(${JSON.stringify(installed)})) {
    require("node:fs").mkdirSync(dirname(file), { recursive: true });
    require("node:fs").writeFileSync(file, content);
  }
  console.error(${JSON.stringify(installationError)});
  process.exit(${installationError === "" ? 0 : 1});
}
if (["format", "lint", "skills:sync"].includes(args.at(-1))) process.exit(0);
const result = spawnSync(${JSON.stringify(pnpm)}, args, { stdio: "inherit" });
if (result.error) throw result.error;
process.exit(result.status ?? 1);
`,
		{ mode: 0o755 },
	);
});
