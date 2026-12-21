import { Deferred, Effect, Path } from "effect";
import { startCommand } from "@shivaedev/command/runCommand.ts";
import type { Platform } from "#projects/platform.ts";
import type { World } from "#test/release/World.ts";

export interface ReleaseOptions {
	readonly build?: number;
	readonly dryRun?: boolean;
	readonly version?: string;
}

const started = Effect.fn("ReleaseStory.started")(function* (world: World, args: readonly string[]) {
	const path = yield* Path.Path;
	const cli = yield* path.fromFileUrl(new URL("../../../tooling/source.ts", import.meta.url));
	const stores = new URL(`fakeStores.ts?world=${world.url}`, import.meta.url).href;
	return yield* startCommand(path.join(world.folder, "bin/node"), ["--conditions=@shivaedev/source", "--import", stores, cli, ...args], {
		cwd: world.root,
		env: Object.fromEntries(world.environment),
	});
});

function releaseArgs(platform: Platform, { build = 8, dryRun = false, version = "1.2.0" }: ReleaseOptions): readonly string[] {
	return ["release", platform, "--build", String(build), "--version", version, ...(dryRun ? ["--dry-run"] : [])];
}

interface Printed {
	readonly exitCode: number;
	readonly stderr: string;
	readonly stdout: string;
}

function answered({ exitCode, stderr, stdout }: Printed): string {
	return exitCode === 0 ? stdout.trim() : `refused: ${stderr.trim().replace("shivaedev-native: ", "")}`;
}

export const runCli = Effect.fn("ReleaseStory.runCli")(function* (world: World, args: readonly string[]) {
	const { result } = yield* started(world, args);
	return answered(yield* result);
}, Effect.scoped);

export const runRelease = Effect.fn("ReleaseStory.runRelease")((world: World, platform: Platform, options: ReleaseOptions) =>
	runCli(world, releaseArgs(platform, options)),
);

// Stops the release the way Ctrl-C does, at the moment its call to the silent tool or store has gone out.
export const interruptRelease = Effect.fn("ReleaseStory.interruptRelease")(function* (world: World, platform: Platform) {
	const { result, signal } = yield* started(world, releaseArgs(platform, {}));
	const [printed] = yield* Effect.all([result, Deferred.await(world.reached).pipe(Effect.andThen(signal("SIGINT")))], { concurrency: "unbounded" });
	return answered(printed);
}, Effect.scoped);
