import * as HttpStatus from "effect/http/HttpStatus";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { signedInAs, withoutRole } from "#test/app/memberTraits.ts";
import { app, signedIn } from "#test/app/story.ts";

const BROKEN = "failed with internal server error";
const BROKEN_PAGE = "HTTP 500";
const FORBIDDEN = "failed with forbidden";
const FORBIDDEN_PAGE = "HTTP 403";
const NO_ROLE = "Stored user role is missing. Generate and apply an auth migration with defaultRole, then use assignRole for administrators.";
const REFUSED = {
	books: FORBIDDEN,
	frontPage: FORBIDDEN_PAGE,
	notes: FORBIDDEN,
	notesPage: FORBIDDEN_PAGE,
	sessions: FORBIDDEN,
	shredder: FORBIDDEN,
};
const UNAVAILABLE = "failed with auth unavailable";
const UNAVAILABLE_PAGE = "HTTP 503";

app.it(
	"each member opens the doors that the role's permissions name, a stranger opens none, and no refused handler runs",
	[signedInAs({ alice: "member", bob: "guest", carol: "accountant", owner: "owner" })],
	function* ({ openedDoors, opensEveryDoor }) {
		yield* outcomes([
			[
				"alice, a member",
				() => opensEveryDoor({ cookie: "alice" }),
				{ ...REFUSED, frontPage: "the front page for alice", notes: "the notes for alice", notesPage: "the notes page by GET for alice" },
			],
			["bob, a guest", () => opensEveryDoor({ cookie: "bob" }), REFUSED],
			[
				"carol, an accountant",
				() => opensEveryDoor({ cookie: "carol" }),
				{ ...REFUSED, books: "the books for carol", frontPage: "the front page for carol" },
			],
			[
				"the owner",
				() => opensEveryDoor({ cookie: "owner" }),
				{
					books: "the books for owner",
					frontPage: "the front page for owner",
					notes: "the notes for owner",
					notesPage: "the notes page by GET for owner",
					sessions: "listed",
					shredder: "the shredder for owner",
				},
			],
			[
				"a stranger",
				() => opensEveryDoor({}),
				{
					books: "failed with unauthorized",
					frontPage: "HTTP 401",
					notes: "failed with unauthorized",
					notesPage: "HTTP 401",
					sessions: "failed with unauthorized",
					shredder: "failed with unauthorized",
				},
			],
			[
				"the handlers that ran",
				() => openedDoors(),
				[
					"the front page: alice",
					"the notes: alice",
					"the notes page by GET: alice",
					"the books: carol",
					"the front page: carol",
					"the books: owner",
					"the front page: owner",
					"the notes: owner",
					"the notes page by GET: owner",
					"the shredder: owner",
				],
			],
		]);
	},
);

app.it(
	"the owner's post from another site never reaches the notes page, and a page that refuses the owner itself answers in its own words",
	[signedInAs({ owner: "owner" })],
	function* ({ openedDoors, opensLockedNote, postsNote }) {
		yield* outcomes([
			[
				"from the app",
				() => postsNote({ cookie: "owner", from: "the app" }),
				{ body: "the notes page by POST for owner", status: HttpStatus.fromLiteral("Created") },
			],
			["from another site", () => postsNote({ cookie: "owner", from: "https://refused.example" }), { status: HttpStatus.fromLiteral("Forbidden") }],
			[
				"a locked note",
				() => opensLockedNote({ cookie: "owner" }),
				{ body: "This note is locked", status: HttpStatus.fromLiteral("UnprocessableEntity") },
			],
			["the handlers that ran", () => openedDoors(), ["the notes page by POST: owner"]],
		]);
	},
);

app.it(
	"when alice's role is taken away her session stays, but it opens no door any more, her page learns of it and the notes she has open end at the next change",
	[signedIn("alice")],
	function* ({ announceChange, becomes, clientSession, followsNotes, opensEveryDoor, streamEndings }) {
		yield* followsNotes({ cookie: "alice" });
		expect(yield* clientSession({ cookie: "alice" })).toStrictEqual({
			cached: "private, no-store",
			permissions: [{ name: "notes.read", strength: "own" }],
			role: "member",
		});

		yield* becomes("alice", "guest");
		yield* announceChange();

		yield* outcomes([
			["the doors", () => opensEveryDoor({ cookie: "alice" }), REFUSED],
			["her page", () => clientSession({ cookie: "alice" }), { permissions: [], role: "guest" }],
			["her notes", () => streamEndings(), { notes: FORBIDDEN }],
		]);
	},
);

app.it(
	"alice reads what is hers and nothing of bob's, erin whose role may read everyone's notes reads his too, and his desk, which she has open, ends at the first change after she loses that role",
	[signedInAs({ alice: "member", bob: "guest", erin: "editor" })],
	function* ({ announceChange, becomes, followsDeskOf, readsNotesOf, streamEndings }) {
		yield* followsDeskOf({ cookie: "erin" }, "bob");

		yield* outcomes([
			["alice, her own", () => readsNotesOf({ cookie: "alice" }, "alice"), { archive: "alice", desk: "alice" }],
			["alice, bob's", () => readsNotesOf({ cookie: "alice" }, "bob"), { archive: FORBIDDEN, desk: "failed with not your notes" }],
			["erin, bob's", () => readsNotesOf({ cookie: "erin" }, "bob"), { archive: "bob", desk: "bob" }],
			["a stranger, bob's", () => readsNotesOf({}, "bob"), { archive: "failed with unauthorized", desk: "failed with unauthorized" }],
		]);

		yield* becomes("erin", "member");
		yield* announceChange();
		yield* outcomes([
			["erin, bob's, as a member", () => readsNotesOf({ cookie: "erin" }, "bob"), { archive: FORBIDDEN, desk: "failed with not your notes" }],
			["the desk she had open", () => streamEndings(), { "bob's desk": "failed with not your notes" }],
		]);
	},
);

app.it(
	"the vault asks for two permissions, and the view of an owner who loses either one ends at the next change",
	[signedInAs({ alice: "owner", bob: "owner", owner: "owner" })],
	function* ({ announceChange, becomes, followsVaultAs, streamEndings }) {
		yield* followsVaultAs("alice");
		yield* followsVaultAs("bob");

		yield* becomes("alice", "member");
		yield* becomes("bob", "accountant");
		yield* announceChange();

		expect(yield* streamEndings()).toStrictEqual({ "alice's view of the vault": FORBIDDEN, "bob's view of the vault": FORBIDDEN });
	},
);

app.it(
	"while the session storage is down even the owner opens no door, and no handler runs",
	[signedInAs({ owner: "owner" })],
	function* ({ openedDoors, opensEveryDoor, sessionStorageFails }) {
		yield* sessionStorageFails();

		yield* outcomes([
			[
				"the doors",
				() => opensEveryDoor({ cookie: "owner" }),
				{
					books: UNAVAILABLE,
					frontPage: UNAVAILABLE_PAGE,
					notes: UNAVAILABLE,
					notesPage: UNAVAILABLE_PAGE,
					sessions: UNAVAILABLE,
					shredder: UNAVAILABLE,
				},
			],
			["the handlers that ran", () => openedDoors(), []],
		]);
	},
);

app.it(
	"a role that the app no longer declares and a missing role open nothing, and the log says what the operator has to do",
	[signedInAs({ alice: "member", dana: "retired" }), withoutRole("alice")],
	function* ({ clientSession, loggedReasons, openedDoors, opensEveryDoor, people, roleOf, warnings }) {
		yield* outcomes([
			[
				"dana, whose role is retired",
				() => opensEveryDoor({ cookie: "dana" }),
				{ books: BROKEN, frontPage: BROKEN_PAGE, notes: BROKEN, notesPage: BROKEN_PAGE, sessions: BROKEN, shredder: BROKEN },
			],
			["dana's page", () => clientSession({ cookie: "dana" }), BROKEN_PAGE],
			["alice, who has no role", () => opensEveryDoor({ cookie: "alice" }), REFUSED],
			["alice's page", () => clientSession({ cookie: "alice" }), FORBIDDEN_PAGE],
			["the people list", () => people(), UNAVAILABLE],
			["dana's role in it", () => roleOf("dana"), UNAVAILABLE],
			["what broke", () => loggedReasons(), ["Stored user role is not declared by the application: retired"]],
			["the warnings", () => warnings(), Array.from({ length: 7 }, () => NO_ROLE)],
			["the handlers that ran", () => openedDoors(), []],
		]);
	},
);
