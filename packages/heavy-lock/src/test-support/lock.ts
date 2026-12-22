import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import process from "node:process";
import { ConfigProvider, Effect, FileSystem, Option } from "effect";
import { ChildProcessSpawner } from "effect/process";
import { startCommand } from "@shivaedev/command/runCommand.ts";
import { rewriteCommand } from "@shivaedev/test-kits/process/commands.ts";
import { decodeHolder, encodeHolder, type Holder } from "#holder.ts";
import { release } from "#lockFile.ts";
import type { CliRun } from "#test/cliProcess.ts";
import type { Command } from "#test/commands.ts";
import { startTime } from "#test/startTime.ts";

export type LockPath = "HEAVY_PROCESS_LOCK" | "HOME";

export const createLock = Effect.gen(function* () {
	const fs = yield* FileSystem.FileSystem;
	const directory = yield* fs.makeTempDirectoryScoped({ prefix: "heavy-lock-" });
	const lock = join(directory, "nested", "heavy-process.lock");
	const home = join(directory, "home");
	const paths: Record<LockPath, string> = {
		"HEAVY_PROCESS_LOCK": lock,
		"HOME": join(home, ".cache", "heavy-process.lock"),
	};
	const cliOptions: { cwd?: string } = {};
	const cliRuns: Record<string, CliRun> = {};
	const commands: Record<string, Command> = {};
	const env: Record<string, string> = { "HEAVY_PROCESS_LOCK": lock };
	return {
		cliOptions,
		cliRuns,
		commands,
		directory,
		env,
		home,
		lock,
		names: new Map<string, string>(),
		omitsCommand: false,
		paths,
	};
});

export type Lock = Effect.Success<typeof createLock>;

export function readLock(lock: string): string | undefined {
	return existsSync(lock) ? readFileSync(lock, "utf8") : undefined;
}

export function writeLock(lock: string, content: string): void {
	mkdirSync(dirname(lock), { recursive: true });
	writeFileSync(lock, content);
}

export function lockDirectory(lock: string): readonly string[] {
	return existsSync(dirname(lock)) ? readdirSync(dirname(lock)) : [];
}

export function nameOf(engine: Lock, id: string, pid?: number): string {
	const cliRun = Object.entries(engine.cliRuns).find(([, run]) => run.pid === pid);
	return engine.names.get(id) ?? cliRun?.[0] ?? "an unknown holder";
}

function holderOf(engine: Lock, path = engine.lock): string {
	const content = readLock(path);
	if (content === undefined) {
		return "nobody";
	}
	return Option.match(decodeHolder(content), { onNone: () => "an unreadable holder", onSome: ({ id, pid }) => nameOf(engine, id, pid) });
}

export const configured = Effect.fn("LockStory.configured")(function* <A, E, R>(engine: Lock, effect: Effect.Effect<A, E, R>) {
	const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
	const path = engine.env.PATH;
	// The story's PATH reaches the processes the Effect API spawns, as the CLI's child gets it in its environment.
	const spawning =
		path === undefined ? spawner : ChildProcessSpawner.make((command) => spawner.spawn(rewriteCommand(command, { env: { "PATH": path } })));
	return yield* effect.pipe(
		Effect.provideService(ConfigProvider.ConfigProvider, ConfigProvider.fromEnv({ env: engine.env })),
		Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, spawning),
	);
});

type HolderProcess = "live" | "exited" | "reused";

const exitedPid = Effect.scoped(Effect.flatMap(startCommand("/bin/sh", ["-c", ":"]), (child) => Effect.as(child.exitCode, child.pid)));

const makeHolder = Effect.fn("LockStory.makeHolder")(function* (name: string, kind: HolderProcess) {
	const pid = kind === "exited" ? yield* exitedPid : process.pid;
	return {
		command: `pnpm ${name}`,
		cwd: "/repo",
		id: name,
		pid,
		processStartedAt: kind === "live" ? yield* startTime(pid) : "Thu Jan  1 00:00:00 1970",
		startedAtMs: 0,
	} satisfies Holder;
});

export const seedHolder = Effect.fn("LockStory.seedHolder")(function* (engine: Lock, name: string, kind: HolderProcess) {
	engine.names.set(name, name);
	writeLock(engine.lock, yield* encodeHolder(yield* makeHolder(name, kind)));
});

export function lockVerbs(engine: Lock, tell: (line: string) => void) {
	return {
		contents: () => Effect.sync(() => readLock(engine.lock)),
		filesBesideLock: () => Effect.sync(() => lockDirectory(engine.lock)),
		holder: (path: LockPath = "HEAVY_PROCESS_LOCK") => Effect.sync(() => holderOf(engine, engine.paths[path])),
		isLeftBehindBy: (name: string) => {
			tell(`${name}'s process is killed and leaves its lock behind`);
			return seedHolder(engine, name, "exited");
		},
		releases: (name: string) => {
			tell(`${name} releases the lock`);
			return release(engine.lock, name);
		},
	};
}
