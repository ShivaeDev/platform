import { Effect } from "effect";
import { SqlClient } from "effect/sql";
import { signInAgain } from "@shivaedev/test-kits/identity/adapters/betterAuth.ts";
import { removedCredential, storedVerification } from "#server/better-auth/test-support/accountDeletion.ts";
import { accountDeletion, emailOf } from "#test/account-deletion/story.ts";

export const handOverGivesProjects = accountDeletion.trait("data", "the application's hand-over gives the person's projects to bob", (engine) =>
	Effect.sync(() => {
		engine.plan.mode = "gives projects to bob";
	}),
);

export const handOverFails = accountDeletion.trait(
	"data",
	"the application's hand-over gives the person's projects to bob and then fails",
	(engine) =>
		Effect.sync(() => {
			engine.plan.mode = "fails after giving projects to bob";
		}),
);

export const bookmarkOfAliceNote = accountDeletion.trait(
	"data",
	"bob's bookmark, in a table no owned model covers, still references alice's note",
	function* () {
		const sql = yield* SqlClient.SqlClient;
		yield* sql`create table bookmarks (id serial primary key, note_id integer not null references notes (id))`;
		yield* sql`insert into bookmarks (note_id) select id from notes where title = 'alice''s note'`;
	},
);

export const requiredReviewAuthor = accountDeletion.trait(
	"data",
	"alice wrote a review whose author key nulls itself on delete, but the column refuses null",
	function* (engine) {
		const sql = yield* SqlClient.SqlClient;
		yield* sql`create table reviews (id serial primary key, author_id text not null references "user" (id) on delete set null)`;
		yield* sql`insert into reviews (author_id) values (${engine.people.get("alice")?.id ?? ""})`;
	},
);

export const alsoOnPhone = accountDeletion.trait("data", "alice is also signed in on her phone", function* ({ host, people, phones }) {
	const alice = people.get("alice");
	if (host === undefined || alice === undefined) {
		return yield* Effect.die("The account deletion host has not started");
	}
	const { headers } = yield* signInAgain(host.auth, alice.id);
	phones.set("alice", headers);
});

export const passwordless = accountDeletion.trait("data", "alice signs in through a provider only and has no password", function* (engine) {
	yield* removedCredential(engine.people.get("alice")?.id ?? "");
});

export const pendingVerifications = accountDeletion.trait(
	"data",
	"alice and bob each have a pending password reset, email verification code and change-email code",
	function* (engine) {
		for (const name of ["alice", "bob"] as const) {
			const id = engine.people.get(name)?.id ?? "";
			yield* storedVerification(`reset-password:${name}-token`, id);
			yield* storedVerification(`email-verification-otp-${emailOf(name)}`, "123456:0");
			yield* storedVerification(`change-email-otp-${id}:${name}-new@deletion.test`, "123456:0");
		}
	},
);

export const lookalikeAddressCodes = accountDeletion.trait(
	"data",
	"mary-alice@deletion.test, whose address ends in alice's, has pending sign-in, verification and password-reset codes",
	function* () {
		for (const type of ["sign-in", "email-verification", "forget-password"]) {
			yield* storedVerification(`${type}-otp-mary-alice@deletion.test`, "654321:0");
		}
	},
);
