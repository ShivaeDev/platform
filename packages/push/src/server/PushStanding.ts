import { Effect, Option, Schema } from "effect";
import { Model } from "effect/schema";
import { SqlClient } from "effect/sql";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";

// What stands or is about to stand on one iPhone. The channel comes once Apple made one, and what was withdrawn before that never starts.
// The sealed text is the one it changed to.
class StandingRow extends Model.Class<StandingRow>("StandingRow")({
	apns: Schema.Literals(["development", "production"]),
	channel: Schema.NullOr(Schema.String),
	id: Schema.String,
	kind: Schema.String,
	owner: owner(Schema.String),
	sealed: Schema.NullOr(Schema.String),
	token: Schema.NullOr(Schema.String),
	withdrawn: Schema.Boolean,
}) {}

const Withdrawn = Schema.Struct({ id: Schema.String });

const initialize = Effect.gen(function* () {
	const sql = yield* SqlClient.SqlClient;
	const rows = yield* makeRepository(StandingRow, { tableName: "push_standing" });
	const create = Effect.fn("PushStanding.create")(function* (row: Pick<StandingRow, "apns" | "id" | "kind" | "owner" | "token">) {
		yield* rows.insertVoid({ ...row, channel: null, sealed: null, withdrawn: false });
	});
	const changed = Effect.fn("PushStanding.changed")(function* (id: string, sealed: string) {
		yield* sql`update push_standing set sealed = ${sealed} where id = ${id}`;
	});
	const find = Effect.fn("PushStanding.find")(function* (id: string) {
		return yield* rows.findById(id).pipe(
			Effect.map(Option.some),
			Effect.catchTag("NoSuchElementError", () => Effect.succeed(Option.none<StandingRow>())),
		);
	});
	const forget = Effect.fn("PushStanding.forget")(function* (id: string) {
		yield* rows.delete(id);
	});
	const opened = Effect.fn("PushStanding.opened")(function* (id: string, channel: string) {
		yield* sql`update push_standing set channel = ${channel} where id = ${id}`;
	});
	const standing = Effect.fn("PushStanding.standing")(function* (standingOwner: string, kind: string) {
		return yield* rows.findMany({ where: { kind, owner: standingOwner, withdrawn: false } });
	});
	const withdraw = Effect.fn("PushStanding.withdraw")(function* (standingOwner: string, kind: string) {
		return yield* sql`update push_standing set withdrawn = true where owner = ${standingOwner} and kind = ${kind} and not withdrawn returning id`.pipe(
			Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(Withdrawn))),
		);
	});
	return { changed, create, find, forget, opened, standing, withdraw };
});

export const PushStanding = defineRepository({ id: "@shivaedev/push/PushStanding", initialize });
