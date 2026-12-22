import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { connected, encryptedTokens } from "#test/encryptedTokens.ts";

encryptedTokens.it(
	"a stolen table shows neither a token nor who shares one, and the application still reads it",
	[],
	function* ({ connect, storedToken, token }) {
		yield* connect("alice", "withings-refresh-a");
		yield* connect("bob", "withings-refresh-a");

		const [alice, bob] = [yield* storedToken("alice"), yield* storedToken("bob")];
		yield* outcomes([
			["alice's column", alice, { bytes: 1 + 24 + 20 + 16, type: "bytea", version: 1 }],
			["her column holds the token's text", alice.asText.includes("withings"), false],
			["her column equals bob's", alice.base64 === bob.base64, false],
			["alice's token", () => token("alice"), { opened: "withings-refresh-a", printed: "<redacted>" }],
			["bob's token", () => token("bob"), { opened: "withings-refresh-a", printed: "<redacted>" }],
		]);
	},
);

encryptedTokens.it(
	"another key opens no token, and the error names the field without showing the value",
	[connected({ alice: "whoop-access-a" })],
	function* ({ keyReplaced, token }) {
		yield* keyReplaced();

		expect(yield* token("alice")).toBe(
			'SchemaError: the sealed value does not open with the column key: it was sealed with another key or its bytes were changed\n  at ["token"]',
		);
	},
);

encryptedTokens.it("a response cannot carry a token", [connected({ alice: "whoop-access-a" })], function* ({ encodedRead }) {
	expect(yield* encodedRead("alice")).toBe('SchemaError: Cannot encode Redacted\n  at ["token"]');
});

encryptedTokens.it("an application without a usable key does not start, and the error names the setting", [], function* ({ startWithKey }) {
	yield* outcomes([
		[
			"no key",
			() => startWithKey("nothing"),
			"dies with ColumnKeyError: COLUMN_ENCRYPTION_KEY is not set; encrypted fields need it to hold 32 random bytes in base64",
		],
		[
			"16 bytes",
			() => startWithKey("16 random bytes in base64"),
			"dies with ColumnKeyError: COLUMN_ENCRYPTION_KEY must hold exactly 32 bytes in base64",
		],
		[
			"no base64",
			() => startWithKey("text that is not base64"),
			"dies with ColumnKeyError: COLUMN_ENCRYPTION_KEY must hold exactly 32 bytes in base64",
		],
		["32 bytes", () => startWithKey("32 random bytes in base64"), "built"],
	]);
});

encryptedTokens.it("an encrypted field is refused wherever rows are matched by it", [], function* ({ register }) {
	const refused =
		'dies with EncryptedKeyError: Repository for refused_connections: encrypted fields ["token"] cannot be an ID column, a bucket or a conflict column, because every write seals them under a fresh random nonce, so equal values never match; key the table by another column';

	yield* outcomes([
		["an ID", () => register("the ID column"), refused],
		["a list", () => register("a bucket"), refused],
		["part of a list", () => register("a tuple bucket column"), refused],
		["a conflict column", () => register("a conflict column"), refused],
	]);
});
