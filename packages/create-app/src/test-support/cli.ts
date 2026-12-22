import { mkdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { Config, Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { isolatedGitCommand } from "@shivaedev/test-story/server/isolatedGit.ts";
import { setupInstaller } from "#test/setupInstaller.ts";
import { hoistedPieces, starterModules } from "#test/starterModules.ts";
import { workspacePnpm } from "#test/workspacePnpm.ts";

export const appFolder = Effect.fn("CreateAppStory.appFolder")(function* (
	root: string,
	{
		installationExit = 0,
		gitAvailable = true,
		realSetup = false,
		linkedPackageScripts = false,
		installer,
		stubbedQualityExit,
		destination = "absent",
	}: {
		readonly installationExit?: number;
		readonly gitAvailable?: boolean;
		readonly realSetup?: boolean;
		readonly linkedPackageScripts?: boolean;
		readonly installer?: string;
		readonly stubbedQualityExit?: number;
		readonly destination?: "absent" | "empty" | "file" | "nonempty" | "environment";
	} = {},
) {
	mkdirSync(root);
	const bin = join(root, "bin");
	mkdirSync(bin);
	writeFileSync(
		join(bin, "pnpm"),
		`#!/usr/bin/env node\nrequire('node:fs').writeFileSync('installation.json', JSON.stringify(process.argv.slice(2)));\nrequire('node:fs').writeFileSync('pnpm-lock.yaml', 'lockfileVersion: 9.0\\n');\nrequire('node:fs').chmodSync('pnpm-workspace.yaml', 0o600);\nprocess.exit(${installationExit});\n`,
		{ mode: 0o755 },
	);
	if (realSetup || linkedPackageScripts) {
		const pnpm = yield* workspacePnpm();
		const modules = starterModules();
		const quality = fileURLToPath(new URL("../../../quality/src/cli.ts", import.meta.url));
		const skills = fileURLToPath(new URL("../../../skills/src/cli.ts", import.meta.url));
		writeFileSync(
			join(bin, "pnpm"),
			setupInstaller(pnpm, modules, hoistedPieces(), quality, skills, { scriptsOnly: linkedPackageScripts, stubbedQualityExit }),
			{
				mode: 0o755,
			},
		);
	}
	if (installer !== undefined) {
		rmSync(join(bin, "pnpm"));
		symlinkSync(installer, join(bin, "pnpm"));
	}
	const target = join(root, "my-app");
	if (["empty", "nonempty", "environment"].includes(destination)) {
		mkdirSync(target);
	}
	if (destination === "nonempty") {
		writeFileSync(join(target, ".keep"), "user data");
	} else if (destination === "environment") {
		writeFileSync(join(target, ".env.local"), "user settings");
	}
	if (destination === "environment") {
		writeFileSync(join(target, ".env.local"), "user settings");
	} else if (destination === "file") {
		writeFileSync(target, "user data");
	}
	if (!gitAvailable) {
		symlinkSync(process.execPath, join(bin, "node"));
	}
});

export const runCli = Effect.fn("CreateAppStory.runCli")(function* (
	root: string,
	cli: string,
	gitAvailable: boolean,
	args: readonly string[],
	environment: readonly string[] = [],
	cwd = root,
) {
	const bin = join(root, "bin");
	const path = yield* Config.String("PATH");
	const [command, ...rest] = isolatedGitCommand([
		"env",
		`PATH=${gitAvailable ? `${bin}:${path}` : bin}`,
		"NODE_OPTIONS=",
		...environment,
		process.execPath,
		"--conditions=@shivaedev/source",
		cli,
		...args,
	]);
	return yield* runCommand(command, rest, { cwd });
});
