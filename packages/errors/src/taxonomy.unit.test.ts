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

it("only failures the same request may outlive are transient", () => {
	const failures = [
		new AuthUnavailable({ message: "" }),
		new ServiceUnavailable({ message: "" }),
		new TooManyRequests({ message: "" }),
		new InternalServerError({ message: "" }),
		new NotFound({ message: "" }),
		new Forbidden({ message: "" }),
		new Conflict({ message: "" }),
		{ _tag: "ServiceUnavailable", message: "" },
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
	]);
});
