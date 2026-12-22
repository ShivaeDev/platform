import { Context, Effect, Option, Schedule, type Scope } from "effect";
import type { Permission } from "@shivaedev/access/permission.ts";
import type { AuthUnavailable, Forbidden } from "@shivaedev/errors/taxonomy.ts";
import { socketMonitor } from "#server/adapters/socketMonitor.ts";
import type { SessionShape } from "#server/session.ts";

export type SessionSnapshot = SessionShape & { readonly user: { readonly permissions?: readonly Permission[] } };
type Lookup = Effect.Effect<Option.Option<SessionSnapshot>, AuthUnavailable | Forbidden>;

export class SocketSession extends Context.Service<
	SocketSession,
	{
		readonly lookup: (key: object, lookup: Lookup) => Lookup;
		readonly monitor: <E, R>(check: Effect.Effect<void, E, R>) => Effect.Effect<never, E, R | Scope.Scope>;
	}
>()("@shivaedev/identity/SocketSession") {}

const REVALIDATION_INTERVAL = "30 seconds";

// The first check runs one interval after start, and the repeat only ends on a failed check, so success is typed never for the races it joins.
function everyInterval<E, R>(check: Effect.Effect<void, E, R>) {
	return Effect.repeat(check, Schedule.spaced(REVALIDATION_INTERVAL)).pipe(Effect.delay(REVALIDATION_INTERVAL), Effect.andThen(Effect.never));
}

export const makeSocketSession = Effect.fnUntraced(function* () {
	const pending = new Map<object, Lookup>();
	const checks = new Set<Effect.Effect<void>>();
	yield* everyInterval(Effect.suspend(() => Effect.forEach([...checks], (check) => check, { concurrency: "unbounded", discard: true }))).pipe(
		Effect.forkScoped,
	);
	return SocketSession.of({
		lookup: (key, lookup) =>
			Effect.gen(function* () {
				let batch = pending.get(key);
				if (batch === undefined) {
					batch = yield* Effect.cached(Effect.yieldNow.pipe(Effect.andThen(lookup), Effect.ensuring(Effect.sync(() => pending.delete(key)))));
					pending.set(key, batch);
				}
				return yield* batch;
			}),
		monitor: socketMonitor(checks),
	});
});

export function revalidateSession<E, R>(check: Effect.Effect<void, E, R>) {
	return Effect.flatMap(
		Effect.serviceOption(SocketSession),
		Option.match({
			onNone: () => everyInterval(check),
			onSome: (socket) => Effect.scoped(socket.monitor(check)),
		}),
	);
}
