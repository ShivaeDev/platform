import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { attempt } from "#test/outcome.ts";
import { draft, draftStored, profiles } from "#test/profiles.ts";
import { unchecked } from "#test/unchecked.ts";

const { details: _details, ...others } = draft;

profiles.it("an update of chosen columns leaves the others as they are", [draftStored], function* ({ profiles: { findById, update, updateVoid } }) {
	yield* outcomes([
		["name only", () => update({ id: 1, name: "Published" }, { columns: ["name"] }), { ...draft, name: "Published" }],
		["owner only", () => updateVoid({ id: 1, owner: "bob" }, { columns: ["owner"] }), undefined],
		["a chosen note without a value", () => attempt(unchecked(update)({ id: 1 }, { columns: ["note"] })), "failed with schema error at note"],
		["stored profile", () => findById(1), { ...draft, name: "Published", owner: "bob" }],
	]);
});

profiles.it("an update of a deleted profile fails, and the caller may ask for a failure it can handle", [], function* ({ profiles: { update } }) {
	const edit = { id: 1, name: "Published" };

	yield* outcomes([
		["onMissing fail", () => attempt(update(edit, { columns: ["name"], onMissing: "fail" })), "failed with no such row"],
		["nothing asked", () => attempt(update(edit, { columns: ["name"] })), "died with no such row"],
	]);
});

profiles.it(
	"nested details come back as written, null is SQL NULL, and details that break the model are not stored",
	[],
	function* ({ profiles: { count, insert, update }, sql }) {
		const details = { amount: 52, routes: [{ routeKey: "settings" }] };

		yield* outcomes([
			[
				"a price that is no number",
				() => attempt(insert({ ...draft, details: { amount: Number.NaN, routes: [] } })),
				"failed with schema error at details.amount",
			],
			["profiles after the refusal", () => count({}), 0],
			["valid details", () => insert({ ...draft, details }), { ...others, details }],
			["stored JSON", () => sql`select details::text from profiles`, [{ details: '{"amount": "52", "routes": [{"routeKey": "settings"}]}' }]],
			["no details", () => update({ details: null, id: 1 }, { columns: ["details"] }), { ...others, details: null }],
			["stored value", () => sql`select details::text from profiles`, [{ details: null }]],
		]);
	},
);
