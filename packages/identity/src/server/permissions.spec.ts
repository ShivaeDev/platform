import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { ownPermissionsField, withoutRole } from "#test/app/memberTraits.ts";
import { app, signedIn, signedInAs } from "#test/app/story.ts";

const BROKEN = "failed with internal server error";
const BROKEN_PAGE = "HTTP 500";
const FORBIDDEN = "failed with forbidden";
const FORBIDDEN_PAGE = "HTTP 403";
const NO_ROLE = "Stored user role is missing. Generate and apply an auth migration with defaultRole, then use assignRole for administrators.";
const REFUSED = {
	books: FORBIDDEN,
	notes: FORBIDDEN,
	sessions: FORBIDDEN,
	shredder: FORBIDDEN,
};
const UNAVAILABLE = "failed with auth unavailable";

app.it(
	"each member opens the doors that the role's permissions name, a stranger opens none, and no refused handler runs",
	[signedInAs({ alice: "member", bob: "guest", carol: "accountant", owner: "owner" })],
	function* ({ openedDoors, opensEveryDoor }) {
		yield* outcomes([
			["alice, a member", () => opensEveryDoor({ cookie: "alice" }), { ...REFUSED, notes: "the notes for alice" }],
			["bob, a guest", () => opensEveryDoor({ cookie: "bob" }), REFUSED],
			["carol, an accountant", () => opensEveryDoor({ cookie: "carol" }), { ...REFUSED, books: "the books for carol" }],
			[
				"the owner",
				() => opensEveryDoor({ cookie: "owner" }),
				{
					books: "the books for owner",
					notes: "the notes for owner",
					sessions: "listed",
					shredder: "the shredder for owner",
				},
			],
			[
				"a stranger",
				() => opensEveryDoor({}),
				{
					books: "failed with unauthorized",
					notes: "failed with unauthorized",
					sessions: "failed with unauthorized",
					shredder: "failed with unauthorized",
				},
			],
			[
				"the handlers that ran",
				() => openedDoors(),
				["the notes: alice", "the books: carol", "the books: owner", "the notes: owner", "the shredder: owner"],
			],
		]);
	},
);

app.it(
	"in an app without roles, the permissions that alice writes into her own record open no door",
	[ownPermissionsField, signedIn("alice")],
	function* ({ claimsPermissions, opensEveryDoor }) {
		yield* outcomes([
			["what she writes", () => claimsPermissions({ cookie: "alice" }, "books.keep", "notes.read", "sessions.manage"), "stored"],
			["the doors", () => opensEveryDoor({ cookie: "alice" }), REFUSED],
		]);
	},
);

app.it(
	"when alice's role is taken away her session stays, but it opens no door any more, her page learns of it and the notes she has open end at the next change",
	[signedIn("alice")],
	function* ({ announceChange, becomes, clientSession, follows, opensEveryDoor, streamEndings }) {
		yield* follows({ cookie: "alice" }, "notes");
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
	function* ({ announceChange, becomes, followsDeskOf, readsDeskOf, streamEndings }) {
		yield* followsDeskOf({ cookie: "erin" }, "bob");

		yield* outcomes([
			["alice, her own", () => readsDeskOf({ cookie: "alice" }, "alice"), "alice"],
			["alice, bob's", () => readsDeskOf({ cookie: "alice" }, "bob"), "failed with not your notes"],
			["erin, bob's", () => readsDeskOf({ cookie: "erin" }, "bob"), "bob"],
			["a stranger, bob's", () => readsDeskOf({}, "bob"), "failed with unauthorized"],
		]);

		yield* becomes("erin", "member");
		yield* announceChange();
		yield* outcomes([
			["erin, bob's, as a member", () => readsDeskOf({ cookie: "erin" }, "bob"), "failed with not your notes"],
			["the desk she had open", () => streamEndings(), { "bob's desk": "failed with not your notes" }],
		]);
	},
);

app.it(
	"an operator who looks for erin finds her calls on bob's desk in the log and the trace under her own name, and alice's refused one in the trace",
	[signedInAs({ alice: "member", bob: "guest", erin: "editor" })],
	function* ({ handled, hostStops, readsDeskOf, tracedCallers }) {
		yield* outcomes([
			["erin, bob's", () => readsDeskOf({ cookie: "erin", requestId: "request-1" }, "bob"), "bob"],
			["alice, bob's", () => readsDeskOf({ cookie: "alice", requestId: "request-2" }, "bob"), "failed with not your notes"],
		]);
		yield* hostStops();

		yield* outcomes([
			["the log", () => handled(), ["request-1: erin"]],
			["the trace", () => tracedCallers(), ["request-1: erin", "request-2: alice"]],
		]);
	},
);

app.it(
	"the vault asks for two permissions, and the view of an owner who loses either one ends at the next change",
	[signedInAs({ alice: "owner", bob: "owner", owner: "owner" })],
	function* ({ announceChange, becomes, follows, streamEndings }) {
		yield* follows({ cookie: "alice" }, "vault", "alice's view of the vault");
		yield* follows({ cookie: "bob" }, "vault", "bob's view of the vault");

		yield* becomes("alice", "member");
		yield* becomes("bob", "accountant");
		yield* announceChange();

		expect(yield* streamEndings()).toStrictEqual({ "alice's view of the vault": FORBIDDEN, "bob's view of the vault": FORBIDDEN });
	},
);

app.it(
	"a role that the app no longer declares and a missing role open nothing, and the log says what the operator has to do",
	[signedInAs({ alice: "member", dana: "retired" }), withoutRole("alice")],
	function* ({ clientSession, loggedReasons, openedDoors, opensEveryDoor, people, roleOf, warnings }) {
		yield* outcomes([
			["dana, whose role is retired", () => opensEveryDoor({ cookie: "dana" }), { books: BROKEN, notes: BROKEN, sessions: BROKEN, shredder: BROKEN }],
			["dana's page", () => clientSession({ cookie: "dana" }), BROKEN_PAGE],
			["alice, who has no role", () => opensEveryDoor({ cookie: "alice" }), REFUSED],
			["alice's page", () => clientSession({ cookie: "alice" }), FORBIDDEN_PAGE],
			["the people list", () => people(), UNAVAILABLE],
			["dana's role in it", () => roleOf("dana"), UNAVAILABLE],
			["what broke", () => loggedReasons(), ["Stored user role is not declared by the application: retired"]],
			["the warnings", () => warnings(), Array.from({ length: 5 }, () => NO_ROLE)],
			["the handlers that ran", () => openedDoors(), []],
		]);
	},
);
