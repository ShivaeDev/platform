import { Schema } from "effect";
import { collection } from "@shivaedev/changes/keys.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { makeRepository } from "#repository.ts";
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
} from "#test/markedModels.ts";
import { attempt } from "#test/outcome.ts";
import { Connection, Credential } from "#test/secrets.ts";

host.it("the host learns which table holds whose rows from each repository it builds", [], function* ({ ownedAfter }) {
	const notes = makeRepository(Note, { collection: collection("notes", Schema.Number, { authorId: Schema.String }) });

	const owned = yield* ownedAfter([
		notes,
		notes,
		makeRepository(NoteHeading, { tableName: "notes" }),
		makeRepository(NoteHeading, { tableName: "archived_notes" }),
		makeRepository(Step, { tableName: "checklistSteps" }),
		makeRepository(Tag, { tableName: "noteTags" }),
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

host.it("an owner that cannot select a person's rows is refused", [], function* () {
	const refused = "but it must decode to the plain user id that selects a person's rows for export and erasure";

	yield* outcomes([
		[
			"two owners",
			() => attempt(makeRepository(TwoOwners, { tableName: "rows" })),
			'died with Repository for rows: owner fields ["authorId","editorId"] each claim the row\'s person; mark exactly one field as owner',
		],
		[
			"a server-only owner",
			() => attempt(makeRepository(HiddenOwner, { tableName: "rows" })),
			`died with Repository for rows: owner field ["token"] is server-only, ${refused}`,
		],
		[
			"an encrypted owner",
			() => attempt(makeRepository(SealedOwner, { tableName: "rows" })),
			`died with Repository for rows: owner field ["token"] is encrypted, ${refused}`,
		],
	]);
});

host.it("a repository whose lists its collection cannot announce is refused", [], function* () {
	yield* outcomes([
		[
			"a boolean list",
			() => attempt(makeRepository(BooleanBucket, { collection: keyedBy("done") })),
			'died with Bucket registration for rows: fields ["done"] must decode to strings, numbers or absent values',
		],
		[
			"a collection with another list",
			() => attempt(makeRepository(Note, { collection: keyedBy("title") })),
			'died with Bucket registration for rows: collection bucket fields ["title"] must equal model bucket fields ["authorId"]',
		],
		[
			"no collection",
			() => attempt(makeRepository(Note, { tableName: "rows" })),
			'died with Bucket registration for rows: model bucket fields ["authorId"] need the repository\'s collection option in place of tableName: a collection named "rows" with exactly those bucket fields',
		],
	]);
});

host.it("a secret is refused wherever rows are matched by it or its value would be announced", [], function* () {
	const sealed =
		'died with Repository for rows: encrypted fields ["token"] cannot be an ID column, a bucket or a conflict column, because every write seals them under a fresh random nonce, so equal values never match; key the table by another column';
	function hidden(field: string) {
		return `died with Repository for rows: server-only fields ["${field}"] cannot be an ID column or a bucket, because their values would be announced as change keys; key the table by another column`;
	}

	yield* outcomes([
		["an encrypted ID", () => attempt(makeRepository(Connection, { idColumn: "token", tableName: "rows" })), sealed],
		["an encrypted list", () => attempt(makeRepository(SealedBucket, { collection: keyedBy("token") })), sealed],
		["an encrypted conflict column", () => attempt(makeRepository(Connection, { conflictColumns: ["token"], tableName: "rows" })), sealed],
		["a server-only ID", () => attempt(makeRepository(Credential, { idColumn: "digest", tableName: "rows" })), hidden("digest")],
		["a server-only list", () => attempt(makeRepository(HiddenBucket, { collection: keyedBy("token") })), hidden("token")],
	]);
});
