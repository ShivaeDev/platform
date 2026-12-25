import { expect } from "vitest";
import { redactedLog } from "#test/redactedLog.ts";

redactedLog.it(
	"the redacting logger masks the password annotation, the message's token and the failure's api key, and keeps the request id",
	[],
	function* ({ logFault, loggedLines }) {
		yield* logFault("retrying with token=message-plaintext", { apiKey: "failure-plaintext", status: 503 });

		const [line] = yield* loggedLines();
		expect(line).not.toMatch(/plaintext/u);
		expect(line).toMatch(/request-7/u);
		expect(line).toMatch(/status: 503/u);
	},
);

redactedLog.it(
	"in an app whose people have a sensitive name and message, a failure keeps its own name and where it happened, and loses the person's",
	[],
	function* ({ logRefusedPerson, loggedLines }) {
		yield* logRefusedPerson({ message: "Ada-plaintext wrote\n    at home-plaintext (/srv/diary.ts:1:1)", name: "Ada-plaintext" });

		const [line] = yield* loggedLines();
		expect(line).not.toMatch(/plaintext/u);
		expect(line).toMatch(/PersonRefused: <redacted>/u);
		expect(line).toMatch(/PersonRefused: <redacted>[^{]*at [^{]*redactedLog\.ts:\d+:\d+/u);
		expect(line).toMatch(/\[cause\]: TypeError: <redacted>[^}]*at [^}]*redactedLog\.ts:\d+:\d+/u);
		expect(line).toMatch(/at savePerson/u);
	},
);
