import { Exit, Redacted, Result, Schema } from "effect";
import { describe, expect, it } from "vitest";

class SeatRefused extends Schema.TaggedError<SeatRefused>()("SeatRefused", { cause: Schema.optional(Schema.Unknown), message: Schema.String }) {}

const taken = new SeatRefused({ message: "taken" });
const closed = new SeatRefused({ message: "closed" });
const offline = new SeatRefused({ cause: new Error("offline"), message: "taken" });
const timedOut = new SeatRefused({ cause: new Error("timed out"), message: "taken" });

const DIFFERENT = [
	["the message of an Effect error", taken, closed],
	["the cause of an Effect error", offline, timedOut],
	["an error inside an Exit", Exit.fail(taken), Exit.fail(closed)],
	["an error inside a Result", Result.fail(taken), Result.fail(closed)],
	["an error inside a Map", new Map([["order", taken]]), new Map([["order", closed]])],
	["a secret", Redacted.make("right"), Redacted.make("wrong")],
	["a secret of several fields", Redacted.make({ key: "right" }), Redacted.make({ key: "wrong" })],
] as const;

const SAME = [
	["Effect errors with one message", taken, new SeatRefused({ message: "taken" })],
	["an Effect error whose cause the test leaves out", offline, taken],
	["secrets with one value", Redacted.make("right"), Redacted.make("right")],
] as const;

describe("a test configured by testProjects", () => {
	it.each(DIFFERENT)("sees a difference in %s", (_, actual, expected) => {
		expect(actual).not.toStrictEqual(expected);
		expect(actual).not.toStrictEqual(expected);
		expect({ actual }).not.toMatchObject({ actual: expected });
	});

	it.each(SAME)("sees no difference between %s", (_, actual, expected) => {
		expect(actual).toStrictEqual(expected);
		expect(actual).toStrictEqual(expected);
		expect({ actual }).toMatchObject({ actual: expected });
	});
});
