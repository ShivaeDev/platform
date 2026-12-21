import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { outsideReply, readApis } from "#test/http-client/readApis.ts";

readApis.it(
	"a client whose paths are private names only the outside host in its span, its request log and its failure, while another client's span keeps its path",
	[outsideReply({ error: "unavailable" }, 500)],
	function* ({ answer, readMentions, readRecord, recordedSpans }) {
		yield* readRecord("records", "patient-4711");
		expect(yield* answer()).toBe("records: status 500");

		yield* readRecord("food", "shared-12");

		yield* outcomes([
			["private path in spans and logs", () => readMentions("patient-4711"), []],
			["private span", () => recordedSpans(), expect.arrayContaining([expect.objectContaining({ "url.path": "/REDACTED" })])],
			["other client's path", () => readMentions("/records/shared-12"), ["/records/shared-12"]],
		]);
	},
);
