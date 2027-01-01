import { Effect, Schema } from "effect";
import { collection } from "@shivaedev/changes/keys.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { defineRepository } from "#defineRepository.ts";
import { makeRepository } from "#test/makeRepository.ts";
import {
	BooleanBucket,
	HiddenBucket,
	HiddenOwner,
	host,
	keyedBy,
	Note,
	NoteHeading,
	SealedBucket,
	SealedOwner,
	Step,
	Tag,
	TwoOwners,
	UnmarkedStep,
} from "#test/markedModels.ts";
import { Connection, Credential } from "#test/secrets.ts";

host.it("the host learns which table holds whose rows from each repository it builds", [], function* ({ ownedAfter }) {
	const notes = makeRepository(Note, { table: collection("notes", Schema.Number, { authorId: Schema.String }) });

	const owned = yield* ownedAfter([
		notes,
		notes,
		makeRepository(NoteHeading, { table: "notes" }),
		makeRepository(NoteHeading, { table: "archived_notes" }),
		makeRepository(Step, { table: "checklistSteps" }),
		makeRepository(Tag, { table: "noteTags" }),
	]);

	yield* outcomes([
		[
			"owned tables",
			owned.map(({ model, owner, table }) => [model, table, owner.field, owner.column]),
			[
				[Note, "notes", "authorId", "author_id"],
				[NoteHeading, "notes", "authorId", "author_id"],
				[NoteHeading, "archived_notes", "authorId", "author_id"],
				[Step, "checklist_steps", "userId", "user_id"],
			],
		],
	]);
});

host.it("an owner that cannot select a person's rows is refused", [], function* ({ built }) {
	const refused = "but it must decode to the plain user id that selects a person's rows for export and erasure";

	yield* outcomes([
		[
			"two owners",
			() => built(makeRepository(TwoOwners, { table: "rows" })),
			'died with Repository for rows: owner fields ["authorId","editorId"] each claim the row\'s person; mark exactly one field as owner',
		],
		[
			"a server-only owner",
			() => built(makeRepository(HiddenOwner, { table: "rows" })),
			`died with Repository for rows: owner field ["token"] is server-only, ${refused}`,
		],
		[
			"an encrypted owner",
			() => built(makeRepository(SealedOwner, { table: "rows" })),
			`died with Repository for rows: owner field ["token"] is encrypted, ${refused}`,
		],
	]);
});

host.it("a model that marks no owner never stands in for one of the same name that does", [], function* ({ built }) {
	const Steps = defineRepository(Step, { table: "steps" });
	const Unmarked = defineRepository(UnmarkedStep, { table: "steps" });
	yield* outcomes([
		["her steps", () => built(Effect.provide(Steps, Unmarked.layer)), "died with Service not found: table steps (Step of id, userId as owner)"],
	]);
});

host.it("a repository whose lists its collection cannot announce is refused", [], function* ({ built }) {
	yield* outcomes([
		[
			"a boolean list",
			() => built(makeRepository(BooleanBucket, { table: keyedBy("done") })),
			'died with Bucket registration for rows: fields ["done"] must decode to strings, numbers or absent values',
		],
		[
			"a collection with another list",
			() => built(makeRepository(Note, { table: keyedBy("title") })),
			'died with Bucket registration for rows: collection bucket fields ["title"] must equal model bucket fields ["authorId"]',
		],
		[
			"no collection",
			() => built(makeRepository(Note, { table: "rows" })),
			'died with Bucket registration for rows: model bucket fields ["authorId"] need a collection as the repository\'s table in place of its name: one named "rows" with exactly those bucket fields',
		],
	]);
});

host.it("a secret is refused wherever rows are matched by it or its value would be announced", [], function* ({ built }) {
	const sealed =
		'died with Repository for rows: encrypted fields ["token"] cannot be an ID column, a bucket or a conflict column, because every write seals them under a fresh random nonce, so equal values never match; key the table by another column';
	function hidden(field: string) {
		return `died with Repository for rows: server-only fields ["${field}"] cannot be an ID column or a bucket, because their values would be announced as change keys; key the table by another column`;
	}

	yield* outcomes([
		["an encrypted ID", () => built(makeRepository(Connection, { idColumn: "token", table: "rows" })), sealed],
		["an encrypted list", () => built(makeRepository(SealedBucket, { table: keyedBy("token") })), sealed],
		["an encrypted conflict column", () => built(makeRepository(Connection, { conflictColumns: ["token"], table: "rows" })), sealed],
		["a server-only ID", () => built(makeRepository(Credential, { idColumn: "digest", table: "rows" })), hidden("digest")],
		["a server-only list", () => built(makeRepository(HiddenBucket, { table: keyedBy("token") })), hidden("token")],
	]);
});
