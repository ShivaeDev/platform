import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { ownerMarks } from "#test/ownerMarks.ts";

ownerMarks.it("the host learns which table holds whose rows from each repository it builds", [], function* ({ build, owned }) {
	yield* outcomes([
		["notes", () => build("notes owned by their author bucket"), "built"],
		["the same notes again", () => build("notes owned by their author bucket"), "built"],
		["their headings", () => build("note headings over the notes table"), "built"],
		["archived headings", () => build("note headings over the archived notes table"), "built"],
		["checklist steps", () => build("checklist steps owned by their user"), "built"],
		["tags nobody owns", () => build("unowned note tags"), "built"],
		[
			"owned tables",
			() => owned(),
			[
				"Note in notes by authorId (author_id)",
				"NoteHeading in notes by authorId (author_id)",
				"NoteHeading in archived_notes by authorId (author_id)",
				"Step in checklist_steps by userId (user_id)",
			],
		],
	]);
});

ownerMarks.it("an owner that cannot select a person's rows is refused", [], function* ({ build, owned }) {
	yield* outcomes([
		[
			"two owners",
			() => build("co-authored notes with two owner fields"),
			'dies with OwnerFieldError: Repository for co_authored_notes: owner fields ["authorId","editorId"] each claim the row\'s person; mark exactly one field as owner',
		],
		[
			"a server-only owner",
			() => build("notes owned by a server-only token"),
			'dies with OwnerFieldError: Repository for hidden_owner_notes: owner field ["ownerToken"] is server-only, but it must decode to the plain user id that selects a person\'s rows for export and erasure',
		],
		[
			"an encrypted owner",
			() => build("notes owned by an encrypted token"),
			'dies with OwnerFieldError: Repository for sealed_owner_notes: owner field ["ownerToken"] is encrypted, but it must decode to the plain user id that selects a person\'s rows for export and erasure',
		],
		[
			"an owner bucket without its collection",
			() => build("notes keyed by tableName in place of their collection"),
			'dies with BucketRegistrationError: Bucket registration for notes: model bucket fields ["authorId"] need the repository\'s collection option in place of tableName: a collection named "notes" with exactly those bucket fields',
		],
		["owned tables", () => owned(), []],
	]);
});
