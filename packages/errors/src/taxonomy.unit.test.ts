import { Schema } from "effect";
import { expect, it } from "vitest";
import {
	AuthUnavailable,
	Conflict,
	Forbidden,
	InternalServerError,
	isTransientFailure,
	NotFound,
	ServiceUnavailable,
	TooManyRequests,
} from "#taxonomy.ts";

class ReportSyncing extends Schema.TaggedError<ReportSyncing>()("ReportSyncing", {}) {
	get isTransient(): true {
		return true;
	}
}
class ReportLocked extends Schema.TaggedError<ReportLocked>()("ReportLocked", {}) {}

it("only failures whose class says the same request may outlive them are transient", () => {
	const failures = [
		new AuthUnavailable({ message: "" }),
		new ServiceUnavailable({ message: "" }),
		new TooManyRequests({ message: "" }),
		new InternalServerError({ message: "" }),
		new NotFound({ message: "" }),
		new Forbidden({ message: "" }),
		new Conflict({ message: "" }),
		{ _tag: "ServiceUnavailable", message: "" },
		new ReportSyncing(),
		new ReportLocked(),
	];

	expect(failures.map((failure) => [failure._tag, isTransientFailure(failure)])).toStrictEqual([
		["AuthUnavailable", true],
		["ServiceUnavailable", true],
		["TooManyRequests", true],
		["InternalServerError", false],
		["NotFound", false],
		["Forbidden", false],
		["Conflict", false],
		["ServiceUnavailable", false],
		["ReportSyncing", true],
		["ReportLocked", false],
	]);
});
