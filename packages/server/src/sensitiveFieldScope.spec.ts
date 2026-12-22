import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collector } from "#test/app-host/collector.ts";
import { diaryAndBoard, noteBothPrivateAndPublic } from "#test/app-host/fieldScope.ts";
import { host, startupFails } from "#test/app-host/story.ts";

host.it(
	"a diary's private note is masked in its answer, log and span, while the board's public note stays readable in the same batch of calls",
	[collector(), diaryAndBoard],
	function* ({ callRpcs, close, diagnosticLog, spanAttributes, wireAnswers }) {
		yield* callRpcs([
			{ id: "diary", payload: null, tag: "saveDiary" },
			{ id: "board", payload: null, tag: "postToBoard" },
		]);

		yield* close();

		const hidden = expect.objectContaining({ note: "<redacted>" });
		const shown = expect.objectContaining({ note: "lunch at noon" });
		yield* outcomes([
			[
				"answers",
				() => wireAnswers(),
				{ board: { failed: { _tag: "Refused", note: "lunch at noon" } }, diary: { failed: { _tag: "Refused", note: "<redacted>" } } },
			],
			["diary's log", () => diagnosticLog("diary refused"), hidden],
			["diary's span", () => spanAttributes("saveDiary"), [hidden]],
			["board's log", () => diagnosticLog("board refused"), shown],
			["board's span", () => spanAttributes("postToBoard"), [shown]],
		]);
	},
);

host.it(
	"a host refuses to start when one call's note is private in its answer and public in its refusal, and names both schemas",
	[noteBothPrivateAndPublic, startupFails],
	function* ({ startupFailureMessage }) {
		expect(yield* startupFailureMessage()).toContain(
			'Sensitive field "note" in schema readDiary.success.note conflicts with public field in schema readDiary.error.note',
		);
	},
);
