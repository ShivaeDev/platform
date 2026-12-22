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
