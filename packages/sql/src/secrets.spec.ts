import { Effect, Redacted, Schema } from "effect";
import * as Base64 from "effect/encoding/Base64";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { COLUMN_KEY_CONFIG } from "#ColumnKey.ts";
import { attempt } from "#test/outcome.ts";
import { aliceConnected, Connection, Credential, credentialsOf, secrets } from "#test/secrets.ts";

secrets.it(
	"a stolen table shows neither a token nor who shares one, and the application still reads it",
	[aliceConnected],
	function* ({ connections: { findById, insert }, sql }) {
		const token = Redacted.make("refresh-a");
		yield* insert({ owner: "bob", token });

		const [columns] = yield* sql`select array_agg(length(token)) as bytes, array_agg(get_byte(token, 0)) as versions,
			bool_or(position('refresh'::bytea in token) > 0) as readable, count(distinct token)::int as different from connections`;

		yield* outcomes([
			["bytes of version 1, nonce 24, value in quotes 11 and tag 16", columns?.bytes, [52, 52]],
			["its version", columns?.versions, [1, 1]],
			["it shows the token's text", columns?.readable, false],
			["different columns for one token", columns?.different, 2],
			["alice's token", () => findById(1), { token }],
			["bob's token", () => findById(2), { token }],
			["as printed", () => Effect.map(findById(1), (row) => String(row.token)), "<redacted>"],
		]);
	},
);

secrets.it(
	"another key opens no token, and the error names the field without showing the value; a response cannot carry one either",
	[aliceConnected],
	function* ({ connections: { findById }, withAnotherKey }) {
		const refused = yield* Effect.flip(withAnotherKey(findById(1)));

		expect(refused.message).toBe(
			'the sealed value does not open with the column key: it was sealed with another key or its bytes were changed\n  at ["token"]',
		);
		expect(yield* attempt(Schema.encodeEffect(Connection)(yield* findById(1)))).toBe("failed with schema error at token");
	},
);

secrets.it("an application without a usable key does not start, and the error names the setting", [], function* ({ startWith }) {
	const bytes = Base64.encode(new Uint8Array(32));

	yield* outcomes([
		["no key", () => startWith({}), "died with COLUMN_ENCRYPTION_KEY is not set; encrypted fields need it to hold 32 random bytes in base64"],
		[
			"16 bytes",
			() => startWith({ [COLUMN_KEY_CONFIG]: Base64.encode(new Uint8Array(16)) }),
			"died with COLUMN_ENCRYPTION_KEY must hold exactly 32 bytes in base64",
		],
		["no base64", () => startWith({ [COLUMN_KEY_CONFIG]: `${bytes}!` }), "died with COLUMN_ENCRYPTION_KEY must hold exactly 32 bytes in base64"],
		["32 bytes", () => startWith({ [COLUMN_KEY_CONFIG]: bytes }), "started"],
	]);
});

secrets.it(
	"a secret is stored as it is but prints as <redacted>, and no response can carry it",
	[credentialsOf({ alice: "digest-a" })],
	function* ({ crashReportOf, credentials: { findById, update }, logs, sql }) {
		const row = yield* findById(1);
		yield* Effect.logWarning(row);
		const logged = (yield* logs()).at(-1);

		yield* outcomes([
			["stored", () => sql`select digest from credentials`, [{ digest: "digest-a" }]],
			["read", row, { digest: Redacted.make("digest-a"), owner: "alice" }],
			["log line", JSON.stringify(logged?.message), '{"digest":"<redacted>","id":1,"owner":"alice"}'],
			["crash report", () => crashReportOf(row), expect.stringContaining('"digest":<redacted>')],
			["response", () => attempt(Schema.encodeEffect(Credential)(row)), "failed with schema error at digest"],
			["a new secret", () => update({ ...row, digest: Redacted.make("digest-b") }), { digest: Redacted.make("digest-b") }],
			["stored after it", () => sql`select digest from credentials`, [{ digest: "digest-b" }]],
		]);
	},
);

secrets.it(
	"a row is found by its secret and replaced by it",
	[credentialsOf({ alice: "digest-a", bob: "digest-b", carol: "digest-c" })],
	function* ({ credentials: { findMany, upsert }, sql }) {
		const [a, b, c, z] = [Redacted.make("digest-a"), Redacted.make("digest-b"), Redacted.make("digest-c"), Redacted.make("digest-z")];

		yield* outcomes([
			["one secret", () => findMany({ where: { digest: b } }), [{ owner: "bob" }]],
			["two secrets", () => findMany({ where: { digest: { in: [a, c] } } }), [{ owner: "alice" }, { owner: "carol" }]],
			["an unknown secret", () => findMany({ where: { digest: z } }), []],
			[
				"bob's secret given to dave",
				() => upsert({ digest: b, owner: "dave" }, { updateColumns: ["owner"] }),
				{ inserted: false, row: { owner: "dave" } },
			],
			["stored", () => sql`select owner from credentials order by digest`, [{ owner: "alice" }, { owner: "dave" }, { owner: "carol" }]],
		]);
	},
);
