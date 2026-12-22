import { Effect, Schema } from "effect";
import { Model } from "effect/schema";
import { bucket } from "@shivaedev/changes/buckets.ts";
import { collection } from "@shivaedev/changes/keys.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { makeRepository } from "#repository.ts";
import { buildOutcome } from "#test/buildOutcome.ts";
import { onPostgres } from "#test/engines.ts";

const TABLE = "bucket_registration";

class Flagged extends Model.Class<Flagged>("BucketRegistrationFlagged")({
	id: Schema.Number,
	// bucket() refuses a boolean in its types, so this row carries the mark an untyped caller would set.
	value: Schema.Boolean.annotate({ "@shivaedev/changes/bucket": true }),
}) {}

class Diary extends Model.Class<Diary>("BucketRegistrationDiary")({
	flag: Schema.Boolean,
	id: Schema.Number,
	owner: Schema.String,
}) {}

class Owned extends Model.Class<Owned>("BucketRegistrationOwned")({
	id: Schema.Number,
	ownerId: bucket(Schema.String),
}) {}

const registrations = {
	"a boolean list": makeRepository(Flagged, { collection: collection(TABLE, Schema.Number, { value: Schema.String }) }),
	"a collection with another list": makeRepository(Owned, { collection: collection(TABLE, Schema.Number, { title: Schema.String }) }),
	"a pair with a boolean": makeRepository(Diary, { collection: collection(TABLE, Schema.Number, {}, { pair: ["owner", "flag"] }) }),
	"a pair with a missing field": makeRepository(Diary, { collection: collection(TABLE, Schema.Number, {}, { pair: ["owner", "missing"] }) }),
	"no collection": makeRepository(Owned, { tableName: TABLE }),
};

export const bucketRegistration = storyKit({
	...onPostgres,
	create: () => Effect.succeed({}),
	name: "bucket registration",
	stages: [],
	verbs: (_engine, story) => ({
		register: (registration: keyof typeof registrations) =>
			Effect.suspend(() => {
				story.tell(`a repository registers ${registration}`);
				return buildOutcome(registrations[registration], "registered");
			}),
	}),
});
