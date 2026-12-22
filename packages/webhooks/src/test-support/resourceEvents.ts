import { Data, Effect, Schema } from "effect";
import type { SqlClient } from "effect/sql";
import { webhookEvent, webhookJob } from "#server/registration.ts";
import { issueQueue, Payload } from "#test/fixture.ts";

class MappingRefused extends Data.TaggedError("MappingRefused") {}

// The closing resource asks on a connection of its own, which sees the receipt only once the delivery's transaction has committed.
export function resourceEvents(lifecycle: string[], outside: SqlClient.SqlClient) {
	function resource(id: string) {
		return Effect.acquireRelease(
			Effect.sync(() => lifecycle.push("opened")),
			() =>
				Effect.gen(function* () {
					const receipts = yield* outside`select 1 from webhook_receipts where delivery_id = ${id}`.pipe(Effect.orDie);
					lifecycle.push(receipts.length === 0 ? "closed before the receipt committed" : "closed after the receipt committed");
				}),
		);
	}
	return {
		resource: webhookEvent(Payload, ({ issue }, { id }) => resource(id).pipe(Effect.as([webhookJob(issueQueue, { number: issue.number })]))),
		"resource_refused": webhookEvent(Schema.Unknown, (_payload, { id }) => resource(id).pipe(Effect.andThen(Effect.fail(new MappingRefused())))),
	};
}
