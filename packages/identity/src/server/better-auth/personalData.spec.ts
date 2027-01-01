import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { sendsEmails } from "#test/app/emailTraits.ts";
import {
	archivedNotes,
	besideCoaching,
	coaching,
	forgottenTable,
	listEntries,
	memoTables,
	nights,
	notesAndBookmarks,
	ownedCycle,
	restrictChain,
	reviewedSettings,
} from "#test/app/ownedDataTraits.ts";
import { livesIn, movedTo } from "#test/app/preferenceTraits.ts";
import { app, mappedApp, passwordMember, signedIn } from "#test/app/story.ts";

const CHAIN = ["projects", "tasks", "comments"] as const;
const BOTH = ["alice", "bob"];
const ADVICE =
	"If others still need the row when this person deletes their account, write Schema.NullOr in the model and ON DELETE SET NULL without NOT NULL in the migration. If it goes with them, mark the field with owner from @shivaedev/sql/owner.ts on a model that has a repository";
const FORGOTTEN = `Columns refer to a person, but no owned model covers them: public.forgotten.owner_id. ${ADVICE}`;
const EXPIRED = {
	answer: "HTTP 404",
	text: "This download link has expired or was already used. Go back to your account and start the download again.",
};
const MISSING_COLLECTOR =
	"No collector receives the owned models that repositories report, so identity cannot see what to export, erase or count as covered: provide collectRepositoryModels from @shivaedev/sql/RepositoryModels.ts before the repositories are built, as webHost does";

const Copy = Schema.fromJsonString(
	Schema.Struct({
		account: Schema.Struct({
			accounts: Schema.Array(Schema.StructWithRest(Schema.Struct({ providerId: Schema.String }), [Schema.Record(Schema.String, Schema.Unknown)])),
			sessions: Schema.Array(Schema.Unknown),
			users: Schema.Array(Schema.Unknown),
		}),
		exportedAt: Schema.String,
		owned: Schema.Array(Schema.Unknown),
	}),
);
const readCopy = Schema.decodeUnknownSync(Copy);

app.it(
	"a table that names its owner without an owned model holds up the coverage check, the copy and the erase until its model marks the owner, and the check tells the developer how",
	[signedIn("alice", "bob"), notesAndBookmarks, forgottenTable],
	function* ({ checksCoverage, copyLinkOf, erases, gainsRepository, opensCopyLink, ownersIn }) {
		yield* outcomes([
			["check", () => checksCoverage(), FORGOTTEN],
			["copy", () => Effect.flatMap(copyLinkOf("alice"), opensCopyLink), { answer: "HTTP 500", text: "" }],
			["erase", () => erases("alice"), FORGOTTEN],
			["owners", () => ownersIn("notes"), { notes: BOTH }],
		]);

		yield* gainsRepository("forgotten");

		yield* outcomes([
			["check with the model", () => checksCoverage(), "covered"],
			["erase with the model", () => erases("alice"), "erased"],
			["owners with the model", () => ownersIn("notes"), { notes: ["bob"] }],
		]);
	},
);

app.it(
	"the coverage check also finds a column that points at an owned table's owner, and tables in another schema, one named like a table of auth and one whose column is to become null but refuses it",
	[reviewedSettings, archivedNotes],
	function* ({ checksCoverage, gainsRepository }) {
		yield* outcomes([
			[
				"check",
				() => checksCoverage(),
				`Columns refer to a person, but no owned model covers them: archive.account.user_id, archive.loans.user_id, archive.notes.user_id, public.reviews.reviewer_id. ${ADVICE}`,
			],
		]);

		yield* gainsRepository("reviews");

		yield* outcomes([
			[
				"check with the reviews' model",
				() => checksCoverage(),
				`Columns refer to a person, but no owned model covers them: archive.account.user_id, archive.loans.user_id, archive.notes.user_id. ${ADVICE}`,
			],
		]);
	},
);

app.it(
	"a message that goes with its client's conversation needs no owner mark on the client: when alice goes, so does bob's copy of what they wrote as her coach",
	[signedIn("alice", "bob"), coaching],
	function* ({ checksCoverage, erases, ownersIn }) {
		yield* outcomes([
			["check", () => checksCoverage(), "covered"],
			["erase", () => erases("alice"), "erased"],
			["owners", () => ownersIn("conversations", "messages"), { conversations: ["bob"], messages: ["bob"] }],
		]);
	},
);

app.it(
	"the coverage check refuses a row that goes with a conversation when no copy of the person's data would hold it, or when it can stay behind without a coach",
	[signedIn("alice", "bob"), coaching, besideCoaching],
	function* ({ checksCoverage }) {
		expect(yield* checksCoverage()).toBe(
			`Columns refer to a person, but no owned model covers them: public.plans.client_id, public.reactions.client_id. ${ADVICE}`,
		);
	},
);

app.it(
	"an erase removes alice's comment, task and project although each holds the next back, and her memos in two tables of one model, and keeps bob's; when the transaction around it fails, all of hers are still there",
	[signedIn("alice", "bob"), restrictChain, memoTables],
	function* ({ erases, erasesInFailedTransaction, ownersIn }) {
		const every = [...CHAIN, "memos", "archived_memos"] as const;
		yield* outcomes([
			["failed transaction", () => erasesInFailedTransaction("alice"), "rolled back"],
			["owners after it", () => ownersIn(...every), Object.fromEntries(every.map((table) => [table, BOTH]))],
		]);

		const erased = yield* erases("alice");

		yield* outcomes([
			["erase", erased, "erased"],
			["owners", () => ownersIn(...every), Object.fromEntries(every.map((table) => [table, ["bob"]]))],
		]);
	},
);

app.it(
	"an erase over owned tables that hold each other back in a cycle names the tables of the cycle and deletes nothing",
	[signedIn("alice"), ownedCycle],
	function* ({ erases, ownersIn }) {
		const erased = yield* erases("alice");

		yield* outcomes([
			[
				"erase",
				erased,
				"Owned tables reference each other through RESTRICT or NO ACTION foreign keys in a cycle, so no order can erase them: public.drafts, public.revisions",
			],
			["owners", () => ownersIn("drafts", "revisions", "labels"), { drafts: ["alice"], labels: ["alice"], revisions: ["alice"] }],
		]);
	},
);

app.it(
	"the link for a copy of alice's data opens once, without her session, and the file holds her profile, her accounts, her session and what she owns, each row as a client may see it, and nothing of bob's and no secret; a link that she leaves for five minutes opens nothing",
	[
		passwordMember("alice", "bob"),
		livesIn({ alice: "Europe/Berlin", bob: "Asia/Tokyo" }),
		movedTo({ alice: "Asia/Bangkok" }),
		notesAndBookmarks,
		memoTables,
		listEntries,
	],
	function* ({ copyLinkOf, opensCopyLink, timePasses, userId }) {
		const id = userId("alice");
		const link = yield* copyLinkOf("alice");
		const { account, owned } = readCopy((yield* opensCopyLink(link)).text);

		const times = { createdAt: expect.anything(), updatedAt: expect.anything() };
		const accounts = account.accounts.toSorted((one, other) => one.providerId.localeCompare(other.providerId));
		expect({ ...account, accounts }).toStrictEqual({
			accounts: [
				{ ...times, accountId: id, id: expect.any(String), providerId: "credential", userId: id },
				{ ...times, accountId: "1001", id: expect.any(String), providerId: "github", userId: id },
			],
			sessions: [
				{ ...times, expiresAt: expect.anything(), id: expect.any(String), ipAddress: expect.anything(), userAgent: expect.anything(), userId: id },
			],
			users: [{ ...times, email: "alice@example.test", emailVerified: true, id, image: null, name: "alice" }],
		});
		expect(owned).toStrictEqual([
			{ rows: [{ id: 1, text: "alice's archived_memos", userId: id }], table: "archived_memos" },
			{ rows: [{ id: 1, title: "alice's bookmark", userId: id }], table: "bookmarks" },
			{ rows: [{ createdAt: "2026-11-04T12:00:00.000Z", id: 1, listId: "groceries", note: null, userId: id }], table: "entries" },
			{ rows: [{ id, locale: "en-US", timezone: "Asia/Bangkok", units: "imperial" }], table: "identity_account_preferences" },
			{ rows: [{ account: id, until: "2026-11-04T12:00:00.000Z", zone: "Europe/Berlin" }], table: "identity_past_zones" },
			{ rows: [{ id: 1, text: "alice's memos", userId: id }], table: "memos" },
			{ rows: [{ id: 1, title: "alice's note", userId: id }], table: "notes" },
		]);
		const left = yield* copyLinkOf("alice");
		yield* outcomes([["the link again", () => opensCopyLink(link), EXPIRED]]);
		yield* timePasses("5 minutes");

		yield* outcomes([
			["a link left for five minutes", () => opensCopyLink(left), EXPIRED],
			["a made-up link", () => opensCopyLink("/api/auth/copy/made-up"), EXPIRED],
		]);
	},
);

app.it(
	"the copy of alice's data is a whole file when a column of hers holds a bigint, and says the number to its last digit",
	[signedIn("alice"), nights],
	function* ({ copyLinkOf, opensCopyLink, userId }) {
		const id = userId("alice");
		const { owned } = readCopy((yield* opensCopyLink(yield* copyLinkOf("alice"))).text);

		expect(owned).toContainEqual({
			rows: [
				{ asleepFor: "9007199254740993", id: 1, userId: id },
				{ asleepFor: null, id: 2, userId: id },
			],
			table: "nights",
		});
	},
);

mappedApp.it(
	"in an app with its own table and column names, the copy of alice's data holds her profile, her account and her session under the usual names, and her account page knows that she has no password",
	[signedIn("alice", "bob")],
	function* ({ accountPageOf, copyLinkOf, opensCopyLink, userId }) {
		const id = userId("alice");
		const { account } = readCopy((yield* opensCopyLink(yield* copyLinkOf("alice"))).text);

		expect(account).toMatchObject({
			accounts: [{ accountId: "1001", providerId: "github", userId: id }],
			sessions: [{ userId: id }],
			users: [{ email: "alice@example.test", id, name: "alice" }],
		});
		yield* outcomes([
			[
				"her account page",
				() => accountPageOf("alice"),
				{
					email: "alice@example.test",
					emailVerified: true,
					hasPassword: false,
					isGuest: false,
					name: "alice",
					signIns: [{ email: null, id: expect.any(String), name: "GitHub", provider: "github" }],
				},
			],
		]);
	},
);

app.it(
	"a script outside the host, which nobody told what the app owns, erases nothing and learns what is missing",
	[signedIn("alice", "bob"), notesAndBookmarks],
	function* ({ ownersIn, scriptHandlesAccount }) {
		yield* outcomes([
			["the script", () => scriptHandlesAccount("alice"), { check: MISSING_COLLECTOR, erase: MISSING_COLLECTOR }],
			["owners", () => ownersIn("notes"), { notes: BOTH }],
		]);
	},
);

app.it(
	"no log and no trace holds the link for a copy of alice's data, not when she asks for it and not when it opens",
	[signedIn("alice")],
	function* ({ copyLinkOf, diagnosticMentions, hostStops, opensCopyLink }) {
		const link = yield* copyLinkOf("alice");
		yield* outcomes([["her link", () => Effect.map(opensCopyLink(link), ({ answer }) => answer), "a file"]]);
		yield* hostStops();

		yield* outcomes([
			["what names the address", () => diagnosticMentions("/api/auth/copy/"), ["logs", "spans"]],
			["what names the key in it", () => diagnosticMentions(link.replace("/api/auth/copy/", "")), []],
		]);
	},
);

app.it(
	"an open link for a copy of alice's data ends when she changes her password and when she sets a new one through her email, and bob's stays open",
	[sendsEmails(), passwordMember("alice", "bob")],
	function* ({ changesPassword, copyLinkOf, forgotPassword, opensCopyLink, resetsPassword }) {
		const bobs = yield* copyLinkOf("bob");
		const first = yield* copyLinkOf("alice");
		yield* outcomes([
			["her change", () => changesPassword({ cookie: "alice" }, "alice-new-password"), "accepted"],
			["her link", () => opensCopyLink(first), EXPIRED],
		]);

		const second = yield* copyLinkOf("the browser that changed it");
		yield* forgotPassword("alice");
		yield* outcomes([
			["her reset", () => resetsPassword("alice-newer-password"), "accepted"],
			["her next link", () => opensCopyLink(second), EXPIRED],
			["bob's link", () => Effect.map(opensCopyLink(bobs), ({ answer }) => answer), "a file"],
		]);
	},
);
