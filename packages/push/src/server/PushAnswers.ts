import { Schema } from "effect";
import { Model } from "effect/schema";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { owner } from "@shivaedev/sql/owner.ts";

class PushAnswer extends Model.Class<PushAnswer>("PushAnswer")({
	data: Schema.String,
	expiresAt: Schema.Date,
	id: Schema.String,
	// Of a message that stays, whose answers end with it.
	key: Schema.NullOr(Schema.String),
	kind: Schema.NullOr(Schema.String),
	owner: owner(Schema.String),
	usedAt: Schema.NullOr(Schema.Date),
}) {}

export const PushAnswers = defineRepository(PushAnswer, { table: "push_answers" });
