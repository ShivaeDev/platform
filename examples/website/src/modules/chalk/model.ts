import { Schema } from "effect";
import { Model } from "effect/schema";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { jsonb } from "@shivaedev/sql/jsonb.ts";
import { owner } from "@shivaedev/sql/owner.ts";
import { Petals } from "#modules/chalk/Flower.ts";
import { Brush, CreatureLook, NoteStage, Pieces, Placement, WiperPath } from "#modules/chalk/shapes.ts";

const GeneratedId = Model.Field({ json: Schema.Int, select: Schema.Int, update: Schema.Int });

// The tables of the chalkboard, the page that visitors draw on together. Each visitor has a creature, their avatar, and what they leave behind
// carries its id: notes, each a text or a drawn line, the paths of the wiper that rubs chalk out, and flowers. A text is checked for links and rude
// words before it goes live for everyone. A note ends when it is refused, wiped away or 15 minutes old. Browsers read notes and wiper paths in blocks
// of consecutive ids, so that a new one makes them read only its own block again. PostgreSQL computes the block number in a generated column: the id
// divided by 25 for a note and by 100 for a wiper path.
export class Creature extends Model.Class<Creature>("Creature")({
	...CreatureLook.fields,
	id: GeneratedId,
	userId: owner(Schema.String),
}) {}

const BlockNumberFromDatabase = Model.Field({ json: Schema.Int, select: bucket(Schema.Int) });

const NullableTime = Schema.NullOr(Schema.DateTimeUtcFromDate);

export class Note extends Model.Class<Note>("Note")({
	...Placement.fields,
	...Brush.fields,
	block: BlockNumberFromDatabase,
	checkedAt: NullableTime,
	createdAt: Schema.DateTimeUtcFromDate,
	creatureId: Schema.Int,
	endedAt: NullableTime,
	id: GeneratedId,
	liveAt: NullableTime,
	pieces: jsonb(Schema.NullOr(Pieces)),
	stage: NoteStage,
	text: Schema.NullOr(Schema.String),
	userId: owner(Schema.String),
}) {}

// A drawn note also has one row here, which gets a new piece every half second while the visitor draws. `Note.pieces` stays null until the line is
// done and all pieces are copied there. 15 minutes after a piece was drawn, a background job, the janitor, takes it off the page. It only raises the
// count `sweptPieces`, because the page can still replay the whole line. Each change makes every browser repeat the queries that read the table, so
// the pieces have a table of their own: only its small query runs again, not the notes.
export class Line extends Model.Class<Line>("Line")({
	done: Schema.Boolean,
	noteId: Schema.Int,
	pieces: jsonb(Pieces),
	sweptPieces: Schema.Int,
	updatedAt: Schema.DateTimeUtcFromDate,
}) {}

export class WiperPathRow extends Model.Class<WiperPathRow>("WiperPathRow")({
	...WiperPath.fields,
	beganAt: Schema.DateTimeUtcFromDate,
	block: BlockNumberFromDatabase,
	creatureId: Schema.Int,
	id: GeneratedId,
	points: jsonb(WiperPath.fields.points),
	savedAt: Schema.DateTimeUtcFromDate,
}) {}

export class FlowerRow extends Model.Class<FlowerRow>("FlowerRow")({
	creatureId: Schema.Int,
	id: GeneratedId,
	petals: jsonb(Petals),
	plantedAt: Schema.DateTimeUtcFromDate,
	userId: owner(Schema.String),
}) {}

export const creatures = collection("creatures", Schema.Int);
export const notes = collection("notes", Schema.Int, { block: Schema.Int });
export const lines = collection("lines", Schema.Int);
export const wiperPaths = collection("wiper_paths", Schema.Int, { block: Schema.Int });
export const flowers = collection("flowers", Schema.Int);
