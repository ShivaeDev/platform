import { ErrorReporter } from "effect";
import { expect } from "vitest";
import { isSensitiveKey } from "@shivaedev/errors/sensitive.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { requests, tracePolicy } from "#test/rpc/story.ts";

const HIDDEN = "<redacted>";
const NO_SECRETS = { "caller": [], "error reporter": [], logs: [] };

const maskedRegistration = {
	devices: [{ name: "phone", refreshToken: HIDDEN }],
	email: "alice@example.test",
	note: HIDDEN,
	password: HIDDEN,
	profile: { apiKey: HIDDEN, nickname: "alice" },
};

requests.it(
	"a caller's request id reaches the handler, its logs and the trace, and a missing, two-line or overlong one is replaced each time",
	[],
	function* ({ echoes, requestIds }) {
		yield* outcomes([
			["its own", () => echoes("trace-7f3a"), "trace-7f3a"],
			["logs and trace", () => requestIds("Echo"), { logs: ["trace-7f3a"], spans: ["trace-7f3a"] }],
			["none", () => echoes(), "generated id 1"],
			["none again", () => echoes(), "generated id 2"],
			["with whitespace", () => echoes("has spaces\tand a tab"), "generated id 3"],
			["overlong", () => echoes("x".repeat(1000)), "generated id 4"],
		]);
	},
);

requests.it(
	"a taken email reaches the caller as a conflict on that field and is logged once as a failure, without the secrets of the payload",
	[],
	function* ({ loggedBy, registers, reports, secretsSeen }) {
		yield* outcomes([
			["the caller", () => registers(), "failed with Conflict on email: Email already registered"],
			[
				"the log",
				() => loggedBy("Register"),
				[{ defects: [], failure: "Conflict", level: "Info", message: "RPC failure", payload: maskedRegistration }],
			],
			["the error reporter", () => reports(), [{ severity: "Info" }]],
			["secrets", () => secretsSeen(), NO_SECRETS],
		]);
	},
);

requests.it(
	"when a handler dies, everyone who hears of it gets the failure once and without its secrets",
	[],
	function* ({ crashes, loggedBy, reports, secretsSeen, traced }) {
		const defect = { apiKey: HIDDEN, cause: { reason: "nested", token: HIDDEN }, message: "The mailer broke: password=<redacted>" };

		yield* outcomes([
			["the caller", () => crashes(), "died with The mailer broke: password=<redacted>"],
			[
				"the log",
				() => loggedBy("Crash"),
				[{ defects: [defect], failure: undefined, level: "Error", message: "RPC defect", payload: maskedRegistration }],
			],
			["the error reporter", () => reports(), [{ error: defect }]],
			["the trace", () => traced("Crash"), [defect]],
			["secrets", () => secretsSeen(), NO_SECRETS],
		]);
	},
);

requests.it(
	"when storage breaks, the caller gets a bare server error, the reporter hears of it first, and the log keeps the masked message and stack",
	[],
	function* ({ loggedBy, reports, saves, secretsSeen, traced }) {
		const bare = "failed with InternalServerError: Something went wrong. Try again.";
		const raw = "Storage failed with password=storage-plaintext";
		const masked = "Storage failed with password=<redacted>";
		const line = { level: "Error", message: "RPC defect" } as const;

		yield* outcomes([
			["storage fails", () => saves("fails"), bare],
			["the first report", () => reports(), [{ beforeReply: true, error: { message: masked }, severity: "Error" }]],
			["storage crashes", () => saves("crashes"), bare],
			["storage answers in plain text", () => saves("fails with plain text"), bare],
			["all reports", () => reports(), [masked, masked, masked].map((message) => ({ error: { message }, severity: "Error" }))],
			[
				"the log",
				() => loggedBy("Save"),
				[{ ...line, stacks: [expect.stringMatching(/Error: Storage failed with password=<redacted>\n\s+at .*api\.ts/u)] }, line, line],
			],
			["secrets", () => secretsSeen(), NO_SECRETS],
			["the trace, which the host masks", () => traced("Save"), [{ message: raw }, { message: raw }, raw]],
		]);
	},
);

requests.it(
	"an outside service's plain text reaches the caller as it is and is logged once as an unknown failure",
	[],
	function* ({ asksOutside, loggedBy }) {
		yield* outcomes([
			["the caller", () => asksOutside(), "failed with upstream rate limit"],
			["the log", () => loggedBy("AskOutside"), [{ failure: "unknown", message: "RPC failure" }]],
		]);
	},
);

requests.it("a request that its caller cancels is no failure and no defect in the log", [], function* ({ cancels, loggedBy }) {
	yield* outcomes([
		["the caller", () => cancels(), "interrupted"],
		["the log", () => loggedBy("Cancelled"), [{ failure: undefined, level: "Debug", message: "RPC interrupted" }]],
	]);
});

requests.it(
	"an app that also treats email as sensitive gets it masked in the log",
	[tracePolicy("the app also treats email as sensitive", { sensitive: (key) => isSensitiveKey(key) || key === "email" })],
	function* ({ loggedBy, registers }) {
		yield* registers();

		expect(yield* loggedBy("Register")).toMatchObject([{ payload: { ...maskedRegistration, email: HIDDEN } }]);
	},
);

requests.it(
	"an app whose policy names the payload and the tag of a failure gets neither in the log",
	[tracePolicy("the app keeps payloads and tags out of the log", { sensitive: (key) => ["_tag", "rpc.payload"].includes(key) })],
	function* ({ loggedBy, registers }) {
		yield* registers();

		expect(yield* loggedBy("Register")).toMatchObject([{ failure: HIDDEN, payload: HIDDEN }]);
	},
);

requests.it("each rejection of a handler reaches the caller as its own class with its field and words", [], function* ({ renames }) {
	yield* outcomes([
		["a conflict on a field", () => renames("a conflict on a field"), "failed with Conflict on name: Name is taken"],
		["a bad request on a field", () => renames("a bad request on a field"), "failed with BadRequest on name: Name is required"],
		["a bad request on the whole form", () => renames("a bad request on the whole form"), "failed with BadRequest: Malformed"],
		["a failed precondition", () => renames("a failed precondition"), "failed with PreconditionFailed: Profile changed"],
		["a missing profile", () => renames("a missing profile"), "failed with NotFound: No profile"],
		["too many requests", () => renames("too many requests"), "failed with TooManyRequests: Slow down"],
		["a forbidden change", () => renames("a forbidden change"), "failed with Forbidden: No"],
		["storage that is unavailable", () => renames("storage that is unavailable"), "failed with ServiceUnavailable: Storage is unavailable"],
		["an app-defined field error", () => renames("an app-defined field error"), "failed with Invalid on title: Too long"],
	]);
});

requests.it("an error that the app marks as ignored stays unreported after redaction", [], function* ({ reportOf }) {
	const ignored = new Error("password=ignored-secret");
	Object.defineProperty(ignored, ErrorReporter.ignore, { value: true });

	expect(yield* reportOf(ignored)).toStrictEqual([]);
});
