import { Schema } from "effect";
import { Model } from "effect/schema";
import { collection } from "@shivaedev/changes/keys.ts";
import { jsonb } from "@shivaedev/sql/jsonb.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { Gone, Look, Spot, Stage, Strokes } from "#modules/chalk/shapes.ts";

const Id = Model.Field({ json: Schema.Int, select: Schema.Int, update: Schema.Int });

export class Creature extends Model.Class<Creature>("Creature")({
	...Look.fields,
	id: Id,
	userId: owner(Schema.String),
}) {}

function json<T extends Schema.Codec<unknown, unknown>>(schema: T) {
	return Model.Field({ insert: jsonb(schema), json: schema, select: jsonb(schema), update: jsonb(schema) });
}

const Moment = Schema.NullOr(Schema.DateTimeUtcFromDate);

export class Note extends Model.Class<Note>("Note")({
	...Spot.fields,
	checkedAt: Moment,
	createdAt: Schema.DateTimeUtcFromDate,
	creatureId: Schema.Int,
	endedAt: Moment,
	gone: json(Gone),
	id: Id,
	liveAt: Moment,
	stage: Stage,
	strokes: json(Schema.NullOr(Strokes)),
	text: Schema.NullOr(Schema.String),
	userId: owner(Schema.String),
	wipedAt: Moment,
	wiperId: Schema.NullOr(Schema.Int),
}) {}

// A line while it is drawn. It has a table of its own, so that each new piece of it is news only for who watches lines grow.
export class Line extends Model.Class<Line>("Line")({
	noteId: Schema.Int,
	strokes: json(Strokes),
	updatedAt: Schema.DateTimeUtcFromDate,
}) {}

export const creatures = collection("creatures", Schema.Int);
export const notes = collection("notes", Schema.Int);
export const lines = collection("lines", Schema.Int);
