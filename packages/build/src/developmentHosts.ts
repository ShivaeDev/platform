import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { Config, Effect, Exit, Option, Queue, Scope, Stream } from "effect";
import { runCommand, startCommand } from "@shivaedev/command/runCommand.ts";
import { viteDevelopment } from "#adapters/viteDevelopment.ts";
import { BuildFailure } from "#BuildFailure.ts";
import { SOURCE_CONDITIONS } from "#sourceConditions.ts";

export interface DevelopmentOptions {
	readonly migrate?: string | undefined;
	readonly server: string;
	readonly setup?: string | undefined;
	readonly worker?: string | undefined;
}

const MIGRATION = /[\\/]migrations[\\/][^\\/]+$/u;
const REPORTER = import.meta.resolve("#adapters/reportResolved.ts");

export const development = Effect.fn("Build.development")(function* ({ migrate, server, setup, worker }: DevelopmentOptions) {
	// A restart reads the code it compiled before. The default is the folder that Node itself uses for a compile cache without a name.
	const compileCache = yield* Config.String("NODE_COMPILE_CACHE").pipe(Config.withDefault(join(tmpdir(), "node-compile-cache")), Effect.orDie);
	const options = { env: { "NODE_COMPILE_CACHE": compileCache, "NODE_ENV": "development" }, extendEnv: true, inherit: true } as const;
	const flags = SOURCE_CONDITIONS.map((condition) => `--conditions=${condition}`);
	const succeeds = Effect.fnUntraced(function* (entry: string | undefined) {
		return entry === undefined || (yield* runCommand(process.execPath, [...flags, entry], options)).exitCode === 0;
	});

	const [vite, prepared] = yield* Effect.all([viteDevelopment(), succeeds(setup)], { concurrency: "unbounded" });
	if (!prepared) {
		return yield* new BuildFailure({ message: `${setup} failed` });
	}

	const loaded = new Set<string>();
	let hosts = yield* Scope.make();
	yield* Effect.addFinalizer((exit) => Scope.close(hosts, exit));
	let down = true;
	const start = Effect.fnUntraced(function* (entry: string) {
		const host = yield* startCommand(process.execPath, [...flags, `--import=${REPORTER}`, entry], { ...options, channel: Stream.never });
		yield* host.channel.pipe(
			Stream.runForEach((file) =>
				Effect.sync(() => {
					loaded.add(file);
					vite.watch(file);
				}),
			),
			Effect.forkScoped,
		);
		yield* host.exitCode.pipe(
			Effect.tap((code) => {
				down = true;
				return Effect.logError(`${entry} ended with exit code ${code}. Save a change to start it again.`);
			}),
			Effect.forkScoped,
		);
	});
	const restart = Effect.fnUntraced(function* () {
		yield* Scope.close(hosts, Exit.void);
		hosts = yield* Scope.make();
		loaded.clear();
		down = false;
		yield* Effect.forEach(worker === undefined ? [server] : [server, worker], start, { discard: true }).pipe(Scope.provide(hosts));
	});

	const waiting = new Set<string>();
	const collect = Effect.fnUntraced(function* () {
		for (const file of yield* Queue.clear(vite.saved)) {
			waiting.add(file);
		}
		const rounds = yield* vite.settled;
		for (const file of rounds?.changed ?? []) {
			waiting.add(file);
		}
		return rounds === undefined || Option.isNone(rounds.refusal);
	});
	const follow = Effect.fnUntraced(function* () {
		// The files of one save arrive one by one, and the generator starts its round a moment after the first.
		yield* Effect.sleep("50 millis");
		if (!(yield* collect())) {
			return;
		}
		const migrates = down || [...waiting].some((file) => MIGRATION.test(file));
		if (migrates && !(yield* succeeds(migrate))) {
			return yield* Effect.logError(`${migrate} failed, so the app was not restarted. Save a change to try again.`);
		}
		if (!(yield* collect())) {
			return;
		}
		const restarts = migrates || !waiting.isDisjointFrom(loaded);
		waiting.clear();
		if (restarts) {
			yield* restart();
		}
	});
	yield* follow();
	return yield* Queue.peek(vite.saved).pipe(Effect.andThen(follow()), Effect.forever);
}, Effect.scoped);
