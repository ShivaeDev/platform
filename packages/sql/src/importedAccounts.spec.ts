import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { accountExists, conflicts } from "#test/conflicts.ts";

const one = { amount: 52, email: "one@example.test", origin: "import" };
const retry = { amount: 99, email: "retry@example.test", origin: "retry" };
const two = { amount: 10, email: "two@example.test", origin: "import" };

conflicts.it(
	"a repeated import adds what is new, keeps what is stored, and replaces only the column it lists",
	[accountExists("one", one)],
	function* ({ amountsUnderKey, insertAccountOrIgnore, storedAccounts, upsertAccount }) {
		yield* outcomes([
			["insertOrIgnore of a new account", () => insertAccountOrIgnore("two", two), { ...two, externalKey: "two", id: 2 }],
			["insertOrIgnore of a stored account", () => insertAccountOrIgnore("one", retry), "ignored"],
			["account one", () => storedAccounts("one"), [{ amount: "52", email: one.email, origin: "import" }]],
			["upsert of the amount", () => upsertAccount("one", retry), { inserted: false, row: { ...one, amount: 99, externalKey: "one", id: 1 } }],
			["account one", () => storedAccounts("one"), [{ amount: "99", email: one.email, origin: "import" }]],
			["amounts found by the key", () => amountsUnderKey("one"), [99]],
		]);
	},
);

conflicts.it(
	"a new account with a taken email fails instead of being ignored",
	[accountExists("one", one)],
	function* ({ insertAccountOrIgnore, upsertAccount }) {
		const taken = "failed with a unique violation (SQLSTATE 23505)";
		yield* outcomes([
			["insertOrIgnore", () => insertAccountOrIgnore("two", one), taken],
			["upsert", () => upsertAccount("two", one), taken],
		]);
	},
);
