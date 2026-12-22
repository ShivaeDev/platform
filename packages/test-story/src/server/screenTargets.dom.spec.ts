import { expect } from "vitest";
import { outcomes } from "#server/outcomes.ts";
import { refusal, refusalOf } from "#test/attempt.ts";
import { hiddenTargets, inertForm, labelledControl, screenApp } from "#test/screenApp.ts";

screenApp.it("no action or readout reaches a hidden target", [hiddenTargets], function* ({ accessible, click, enter, submit, text, value }) {
	yield* outcomes([
		["clicking", () => refusal(click("#load")), "died: The screen's #load is not rendered."],
		["entering", () => refusal(enter("textarea", "draft")), "died: The screen's textarea is not rendered."],
		["submitting", () => refusal(submit()), "died: The screen's form is not rendered."],
		["reading the accessibility", () => refusalOf(() => accessible("#load")), "threw: The screen's #load is not rendered."],
		["reading a value", () => refusalOf(() => value("textarea")), "threw: The screen's textarea is not rendered."],
		["reading text", () => refusalOf(() => text("output")), "threw: The screen's output is not rendered."],
	]);
});

screenApp.it("an action refuses a target that a person could not use", [inertForm], function* ({ click, enter, submit }) {
	yield* outcomes([
		["a missing control", () => refusal(click("#missing")), 'died: The screen has 0 matches for "#missing".'],
		["an ambiguous control", () => refusal(click("button")), 'died: The screen has 4 matches for "button".'],
		["a disabled button", () => refusal(click("#unavailable")), "died: The screen's #unavailable is disabled."],
		["a disabled field", () => refusal(enter("#disabled-field", "changed")), "died: The screen's #disabled-field is disabled."],
		["a button in an inert region", () => refusal(click("#inert-control")), "died: The screen's #inert-control is disabled."],
		["a form in an inert region", () => refusal(submit("#inert-form")), "died: The screen's #inert-form is disabled."],
		["a read-only field", () => refusal(enter("#readonly", "changed")), "died: The screen's #readonly is read-only."],
		["entering into an output", () => refusal(enter("output", "text")), "died: The screen's output is not a text field."],
		["submitting an output", () => refusal(submit("output")), "died: The screen's output is not a form."],
	]);
});

screenApp.it("reads the role and name a screen reader announces", [labelledControl], function* ({ accessible, story }) {
	yield* outcomes([
		["a control with a visible label", () => accessible("#delivery"), { name: "Email notifications", role: "switch" }],
		["a native button", () => accessible("#load"), { name: "Load news", role: "button" }],
		["a missing control", () => refusalOf(() => accessible("#missing")), 'threw: The screen has 0 matches for "#missing".'],
	]);
	expect(story.lines[1]).toBe('read the accessibility of #delivery: {"name":"Email notifications","role":"switch"}');
});
