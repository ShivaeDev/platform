import { Context, Data, Effect, Layer } from "effect";
import { SqlClient } from "effect/sql";
import type { AccountHandOver } from "#server/better-auth/accountDeletion.ts";

export class HandOverRefused extends Data.TaggedError("HandOverRefused") {}

export class ProjectHandOver extends Context.Service<ProjectHandOver, AccountHandOver<HandOverRefused>>()(
	"@shivaedev/identity/test/ProjectHandOver",
) {}

export function projectsGoToBob(ending: Effect.Effect<void, HandOverRefused> = Effect.void) {
	return Layer.effect(ProjectHandOver)(
		Effect.map(SqlClient.SqlClient, (sql) => ({
			handOver: Effect.fn("ProjectHandOver.handOver")(function* (userId: string) {
				yield* Effect.orDie(sql`update projects set user_id = (select id from "user" where name = 'bob') where user_id = ${userId}`);
				yield* ending;
			}),
		})),
	);
}
