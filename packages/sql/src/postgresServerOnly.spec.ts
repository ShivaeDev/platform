import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { credentialsIssued, serverOnlyCredentials } from "#test/serverOnlyCredentials.ts";

serverOnlyCredentials.it(
	"a secret is stored as it is but prints as <redacted>, and no response can carry it",
	[credentialsIssued({ alice: "digest-a" })],
	function* ({ credential, encodedRead, loggedCredential, rotate, storedDigests }) {
		const { defect, logged } = yield* loggedCredential("alice");

		yield* outcomes([
			["stored", () => storedDigests(), [["alice", "digest-a"]]],
			["read", () => credential("alice"), { digest: { opened: "digest-a", printed: "<redacted>" }, owner: "alice" }],
			["log line", logged, '{"digest":"<redacted>","id":1,"owner":"alice"}'],
			["crash report shows the secret", defect.includes("digest-a"), false],
			["crash report shows <redacted>", defect.includes('"digest":<redacted>'), true],
			["response", () => encodedRead("alice"), 'SchemaError: Cannot encode Redacted\n  at ["digest"]'],
			["a new secret", () => rotate("alice", "digest-b"), { opened: "digest-b", printed: "<redacted>" }],
			["stored after it", () => storedDigests(), [["alice", "digest-b"]]],
		]);
	},
);

serverOnlyCredentials.it(
	"a row is found by its secret and replaced by it",
	[credentialsIssued({ alice: "digest-a", bob: "digest-b", carol: "digest-c" })],
	function* ({ ownersWithDigest, ownersWithDigestIn, storedDigests, transferByDigest }) {
		yield* outcomes([
			["one secret", () => ownersWithDigest("digest-b"), ["bob"]],
			["two secrets", () => ownersWithDigestIn(["digest-a", "digest-c"]), ["alice", "carol"]],
			["an unknown secret", () => ownersWithDigest("digest-z"), []],
			["bob's secret given to dave", () => transferByDigest("dave", "digest-b"), { inserted: false, owner: "dave" }],
			[
				"stored",
				() => storedDigests(),
				[
					["alice", "digest-a"],
					["carol", "digest-c"],
					["dave", "digest-b"],
				],
			],
		]);
	},
);

serverOnlyCredentials.it("a secret is refused wherever its value would be announced", [], function* ({ register }) {
	const refused =
		'dies with ServerOnlyKeyError: Repository for refused_credentials: server-only fields ["digest"] cannot be an ID column or a bucket, because their values would be announced as change keys; key the table by another column';

	yield* outcomes([
		["an ID", () => register("the ID column"), refused],
		["a list", () => register("a bucket"), refused],
		["part of a list", () => register("a tuple bucket column"), refused],
	]);
});
