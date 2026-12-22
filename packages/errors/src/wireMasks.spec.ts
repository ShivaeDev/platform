import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { wireMasks } from "#test/wireMasks.ts";

const REFUSED = {
	field: "Save.error[0].amount",
	message: 'Sensitive field "Save.error[0].amount" needs a schema-compatible mask; supply a redactionMask annotation on its wire schema.',
	refused: "invalid redaction mask",
};

wireMasks.it("a sensitive field whose Schema refuses its mask is refused at definition, with the field and what to add", [], function* ({ define }) {
	yield* outcomes([
		["a checked number without a mask", () => define("missing"), REFUSED],
		["a checked number with a mask it refuses", () => define("invalid"), REFUSED],
		["a checked object that holds a password", () => define("missingContainer"), REFUSED],
		["a private field sent in another shape", () => define("missingTransform"), REFUSED],
		[
			"a private object that must hold itself",
			() => define("endless"),
			{ field: "Save.error[0].amount.next.next", refused: "invalid redaction mask" },
		],
	]);
});

wireMasks.it("a sensitive field whose Schema accepts its mask is accepted", [], function* ({ define }) {
	yield* outcomes([
		["a checked number with a mask", () => define("explicit"), "accepted"],
		["a checked text without one", () => define("generic"), "accepted"],
		["a checked object with a mask", () => define("explicitContainer"), "accepted"],
		["a mask for the shape on the wire", () => define("explicitTransform"), "accepted"],
	]);
});
