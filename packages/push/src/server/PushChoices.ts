import { Schema } from "effect";
import { Model } from "effect/schema";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { defineRepository } from "@shivaedev/sql/defineRepository.ts";
import { owner } from "@shivaedev/sql/owner.ts";

class PushChoice extends Model.Class<PushChoice>("PushChoice")({
	kind: Schema.String,
	owner: owner(bucket(Schema.String)),
	silent: Schema.Boolean,
	wanted: Schema.Boolean,
}) {}

export const pushChoices = collection("push_choices", Schema.String, { owner: Schema.String });

export const PushChoices = defineRepository(PushChoice, { idColumn: ["owner", "kind"], table: pushChoices });
