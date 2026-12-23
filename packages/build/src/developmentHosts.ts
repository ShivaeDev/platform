import { Config, Effect, Exit, Latch, Option, Path, Queue, Scope, Stream } from "effect";
import { runCommand, startCommand } from "@shivaedev/command/runCommand.ts";
import { localSettings } from "@shivaedev/environment/adapters/localSettings.ts";
import { networkOrigin } from "@shivaedev/environment/networkOrigin.ts";
import { nodeProgram } from "#adapters/nodeProgram.ts";
import { viteDevelopment } from "#adapters/viteDevelopment.ts";
import { BuildFailure } from "#BuildFailure.ts";
import { migrationLedger } from "#migrationLedger.ts";
import { LISTENING_REPORT, WORKER_REPORT } from "#reports.ts";
import { sourceConditions } from "#sourceConditions.ts";

const MAIN = "src/server/main.ts";
const MIGRATION = /[\\/]migrations[\\/][^\\/]+$/u;
const REPORTER = `${import.meta.resolve("#adapters/reportResolved.ts")}?runner=${nodeProgram.pid}`;

function editedMigration(file: string) {
	return `${file} changed after it was applied, and the database keeps its first version. Write the change as a new migration, or stop pnpm dev and run pnpm db:setup --fresh, which deletes the data in your local database.`;
}

export const developmentHosts = Effect.gen(function* () {
	yield* localSettings;
	const compileCache = yield* Config.String("NODE_COMPILE_CACHE").pipe(Config.withDefault(nodeProgram.compileCache), Effect.orDie);
	// Vite is then the proxy in front of the app, and the app answers another device only through a proxy it trusts.
	const proxied = Option.isSome(yield* networkOrigin.pipe(Effect.orDie)) ? { "TRUSTED_PROXY": "127.0.0.1" } : {};
	const options = { env: { "NODE_COMPILE_CACHE": compileCache, "NODE_ENV": "development", ...proxied }, extendEnv: true, inherit: true } as const;
	const flags = sourceConditions.map((condition) => `--conditions=${condition}`);
	const succeeds = Effect.fnUntraced(function* (command: "migrate" | "setup") {
		return (yield* runCommand(nodeProgram.path, [...flags, MAIN, command], options)).exitCode === 0;
	});

	const pages = yield* Latch.make();
	const [vite, prepared] = yield* Effect.all([viteDevelopment(pages.await), succeeds("setup")], { concurrency: "unbounded" });
	if (!prepared) {
		return yield* new BuildFailure({ message: `${MAIN} setup failed` });
	}

	const loaded = new Set<string>();
	let hosts = yield* Scope.make();
	yield* Effect.addFinalizer((exit) => Scope.close(hosts, exit));
	let down = true;
	const hasWorker = yield* Latch.make();
	const start = Effect.fnUntraced(function* (command: "start" | "worker") {
		const host = yield* startCommand(nodeProgram.path, [...flags, `--import=${REPORTER}`, MAIN, command], { ...options, channel: Stream.never });
		yield* host.channel.pipe(
			Stream.runForEach((report) => {
				if (report === LISTENING_REPORT) {
					return command === "start" ? pages.open : Effect.void;
				}
				if (report === WORKER_REPORT) {
					return hasWorker.open;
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
				return Effect.andThen(pages.open, Effect.logError(`${MAIN} ${command} ended with exit code ${code}. Save a change to start it again.`));
			}),
			Effect.forkScoped,
		);
	});
	const restart = Effect.fnUntraced(function* () {
		yield* pages.close;
		yield* hasWorker.close;
		yield* Scope.close(hosts, Exit.void);
		hosts = yield* Scope.make();
		loaded.clear();
		down = false;
		yield* start("start").pipe(Effect.andThen(hasWorker.await), Effect.andThen(start("worker")), Effect.forkScoped, Scope.provide(hosts));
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
	function migrations() {
		return [...waiting].filter((file) => MIGRATION.test(file)).length;
	}
	const migrate = Effect.fnUntraced(function* () {
		if (!(yield* succeeds("migrate"))) {
			yield* Effect.logError(`${MAIN} migrate failed, so the app was not restarted. Save a change to try again.`);
			return false;
		}
		ledger.applied();
		return true;
	});
	const follow = Effect.fnUntraced(function* () {
		// The files of one save arrive one by one, and the generator starts its round a moment after the first.
		yield* Effect.sleep("50 millis");
		if (!(yield* collect())) {
			return;
		}
		yield* Effect.forEach(ledger.takeEdited(), (file) => Effect.logWarning(editedMigration(path.relative(path.resolve(), file))));
		const known = migrations();
		if ((down || known > 0) && !(yield* migrate())) {
			return;
		}
		if (!(yield* collect())) {
			return;
		}
		const arrivedMeanwhile = migrations() > known;
		if (arrivedMeanwhile && !(yield* migrate())) {
			return;
		}
		const restarts = down || migrations() > 0 || !waiting.isDisjointFrom(loaded);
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
}).pipe(Effect.scoped, Effect.withSpan("Build.development"));
