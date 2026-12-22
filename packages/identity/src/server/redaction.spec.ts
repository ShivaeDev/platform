import { ErrorReporter } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { redaction } from "#test/rpc/redaction.ts";

const redacted = { apiKey: "<redacted>", cause: { reason: "nested", token: "<redacted>" }, error: "Error", message: "leaky defect" };

redaction.it(
	"when a handler dies, everyone who hears of it gets the failure without its secrets",
	[],
	function* ({ crash, defectInServerSpan, defectLogged, defectReported, defectSeenByClient, secretsSeen }) {
		yield* crash();

		yield* outcomes([
			["client", () => defectSeenByClient(), [redacted]],
			["error reporter", () => defectReported(), [redacted]],
			["server span", () => defectInServerSpan(), [redacted]],
			["log", () => defectLogged(), [[redacted]]],
			["secrets seen", () => secretsSeen(), { client: [], "error reporter": [], logs: [], "server span": [] }],
		]);
	},
);

redaction.it("an external error marked as ignored stays unreported after redaction", [], function* ({ report }) {
	const ignored = new Error("password=ignored-secret");
	Object.defineProperty(ignored, ErrorReporter.ignore, { value: true });

	expect(yield* report(ignored)).toStrictEqual([]);
});

redaction.it("the redacting error reporter hands on the severity and attributes with secrets redacted", [], function* ({ report }) {
	const defect = Object.assign(new Error("login failed for password=hunter2-plaintext"), {
		[ErrorReporter.severity]: "Error",
		[ErrorReporter.attributes]: { apiKey: "key-plaintext", userId: "u1" },
	});

	expect(yield* report(defect)).toStrictEqual([
		{ attributes: { apiKey: "<redacted>", userId: "u1" }, message: "login failed for password=<redacted>", severity: "Error" },
	]);
});
