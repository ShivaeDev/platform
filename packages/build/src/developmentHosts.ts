import { Config, Effect, Exit, Latch, Option, Path, Queue, Scope, Stream } from "effect";
import { runCommand, startCommand } from "@shivaedev/command/runCommand.ts";
import { networkOrigin } from "@shivaedev/environment/networkOrigin.ts";
import { nodeProgram } from "#adapters/nodeProgram.ts";
import { viteDevelopment } from "#adapters/viteDevelopment.ts";
import { BuildFailure } from "#BuildFailure.ts";
import { LISTENING } from "#listening.ts";
import { migrationLedger } from "#migrationLedger.ts";
import { sourceConditions } from "#sourceConditions.ts";

export interface DevelopmentOptions {
	readonly migrate?: string | undefined;
	readonly server: string;
	readonly setup?: string | undefined;
	readonly worker?: string | undefined;
}

const MIGRATION = /[\\/]migrations[\\/][^\\/]+$/u;
const REPORTER = `${import.meta.resolve("#adapters/reportResolved.ts")}?runner=${nodeProgram.pid}`;

function editedMigration(file: string) {
	return `${file} changed after it was applied, and the database keeps its first version. Write the change as a new migration, or stop pnpm dev and run pnpm db:setup --fresh, which deletes the data in your local database.`;
}

export const development = Effect.fn("Build.development")(function* ({ migrate, server, setup, worker }: DevelopmentOptions) {
	const compileCache = yield* Config.String("NODE_COMPILE_CACHE").pipe(Config.withDefault(nodeProgram.compileCache), Effect.orDie);
	// Vite is then the proxy in front of the app, and the app answers another device only through a proxy it trusts.
	const proxied = Option.isSome(yield* networkOrigin.pipe(Effect.orDie)) ? { "TRUSTED_PROXY": "127.0.0.1" } : {};
	const options = { env: { "NODE_COMPILE_CACHE": compileCache, "NODE_ENV": "development", ...proxied }, extendEnv: true, inherit: true } as const;
	const flags = sourceConditions.map((condition) => `--conditions=${condition}`);
	const succeeds = Effect.fnUntraced(function* (entry: string | undefined) {
		return entry === undefined || (yield* runCommand(nodeProgram.path, [...flags, entry], options)).exitCode === 0;
	});

	const pages = yield* Latch.make();
	const [vite, prepared] = yield* Effect.all([viteDevelopment(pages.await), succeeds(setup)], { concurrency: "unbounded" });
	if (!prepared) {
		return yield* new BuildFailure({ message: `${setup} failed` });
	}

	const loaded = new Set<string>();
	let hosts = yield* Scope.make();
	yield* Effect.addFinalizer((exit) => Scope.close(hosts, exit));
	let down = true;
	const start = Effect.fnUntraced(function* (entry: string) {
		const host = yield* startCommand(nodeProgram.path, [...flags, `--import=${REPORTER}`, entry], { ...options, channel: Stream.never });
		yield* host.channel.pipe(
			Stream.runForEach((report) => {
				if (report === LISTENING) {
					return entry === server ? pages.open : Effect.void;
				}
				return Effect.sync(() => {
					loaded.add(report);
					vite.watch(report);
				});
			}),
			Effect.forkScoped,
		);
		yield* host.exitCode.pipe(
			Effect.tap((code) => {
				down = true;
				return Effect.andThen(pages.open, Effect.logError(`${entry} ended with exit code ${code}. Save a change to start it again.`));
			}),
			Effect.forkScoped,
		);
	});
	const restart = Effect.fnUntraced(function* () {
		yield* pages.close;
		yield* Scope.close(hosts, Exit.void);
		hosts = yield* Scope.make();
		loaded.clear();
		down = false;
		yield* Effect.forEach(worker === undefined ? [server] : [server, worker], start, { discard: true }).pipe(Scope.provide(hosts));
	});

	const path = yield* Path.Path;
	const ledger = migrationLedger();
	const waiting = new Set<string>();
	const collect = Effect.fnUntraced(function* () {
		for (const save of yield* Queue.clear(vite.saved)) {
			if (save.isGenerated) {
				continue;
			}
			waiting.add(save.file);
			ledger.save(save);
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
		yield* Effect.forEach(ledger.takeEdited(), (file) => Effect.logWarning(editedMigration(path.relative(path.resolve(), file))));
		const migrates = down || [...waiting].some((file) => MIGRATION.test(file));
		if (migrates && migrate !== undefined) {
			if (!(yield* succeeds(migrate))) {
				return yield* Effect.logError(`${migrate} failed, so the app was not restarted. Save a change to try again.`);
			}
			ledger.applied();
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
	if (down) {
		yield* pages.open;
	}
	return yield* Queue.peek(vite.saved).pipe(Effect.andThen(follow()), Effect.forever);
}, Effect.scoped);
