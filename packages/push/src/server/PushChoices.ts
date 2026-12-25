import { Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { makeRepository } from "@shivaedev/sql/repository.ts";

class PushChoice extends Model.Class<PushChoice>("PushChoice")({
	kind: Schema.String,
	owner: owner(bucket(Schema.String)),
	wanted: Schema.Boolean,
}) {}

export const pushChoices = collection("push_choices", Schema.String, { owner: Schema.String });

const initialize = Effect.gen(function* () {
	const rows = yield* makeRepository(PushChoice, {
		collection: pushChoices,
		conflictColumns: ["owner", "kind"],
		idColumn: ["owner", "kind"],
		spanPrefix: "PushChoices",
	});
	const choose = Effect.fn("PushChoices.choose")(function* (choiceOwner: string, kind: string, wanted: boolean) {
		yield* rows.upsert({ kind, owner: choiceOwner, wanted }, { updateColumns: ["wanted"] });
	});
	// Only what the person chose. A kind that is not in it is as the app starts it.
	const ofOwner = Effect.fn("PushChoices.ofOwner")(function* (choiceOwner: string) {
		const chosen = yield* rows.findMany({ where: { owner: choiceOwner } });
		return new Map(chosen.map(({ kind, wanted }) => [kind, wanted]));
	});
	return { choose, ofOwner };
});

export const PushChoices = defineRepository({ id: "@shivaedev/push/PushChoices", initialize });
