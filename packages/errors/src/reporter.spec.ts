import { expect } from "vitest";
import { reporter } from "#test/reporter.ts";

reporter.it(
	"the reporter receives a failure and a defect with masked fields and request annotations",
	[],
	function* ({ recordedReports, reportFault }) {
		const fault = Object.assign(new Error("connect with password=hunter2-plaintext failed"), { apiKey: "key-plaintext", status: 503 });

		yield* reportFault("failure", fault);
		yield* reportFault("defect", fault);

		const masked = { apiKey: "<redacted>", message: "connect with password=<redacted> failed", status: 503 };
		const reports = yield* recordedReports();
		expect(reports).toMatchObject([
			{ failures: [masked], requestDetails: [{ password: "<redacted>" }] },
			{ defects: [masked], requestDetails: [{ password: "<redacted>" }] },
		]);
		expect(reports.map(({ text }) => text).join("\n")).not.toMatch(/plaintext/u);
	},
);
