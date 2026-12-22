import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { jobsRedaction, registeredJobs } from "#test/app-host/jobsRedaction.ts";

jobsRedaction.it(
	"beside the Jobs page, whose failed jobs hide their payload and failure detail, the application's own conflict still reads Name is taken",
	[registeredJobs],
	function* ({ answerMentions, callRpc, takeName, wireAnswers }) {
		yield* callRpc("jobFailure", null);

		yield* outcomes([
			[
				"job failure",
				() => wireAnswers(),
				{
					"1": {
						failed: expect.objectContaining({
							data: { _tag: "Some", value: "<redacted>" },
							output: { _tag: "<redacted>", message: "<redacted>" },
							queue: "mail",
							state: "failed",
						}),
					},
				},
			],
			["private payload on the wire", () => answerMentions("private-recipient@example.test", "private job failure detail"), []],
			["the application's conflict", () => takeName(), { _tag: "Conflict", message: "Name is taken" }],
		]);
	},
);
