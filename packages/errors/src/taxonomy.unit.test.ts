import { Schema } from "effect";
import { expect, it } from "vitest";
import {
	AuthUnavailable,
	Conflict,
	Forbidden,
	InternalServerError,
	isRequestRejection,
	isServerFailure,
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

it("a failure's class, not its tag, says whether it is transient, a request rejection or a server failure", () => {
	const failures = [
		new AuthUnavailable({ message: "" }),
		new ServiceUnavailable({ message: "" }),
		new TooManyRequests({ message: "" }),
		new InternalServerError({ message: "" }),
		new NotFound({ message: "" }),
		new Forbidden({ message: "" }),
		new Conflict({ message: "" }),
		{ _tag: "ServiceUnavailable", message: "" },
		{ _tag: "Conflict", message: "" },
		new ReportSyncing(),
		new ReportLocked(),
	];

	expect(failures.map((failure) => [failure._tag, isTransientFailure(failure), isRequestRejection(failure), isServerFailure(failure)])).toStrictEqual(
		[
			["AuthUnavailable", true, false, true],
			["ServiceUnavailable", true, false, true],
			["TooManyRequests", true, true, false],
			["InternalServerError", false, false, true],
			["NotFound", false, true, false],
			["Forbidden", false, true, false],
			["Conflict", false, true, false],
			["ServiceUnavailable", false, false, false],
			["Conflict", false, false, false],
			["ReportSyncing", true, false, false],
			["ReportLocked", false, false, false],
		],
	);
});
