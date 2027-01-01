import { Schema } from "effect";
import { Model } from "effect/schema";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { jsonb } from "@shivaedev/sql/jsonb.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { Petals } from "#modules/chalk/Flower.ts";
import { Look, Rub, Spot, Stage, Stroke, Strokes } from "#modules/chalk/shapes.ts";

const Id = Model.Field({ json: Schema.Int, select: Schema.Int, update: Schema.Int });

export class Creature extends Model.Class<Creature>("Creature")({
	...Look.fields,
	id: Id,
	userId: owner(Schema.String),
}) {}

// Notes and rubs are read in blocks of their ids, which PostgreSQL counts.
const Block = Model.Field({ json: Schema.Int, select: bucket(Schema.Int) });

function json<T extends Schema.Codec<unknown, unknown>>(schema: T) {
	return Model.Field({ insert: jsonb(schema), json: schema, select: jsonb(schema), update: jsonb(schema) });
}

const Moment = Schema.NullOr(Schema.DateTimeUtcFromDate);

export class Note extends Model.Class<Note>("Note")({
	...Spot.fields,
	...Stroke.fields,
	block: Block,
	checkedAt: Moment,
	createdAt: Schema.DateTimeUtcFromDate,
	creatureId: Schema.Int,
	endedAt: Moment,
	id: Id,
	liveAt: Moment,
	stage: Stage,
	strokes: json(Schema.NullOr(Strokes)),
	text: Schema.NullOr(Schema.String),
	userId: owner(Schema.String),
}) {}

// A line while it is drawn. It has a table of its own, so that each new piece of it, and each one that the janitor takes, is news only for who watches lines.
export class Line extends Model.Class<Line>("Line")({
	done: Schema.Boolean,
	noteId: Schema.Int,
	strokes: json(Strokes),
	swept: Schema.Int,
	updatedAt: Schema.DateTimeUtcFromDate,
}) {}

export class RubRow extends Model.Class<RubRow>("RubRow")({
	...Rub.fields,
	beganAt: Schema.DateTimeUtcFromDate,
	block: Block,
	creatureId: Schema.Int,
	id: Id,
	points: json(Rub.fields.points),
	rubbedAt: Schema.DateTimeUtcFromDate,
}) {}

export class FlowerRow extends Model.Class<FlowerRow>("FlowerRow")({
	creatureId: Schema.Int,
	id: Id,
	petals: json(Petals),
	plantedAt: Schema.DateTimeUtcFromDate,
	userId: owner(Schema.String),
}) {}

export const creatures = collection("creatures", Schema.Int);
export const notes = collection("notes", Schema.Int, { block: Schema.Int });
export const lines = collection("lines", Schema.Int);
export const rubs = collection("rubs", Schema.Int, { block: Schema.Int });
export const flowers = collection("flowers", Schema.Int);
