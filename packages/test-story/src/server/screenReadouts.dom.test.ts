import { expect } from "@effect/vitest";
import { outcomes } from "#server/outcomes.ts";
import { refusalOf } from "#test/attempt.ts";
import { readoutScreen } from "#test/readoutScreen.tsx";

readoutScreen.it("reads labelled text, field errors and tables as the person sees them", [], function* ({ fieldError, labelledText, table, text }) {
	yield* outcomes([
		["text with an aria-label", () => labelledText("Summary"), "Two ready"],
		["text labelled by another element", () => labelledText(/destinat/iu), "London"],
		["an output with a label", () => labelledText("Notes"), "Leave at reception"],
		["the error of an invalid field", () => fieldError({ label: "Email" }), "Enter an email address"],
		["the error in a field's description", () => fieldError({ label: "Password" }), "Too short: use at least 12 characters"],
		["the error of a valid field", () => fieldError({ label: "Nickname" }), ""],
		[
			"a table without its hidden cells",
			() => table(/ready deliveries/iu),
			[
				["City", "Status"],
				["London", "Ready"],
				["Paris", "In transit"],
			],
		],
		["the whole screen", () => text(), expect.stringMatching(/^Deliveries\nTwo ready\nDestination\nLondon(?!.*(?:secret|Hidden|Internal))/su)],
	]);
});

readoutScreen.it("refuses a label that no visible readout has, or several have", [], function* ({ labelledText }) {
	yield* outcomes([
		["a missing label", () => refusalOf(() => labelledText("Missing")), "threw: The screen has 0 elements labelled Missing."],
		["a hidden readout", () => refusalOf(() => labelledText("Hidden summary")), "threw: The screen has 0 elements labelled Hidden summary."],
		["a repeated label", () => refusalOf(() => labelledText("Repeated")), "threw: The screen has 2 elements labelled Repeated."],
	]);
});
