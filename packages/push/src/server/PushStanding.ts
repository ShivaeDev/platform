import { Schema } from "effect";
import { Model } from "effect/schema";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { owner } from "@shivaedev/sql/owner.ts";

// What stands or is about to stand on one iPhone. The channel comes once Apple made one, and what was withdrawn before that never starts.
// The sealed text is the one it changed to.
class StandingRow extends Model.Class<StandingRow>("StandingRow")({
	apns: Schema.Literals(["development", "production"]),
	channel: Schema.NullOr(Schema.String),
	id: Schema.String,
	key: Schema.NullOr(Schema.String),
	kind: Schema.String,
	owner: owner(Schema.String),
	sealed: Schema.NullOr(Schema.String),
	token: Schema.NullOr(Schema.String),
	withdrawn: Schema.Boolean,
}) {}

export const PushStanding = defineRepository(StandingRow, { table: "push_standing" });
