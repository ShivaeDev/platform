import { Schema } from "effect";
import { expect, it } from "vitest";
import { Conflict, InternalServerError } from "@shivaedev/errors/taxonomy.ts";
import { decide } from "#client/failureDecision.ts";
import type { FailureChoices } from "#client/failures.ts";

class ReportLocked extends Schema.TaggedError<ReportLocked>()("ReportLocked", { message: Schema.String }) {}

const locked = new ReportLocked({ message: "The audit has it" });
const conflict = new Conflict({ message: "Somebody was faster" });
const silent = { _tag: "silent" };

function notice(message: string) {
	return { _tag: "notice", descriptor: { message } };
}

const cases: readonly (readonly [string, unknown, FailureChoices, object])[] = [
	["a shared rejection shows the server's message", conflict, {}, notice("Somebody was faster")],
	["a server that broke is the failure host's", new InternalServerError({ message: "We broke" }), {}, { _tag: "unexpected" }],
	["the message shorthand shows a declared rejection's message", locked, { failures: { ReportLocked: "message" } }, notice("The audit has it")],
	["a handler's words win over the server's", conflict, { failures: { Conflict: () => ({ message: "Look again" }) } }, notice("Look again")],
	[
		"a handler puts a rejection beside a field",
		locked,
		{ failures: { ReportLocked: () => ({ field: "title", message: "Locked" }) } },
		{ _tag: "field", rejection: { field: "title", message: "Locked" } },
	],
	["a tag the app keeps silent shows nothing", conflict, { failures: { Conflict: "silent" } }, silent],
	["a handler that answers silent shows nothing", locked, { failures: { ReportLocked: () => "silent" } }, silent],
	["a silent operation shows nothing", conflict, { silent: true }, silent],
];

it.each(cases)("%s", (_, error, choices, decision) => {
	expect(decide(error, undefined, choices, () => undefined)).toStrictEqual(decision);
});
