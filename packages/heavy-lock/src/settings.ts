import { Config, Effect, Option, Path } from "effect";
import { HeavyLockError } from "#error.ts";
import { HOLDER_ID_ENV } from "#holder.ts";

const Environment = Config.all({
	ci: Config.String("CI").pipe(Config.withDefault("")),
	home: Config.option(Config.NonEmptyString("HOME")),
	inherited: Config.option(Config.NonEmptyString(HOLDER_ID_ENV)),
	lock: Config.option(Config.NonEmptyString("HEAVY_PROCESS_LOCK")),
}).pipe(Effect.withSpan("HeavyLock.readSettings"));

export interface Settings {
	readonly ci: boolean;
	readonly inherited: Option.Option<string>;
	readonly lock: string;
}

export const readSettings = Effect.gen(function* () {
	const environment = yield* Environment.pipe(
		Effect.mapError((cause) => new HeavyLockError({ cause, message: "Could not read the heavy-lock environment." })),
	);
	const path = yield* Path.Path;
	const homeLock = Option.map(environment.home, (home) => path.join(home, ".cache", "heavy-process.lock"));
	const lock = Option.orElse(environment.lock, () => homeLock);
	if (Option.isNone(lock)) {
		return yield* new HeavyLockError({ message: "Set HOME or HEAVY_PROCESS_LOCK to locate the lock file." });
	}
	return { ci: environment.ci !== "", inherited: environment.inherited, lock: lock.value } satisfies Settings;
}).pipe(Effect.withSpan("HeavyLock.readSettings"));
