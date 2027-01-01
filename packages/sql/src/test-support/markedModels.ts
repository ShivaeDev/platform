import { Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { clientOptions } from "#clientOptions.ts";
import { encrypted } from "#encrypted.ts";
import { owner } from "#owner.ts";
import { collectRepositoryModels, RepositoryModels } from "#RepositoryModels.ts";
import { serverOnly } from "#serverOnly.ts";
import { attempt } from "#test/outcome.ts";
import { sqlStory } from "#test/sqlStory.ts";

const Id = Schema.Number;
const BUCKET = { "@shivaedev/changes/bucket": true };
const OWNER = { "@shivaedev/sql/owner": true };

// bucket() and owner() refuse such a field in their types, so these carry the mark that code without types would set.
function marked(
	field: ReturnType<typeof encrypted<typeof Schema.String>> | ReturnType<typeof serverOnly<typeof Schema.String>>,
	mark: Readonly<Record<string, boolean>>,
) {
	return Model.Field({ ...field.schemas, select: field.schemas.select.annotate(mark) });
}

export class Note extends Model.Class<Note>("Note")({ authorId: owner(bucket(Schema.String)), id: Id }) {}
export class NoteHeading extends Model.Class<NoteHeading>("NoteHeading")({ authorId: owner(Schema.String), id: Id }) {}
export class Step extends Model.Class<Step>("Step")({ id: Id, userId: owner(Schema.NullOr(Schema.String)) }) {}
export class UnmarkedStep extends Model.Class<UnmarkedStep>("Step")({ id: Id, userId: Schema.NullOr(Schema.String) }) {}
export class Tag extends Model.Class<Tag>("Tag")({ id: Id, name: Schema.String }) {}

export class TwoOwners extends Model.Class<TwoOwners>("TwoOwners")({ authorId: owner(Schema.String), editorId: owner(Schema.String), id: Id }) {}
export class SealedOwner extends Model.Class<SealedOwner>("SealedOwner")({ id: Id, token: marked(encrypted(Schema.String), OWNER) }) {}
export class HiddenOwner extends Model.Class<HiddenOwner>("HiddenOwner")({ id: Id, token: marked(serverOnly(Schema.String), OWNER) }) {}
export class SealedBucket extends Model.Class<SealedBucket>("SealedBucket")({ id: Id, token: marked(encrypted(Schema.String), BUCKET) }) {}
export class HiddenBucket extends Model.Class<HiddenBucket>("HiddenBucket")({ id: Id, token: marked(serverOnly(Schema.String), BUCKET) }) {}
export class BooleanBucket extends Model.Class<BooleanBucket>("BooleanBucket")({ done: Schema.Boolean.annotate(BUCKET), id: Id }) {}

export function keyedBy(field: string) {
	return collection("rows", Schema.Number, { [field]: Schema.String });
}

// The tables with an owner that the host knows of after building these repositories.
function ownedAfter<E, R>(builds: readonly Effect.Effect<unknown, E, R>[]) {
	return Effect.all(builds).pipe(
		Effect.andThen(RepositoryModels),
		Effect.flatMap(({ owned }) => owned),
		Effect.provide(collectRepositoryModels),
	);
}

export const host = sqlStory({
	client: clientOptions({}),
	name: "a host that builds repositories",
	repositories: Effect.all({}),
	tables: "",
	verbs: { built: attempt, ownedAfter },
});
