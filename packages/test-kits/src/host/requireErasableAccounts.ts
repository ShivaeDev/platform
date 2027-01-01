import { type Context, Deferred, Effect, Layer } from "effect";
import { accountData } from "@shivaedev/identity/server/better-auth/accountData.ts";
import type { AuthDeclaration } from "@shivaedev/identity/server/better-auth/define.ts";
import { RepositoryModels } from "@shivaedev/sql/RepositoryModels.ts";
import { requireHandOver } from "#host/requireHandOver.ts";
import { requireOwners } from "#host/requireOwners.ts";
import { requireUniqueKeys } from "#host/requireUniqueKeys.ts";

const NOBODY = "00000000-0000-0000-0000-000000000000";

// Every story starts the same app on a copy of the same database, so the first start of an app in a worker answers for the others.
const erasable = new WeakSet<object>();

// Deletes the account of nobody once the host is up, so a table that would hold up every deletion and every copy of an account's data stops
// the tests instead. The host's repositories report their models to a collector of its own, which only a Layer built beside them can read.
export function requireErasableAccounts<A, E, R>(
	app: { readonly auth: AuthDeclaration },
	hostWith: (collector: Layer.Layer<never>) => Layer.Layer<A, E, R>,
) {
	if (erasable.has(app)) {
		return hostWith(Layer.empty);
	}
	return Layer.unwrap(
		Effect.gen(function* () {
			const collected = yield* Deferred.make<Context.Service.Shape<typeof RepositoryModels>>();
			const collector = Layer.effectDiscard(Effect.flatMap(RepositoryModels, (models) => Deferred.succeed(collected, models)));
			const erased = Effect.gen(function* () {
				const models = yield* Deferred.await(collected);
				yield* requireUniqueKeys().pipe(Effect.provideService(RepositoryModels, models));
				yield* requireOwners().pipe(Effect.provideService(RepositoryModels, models));
				yield* requireHandOver().pipe(Effect.provideService(RepositoryModels, models));
				yield* accountData(app.auth).eraseOwnedRows(NOBODY).pipe(Effect.provideService(RepositoryModels, models));
				erasable.add(app);
			}).pipe(Effect.orDie, Effect.withSpan("TestKits.requireErasableAccounts"));
			return Layer.effectDiscard(erased).pipe(Layer.provideMerge(hostWith(collector)));
		}),
	);
}
