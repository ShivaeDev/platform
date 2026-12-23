import { Context, Data, Effect, Layer } from "effect";
import { SqlClient } from "effect/sql";
import type { AccountHandOver } from "#server/better-auth/accountDeletion.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";

export class HandOverRefused extends Data.TaggedError("HandOverRefused") {}

export class ProjectHandOver extends Context.Service<ProjectHandOver, AccountHandOver<HandOverRefused>>()(
	"@shivaedev/identity/test/ProjectHandOver",
) {}

export function projectsGoToBob(ending: Effect.Effect<void, HandOverRefused> = Effect.void) {
	return Layer.effect(ProjectHandOver)(
		Effect.map(Effect.all([SqlClient.SqlClient, authTestDatabase]), ([sql, storage]) => ({
			handOver: Effect.fn("ProjectHandOver.handOver")(function* (userId: string) {
				const bob = (yield* Effect.orDie(storage.users)).find(({ name }) => name === "bob");
				yield* Effect.orDie(sql`update projects set user_id = ${bob?.id ?? null} where user_id = ${userId}`);
				yield* ending;
			}),
		})),
	);
}
