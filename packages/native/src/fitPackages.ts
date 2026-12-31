import { Console, Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { listedPackages } from "#installed.ts";
import type { NativeApp } from "#NativeApp.ts";
import packageInfo from "#package.json" with { type: "json" };
import { COMMAND_LINE, packagesFor } from "#packagesFor.ts";
import { omittedParts } from "#projects/optionalParts.ts";
import type { Platform } from "#projects/platform.ts";
import { SyncFailed } from "#SyncFailed.ts";

const STORAGE = "@aparajita/capacitor-secure-storage";

const versions = new Map(Object.entries(packageInfo.peerDependencies));

const pnpm = Effect.fn("Native.pnpm")(function* (root: string, args: readonly string[]) {
	const { exitCode, stderr, stdout } = yield* runCommand("pnpm", args, { cwd: root, extendEnv: true });
	if (exitCode !== 0) {
		return yield* new SyncFailed({ message: [`pnpm ${args.join(" ")} failed:`, stdout.trim(), stderr.trim()].join("\n") });
	}
});

// Gives the application the packages its declaration needs, each in the version that the projects fit, and says which.
export const fitPackages = Effect.fn("Native.fitPackages")(function* (root: string, app: NativeApp, platforms: readonly Platform[]) {
	const listed = new Set((yield* listedPackages(root)).map(({ name }) => name));
	const undeclared = omittedParts(app).filter((part) => part.plugins.some((plugin) => listed.has(plugin)));
	if (undeclared.length > 0) {
		const plugins = undeclared.flatMap((part) => part.plugins).join(" ");
		const parts = undeclared.map(({ declared }) => declared).join(", ");
		return yield* new SyncFailed({
			message: `src/nativeApp.ts does not name the parts that ${plugins.replaceAll(" ", " and ")} belong to, and Capacitor would link the plugins anyway, so nothing was written. Add ${parts} to its parts, or run: pnpm remove ${plugins}`,
		});
	}
	const missing = packagesFor(app, platforms).filter((name) => !listed.has(name));
	if (missing.length > 0) {
		yield* pnpm(root, ["add", "--save-catalog", ...missing.map((name) => `${name}@${versions.get(name)}`)]);
	}
	if (missing.includes(STORAGE)) {
		// It still asks for Capacitor 8 and works with 9. Without this the page and the app would each bring a Capacitor of their own.
		yield* pnpm(root, ["config", "set", "--location=project", "--json", `overrides["${STORAGE}>@capacitor/*"]`, '"catalog:"']);
	}
	const lacksCommandLine = !listed.has(COMMAND_LINE);
	if (lacksCommandLine) {
		yield* pnpm(root, ["add", "--save-dev", "--save-catalog", `${COMMAND_LINE}@${versions.get(COMMAND_LINE)}`]);
	}
	const added = lacksCommandLine ? [...missing, COMMAND_LINE] : missing;
	if (added.length > 0) {
		yield* Console.log(`Added to package.json: ${added.join(", ")}`);
	}
});
