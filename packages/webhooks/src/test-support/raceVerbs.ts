import { Array, Effect } from "effect";
import { SecureRandom } from "effect/crypto";
import { SqlClient } from "effect/sql";
import { everyOrder } from "@shivaedev/test-sql/server/everyOrder.ts";
import { deliver } from "#test/deliver.ts";
import type { InboxState } from "#test/host.ts";

const firstReceiptUpdateFails = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	yield* sql`create sequence webhook_story_receipt_updates`;
	yield* sql`create function webhook_story_failure() returns trigger language plpgsql as $$
		begin
			if nextval('webhook_story_receipt_updates') = 1 then raise exception 'the first receipt update fails'; end if;
			return new;
		end $$`;
	yield* sql`create trigger webhook_story_failure before update on webhook_receipts for each row execute function webhook_story_failure()`;
});

export function raceVerbs(state: InboxState, handledJobs: Effect.Effect<readonly string[]>, tell: (line: string) => void) {
	return {
		deliverTwoCopiesAtOnce: Effect.fnUntraced(function* (failure?: "the first receipt update fails") {
			tell(`github sends two copies of the signed issue 42 delivery at once${failure === undefined ? "" : `, and ${failure}`}`);
			const sql = yield* SqlClient.SqlClient;
			if (failure !== undefined) {
				yield* firstReceiptUpdateFails;
			}
			return yield* everyOrder({
				calls: Array.makeBy(2, () => (id: string) => deliver(state, "the signed issue 42 delivery", id)),
				ending: () => handledJobs,
				given: Effect.gen(function* () {
					state.handled.length = 0;
					if (failure !== undefined) {
						yield* sql`alter sequence webhook_story_receipt_updates restart`;
					}
					return yield* (yield* SecureRandom.SecureRandom).uuidV4();
				}),
			});
		}),
	};
}
