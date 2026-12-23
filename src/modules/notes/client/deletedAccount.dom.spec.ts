import { expect } from "vitest";
import { deletedAccountNotes } from "#modules/notes/test-support/deletedAccount.ts";
import { ALICE_PASSWORD } from "#test-support/accountDeletion.ts";

deletedAccountNotes.it(
	"when alice deletes her account, her note is gone from PostgreSQL and bob's stays",
	[],
	function* ({ alicesNotes, bobsNotes, deletesAccount, settle, storedTitles }) {
		yield* settle();
		yield* alicesNotes.create("Alice's note");
		yield* bobsNotes.create("Bob's note");
		expect(yield* storedTitles()).toStrictEqual(["Alice's note", "Bob's note"]);

		yield* deletesAccount(ALICE_PASSWORD);

		expect(yield* storedTitles()).toStrictEqual(["Bob's note"]);
	},
);
