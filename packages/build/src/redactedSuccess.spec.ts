import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { storedCredentialsReturned } from "#test/generatorGivens.ts";
import { project } from "#test/project.ts";

const NEVER_LEAVES = "which never leaves the server; return a public shape without that field, such as an object of the fields the browser needs";

// What an operation returns of its stored row, and where generate finds the secret in it.
const REDACTED = {
	returnsAccount: ['new Account({ credentials: [row], name: "alice" })', "success.credentials[number].digest, a field of the Schema class Account"],
	returnsFolder: ["new Folder({ children: [], key: row.digest, name: row.owner })", "success.key, a field of the Schema class Folder"],
	returnsGrant: ['new Grant({ refresh: Option.some(row.digest), scope: "read" })', "success.refresh.value, a field of the Schema class Grant"],
	returnsMaybeToken: ["{ token: Option.some(row.digest) }", "success.token<Some>"],
	returnsNullableToken: ['{ token: row.owner === "alice" ? row.digest : null }', "success.token"],
	returnsRow: ["row", "success.digest, a field of the Schema class Credential"],
	returnsRows: ["{ owner: row.owner, rows: [row] }", "success.rows[number].digest, a field of the Schema class Credential"],
	returnsSession: ["new Session({ tokens: { [row.owner]: row.digest } })", "success.tokens[string], a field of the Schema class Session"],
	returnsSignIn: [
		'row.owner === "alice" ? ({ _tag: "Signed", token: row.digest } as const) : ({ _tag: "Refused", reason: "unknown owner" } as const)',
		"success<_tag: Signed>.token",
	],
	returnsToken: ["{ session: { tokens: [row.digest] } }", "success.session.tokens[number]"],
} as const;

project.it(
	"generate refuses each operation whose success holds a Redacted at any depth, naming the field, so no stored secret gets a way to the browser",
	[storedCredentialsReturned(REDACTED)],
	function* ({ generates }) {
		const { files, problems } = yield* generates();

		yield* outcomes([
			["what was written", Object.keys(files), []],
			[
				"the refusals",
				problems.toSorted(),
				Object.entries(REDACTED)
					.map(([operation, [, found]]) => `accounts.${operation}: run returns a Redacted value at ${found}, ${NEVER_LEAVES}`)
					.toSorted(),
			],
		]);
	},
);
