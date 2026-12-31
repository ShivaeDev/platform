import { Schema } from "effect";
import { Model } from "effect/schema";
import { collection } from "@shivaedev/changes/keys.ts";
import { jsonb } from "@shivaedev/sql/jsonb.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { Look, Spot, Stage, Strokes } from "#modules/chalk/shapes.ts";

const Id = Model.Field({ json: Schema.Int, select: Schema.Int, update: Schema.Int });

export class Creature extends Model.Class<Creature>("Creature")({
	...Look.fields,
	id: Id,
	userId: owner(Schema.String),
}) {}

export class Note extends Model.Class<Note>("Note")({
	...Spot.fields,
	createdAt: Model.DateTimeInsertFromDate,
	creatureId: Schema.Int,
	endedAt: Schema.NullOr(Schema.DateTimeUtcFromDate),
	id: Id,
	stage: Stage,
	strokes: Model.Field({
		insert: jsonb(Schema.NullOr(Strokes)),
		json: Schema.NullOr(Strokes),
		select: jsonb(Schema.NullOr(Strokes)),
		update: jsonb(Schema.NullOr(Strokes)),
	}),
	text: Schema.NullOr(Schema.String),
	userId: owner(Schema.String),
	wiperId: Schema.NullOr(Schema.Int),
}) {}

export const creatures = collection("creatures", Schema.Int);
export const notes = collection("notes", Schema.Int);
