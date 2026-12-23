import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { partialWrites, profileStored } from "#test/partialWrites.ts";

const stored = {
	details: { amount: 7, routes: [{ routeKey: "home" }] },
	firstSeen: "2026-10-01T00:00:00.000Z",
	id: 1,
	name: "Draft",
	note: null,
	owner: "alice",
};
partialWrites.it(
	"an update of chosen columns leaves the others as they are",
	[profileStored()],
	function* ({ profile, updateMissingNote, updateName, updateOwnerVoid }) {
		yield* outcomes([
			["name only", () => updateName(1), { ...stored, name: "Published" }],
			["owner only", () => updateOwnerVoid("bob"), "succeeded"],
			["a chosen note without a value", () => updateMissingNote(), "failed with a schema error at note"],
			["stored profile", () => profile(), { ...stored, name: "Published", owner: "bob" }],
		]);
	},
);

partialWrites.it(
	"an update of a deleted profile fails, and the caller may ask for a failure it can handle",
	[],
	function* ({ updateName, updateNameOrFail }) {
		yield* outcomes([
			["onMissing fail", () => updateNameOrFail(1), "failed with no such row"],
			["nothing asked", () => updateName(1), "died with no such row"],
		]);
	},
);

partialWrites.it(
	"nested details come back as written, null is SQL NULL, and details that break the model are not stored",
	[],
	function* ({ insertProfile, profile, storedDetails, updateDetails }) {
		const details = { amount: 52, routes: [{ routeKey: "settings" }] };

		yield* outcomes([
			["a price that is no number", () => insertProfile({ amount: Number.NaN, routes: [] }), "failed with a schema error at details.amount"],
			["profile after the refusal", () => profile(), "failed with no such row"],
			["valid details", () => insertProfile(details), { ...stored, details }],
			["stored JSON", () => storedDetails(), '{"amount": "52", "routes": [{"routeKey": "settings"}]}'],
			["no details", () => updateDetails(null), { ...stored, details: null }],
			["stored value", () => storedDetails(), "SQL NULL"],
		]);
	},
);
