import { Console, Deferred, Effect, Fiber } from "effect";
import * as TestConsole from "effect/testing/TestConsole";
import type { Platform } from "#projects/platform.ts";
import { startRelease } from "#test/release/startRelease.ts";
import { storyComputer } from "#test/release/storyComputer.ts";
import type { World } from "#test/release/World.ts";
import { commandInStory, runInStory } from "#test/runInStory.ts";

export interface ReleaseOptions {
	readonly build?: number;
	readonly dryRun?: boolean;
}

function releaseArgs(platform: Platform, { build = 8, dryRun = false }: ReleaseOptions = {}): readonly string[] {
	return ["release", platform, "--build", String(build), "--version", "1.2.0", ...(dryRun ? ["--dry-run"] : [])];
}

function inStory(world: World, args: readonly string[]) {
	return [world.root, args, Object.fromEntries(world.environment), storyComputer(world)] as const;
}

export const runCli = Effect.fn("ReleaseStory.runCli")(function* (world: World, args: readonly string[]) {
	const printed = yield* runInStory(...inStory(world, args));
	return typeof printed === "string" ? printed : printed.join("\n");
});

export function runRelease(world: World, platform: Platform, options?: ReleaseOptions) {
	return runCli(world, releaseArgs(platform, options));
}

// Stops the release once its call to the silent tool or store has gone out.
export const interruptRelease = Effect.fn("ReleaseStory.interruptRelease")(
	function* (world: World, platform: Platform) {
		const release = yield* Effect.forkChild(commandInStory(...inStory(world, releaseArgs(platform))));
		yield* Deferred.await(world.reached);
		yield* Fiber.interrupt(release);
		return `refused: ${(yield* TestConsole.errorLines).join("\n")}`;
	},
	Effect.provideServiceEffect(Console.Console, TestConsole.make),
);

// The program itself, started as a shell does. A story that names a silent call presses Ctrl-C once it has gone out.
export const runFromShell = Effect.fn("ReleaseStory.runFromShell")(function* (world: World, platform: Platform) {
	const { result, signal } = yield* startRelease(world, releaseArgs(platform));
	if (world.silent !== undefined) {
		yield* Effect.forkScoped(Effect.andThen(Deferred.await(world.reached), signal("SIGINT")));
	}
	const { exitCode, stderr, stdout } = yield* result;
	return exitCode === 0 ? stdout.trim() : `refused: ${stderr.trim()}`;
}, Effect.scoped);
